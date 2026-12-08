// Flujo de caja: cashflow() da los números correctos, la proyección usa el ritmo del día a día (sin gastos fijos)
// con cobros, ingresos y gastos fijos esperados, y el saldo de arriba y «cuánto puedo gastar hoy» siguen igual que antes.
// Uso: node tests/flujo.test.js   (compara con index.html de main; otra base: ORBE_BASE=ruta/al/index.html)
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const { chromium, devices } = require('playwright');
const HOY = new Date('2026-11-10T12:00:00');
let base = process.env.ORBE_BASE;
if (!base) { base = '/tmp/orbe-base-index.html'; fs.writeFileSync(base, execSync('git show origin/main:index.html', { cwd: path.resolve(__dirname, '..'), maxBuffer: 64 << 20 })); }
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x ? ' — ' + x : ''));
  async function open(url, data) {
    const ctx = await b.newContext({ ...devices['iPhone 15'] }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(HOY);
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(x => { localStorage.setItem('gastos-v1', JSON.stringify(x)); localStorage.setItem('orbe-act', String(Date.now())); }, data);
    await p.goto(url); await p.waitForTimeout(3600);
    return { p, ctx };
  }
  // 1. Datos armados a mano
  const acc = [{ id: 1, nombre: 'Banco', moneda: 'USD', saldo: 1000, creado: '2026-10-01' }, { id: 2, nombre: 'Ahorros', moneda: 'USD', saldo: 200, creado: '2026-10-01', ahorro: true }];
  const items = [
    { id: 'a1', tipo: 'ahorro', monto: 50, moneda: 'USD', cuenta: 1, cat: 'Ahorro', fecha: '2026-11-02' },
    { id: 't1', tipo: 'traspaso', fecha: '2026-11-03', cat: 'Ahorro', moneda: 'USD', monto: 100, desde: { k: 'cuenta', id: 1, moneda: 'USD', monto: 100 }, hacia: { k: 'meta', id: 9, moneda: 'USD', monto: 100 } },
    { id: 'g1', tipo: 'gasto', monto: 30, moneda: 'USD', cuenta: 1, cat: 'Alimentación', fecha: '2026-11-10' },
    { id: 'g2', tipo: 'gasto', monto: 20, moneda: 'USD', cuenta: 1, cat: 'Ocio', fecha: '2026-11-15' }
  ];
  const pays = (big) => [
    { id: 'p1', titulo: 'Alquiler', monto: big ? 900 : 300, moneda: 'USD', fecha: '2026-11-20', paid: false },
    { id: 'p2', titulo: 'Cliente', monto: 100, moneda: 'USD', fecha: '2026-11-25', paid: false, cobro: true },
    { id: 'p3', titulo: 'Pagado', monto: 77, moneda: 'USD', fecha: '2026-11-12', paid: true },
    { id: 'p4', titulo: 'Diciembre', monto: 55, moneda: 'USD', fecha: '2026-12-02', paid: false }
  ];
  const d1 = { onb: true, disp: 'USD', rate: 230, rateDate: '2026-11-10', accounts: acc, goals: [{ id: 9, nombre: 'Viaje', meta: 500, moneda: 'USD' }], items, payments: pays(false), trendMode: 'mes' };
  let { p, ctx } = await open(APP, d1);
  const c = await p.evaluate(() => window.__cashflow('USD'));
  console.log('  ', JSON.stringify(c));
  ok('disponible: cuenta menos lo apartado, la meta y el gasto de hoy, sin el gasto con fecha futura', c.disponible === 820, c.disponible);
  ok('reservado: cuenta de ahorro + apartado (250) y meta (100)', c.ahorro === 250 && c.metas === 100 && c.reservado === 350, c.ahorro + ' + ' + c.metas);
  ok('total = disponible + reservado', c.total === 1170, c.total);
  ok('comprometido: solo pagos sin pagar de este mes', c.comprometido === 300, c.comprometido);
  ok('por cobrar', c.porCobrar === 100, c.porCobrar);
  ok('libre = disponible − comprometido', c.libre === 520, c.libre);
  // Ritmo: 30 gastados en los 9 días desde el primer movimiento (2 nov) = 3,33/día
  ok('fin de mes: ritmo 3,33/día × 20, gasto futuro, pago y cobro', c.proyMes === 533.33, c.proyMes);
  ok('domingo 15: ritmo 3,33/día × 5 y el gasto futuro', c.proySemana === 783.33, c.proySemana);
  ok('sin déficit', c.deficit === null);
  await ctx.close();
  ({ p, ctx } = await open(APP, Object.assign({}, d1, { payments: pays(true) })));
  const c2 = await p.evaluate(() => window.__cashflow('USD'));
  ok('déficit: el día del pago grande queda en rojo', c2.deficit && c2.deficit.fecha === '2026-11-20' && c2.deficit.monto === -133.33, JSON.stringify(c2.deficit));
  await ctx.close();
  // 2. Caso real: alquiler ya pagado, servicio pagado desde Pagos, comida diaria, sueldo, suscripción y gimnasio que se repiten, y un cobro pendiente
  const days = (a, n) => { const o = []; const d = new Date(a + 'T12:00:00'); for (let i = 0; i < n; i++) { o.push(d.toISOString().slice(0, 10)); d.setDate(d.getDate() + 1); } return o; };
  const it3 = [];
  ['2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01'].forEach((f, i) => it3.push({ id: 'r' + i, tipo: 'gasto', monto: 800, moneda: 'USD', cuenta: 1, cat: 'Vivienda', fecha: f }));
  days('2026-10-11', 31).forEach((f, i) => it3.push({ id: 'c' + i, tipo: 'gasto', monto: 10, moneda: 'USD', cuenta: 1, cat: 'Alimentación', fecha: f }));
  ['2026-09-15', '2026-10-15'].forEach((f, i) => it3.push({ id: 's' + i, tipo: 'ingreso', monto: 1500, moneda: 'USD', cuenta: 1, cat: 'Salario', fecha: f }));
  ['2026-09-20', '2026-10-20'].forEach((f, i) => it3.push({ id: 'n' + i, tipo: 'gasto', monto: 15, moneda: 'USD', cuenta: 1, cat: 'Suscripciones', fecha: f }));
  ['2026-09-12', '2026-10-12'].forEach((f, i) => it3.push({ id: 'y' + i, tipo: 'gasto', monto: 30, moneda: 'USD', cuenta: 1, cat: 'Gimnasio', fecha: f }));
  it3.push({ id: 'i1', tipo: 'gasto', monto: 50, moneda: 'USD', cuenta: 1, cat: 'Servicios', fecha: '2026-11-03', nota: 'Internet' });
  const d3 = { onb: true, disp: 'USD', rate: 230, rateDate: '2026-11-10', trendMode: 'mes', goals: [], items: it3,
    accounts: [{ id: 1, nombre: 'Banco', moneda: 'USD', saldo: 3000, creado: '2026-08-01' }],
    payments: [{ id: 'q1', titulo: 'Internet', monto: 50, moneda: 'USD', fecha: '2026-11-03', paid: true }, { id: 'q2', titulo: 'Cliente', monto: 200, moneda: 'USD', fecha: '2026-11-25', paid: false, cobro: true }] };
  ({ p, ctx } = await open(APP, d3));
  const c3 = await p.evaluate(() => window.__cashflow('USD'));
  console.log('  ', JSON.stringify(c3));
  // Ritmo 10/día (solo la comida). Al domingo 15: −50 + sueldo 1500 − gimnasio 30. A fin de mes: −200 + 1500 − 30 − 15 + 200
  ok('el alquiler y el servicio pagado no cuentan como gasto de todos los días', c3.proySemana === Math.round((c3.disponible + 1420) * 100) / 100, (c3.proySemana - c3.disponible).toFixed(2));
  ok('fin de mes: comida, sueldo, gimnasio, suscripción y cobro esperados', c3.proyMes === Math.round((c3.disponible + 1455) * 100) / 100, (c3.proyMes - c3.disponible).toFixed(2));
  ok('sin déficit falso', c3.deficit === null, JSON.stringify(c3.deficit));
  await ctx.close();
  // Compra fuera de lo normal (televisor de 600): baja el saldo, pero no sube el ritmo diario
  const r3 = (x) => Math.round(x * 100) / 100;
  ({ p, ctx } = await open(APP, Object.assign({}, d3, { items: it3.concat([{ id: 'tv', tipo: 'gasto', monto: 600, moneda: 'USD', cuenta: 1, cat: 'Hogar', fecha: '2026-11-05' }]) })));
  const c4 = await p.evaluate(() => window.__cashflow('USD'));
  ok('compra grande de una vez: el saldo baja 600 pero el ritmo sigue en 10/día', c4.disponible === r3(c3.disponible - 600) && c4.proySemana === r3(c4.disponible + 1420) && c4.proyMes === r3(c4.disponible + 1455), (c4.proyMes - c4.disponible).toFixed(2));
  await ctx.close();
  // Mercado de 100 cada semana (en Alimentación, donde lo habitual es 10): se repite, así que sí cuenta en el ritmo
  ({ p, ctx } = await open(APP, Object.assign({}, d3, { items: it3.concat(['2026-10-17', '2026-10-24', '2026-10-31', '2026-11-07'].map((f, i) => ({ id: 'm' + i, tipo: 'gasto', monto: 100, moneda: 'USD', cuenta: 1, cat: 'Alimentación', fecha: f }))) })));
  const c5 = await p.evaluate(() => window.__cashflow('USD'));
  ok('gasto grande que se repite (mercado semanal): suma al ritmo 400/30 por día', c5.proySemana === r3(c5.disponible + 1420 - 5 * 400 / 30) && c5.proyMes === r3(c5.disponible + 1455 - 20 * 400 / 30), (c5.proyMes - c5.disponible).toFixed(2));
  await ctx.close();
  // Internet de 30 $ en Pagos, pagado en bolívares (7.200 Bs a 230 = 31,30 $): se reconoce como el pago y no entra al ritmo
  ({ p, ctx } = await open(APP, Object.assign({}, d3, { accounts: d3.accounts.concat([{ id: 2, nombre: 'Bs', moneda: 'VES', saldo: 0, creado: '2026-08-01' }]),
    items: it3.concat([{ id: 'w', tipo: 'gasto', monto: 7200, moneda: 'VES', cuenta: 2, cat: 'Servicios', fecha: '2026-11-04', nota: 'Wifi' }]),
    payments: d3.payments.concat([{ id: 'q3', titulo: 'Internet', monto: 30, moneda: 'USD', fecha: '2026-11-02', paid: true }]) })));
  const c6 = await p.evaluate(() => window.__cashflow('USD'));
  ok('pago en otra moneda: el Wifi en Bs cuenta como el pago de Internet', c6.proyMes === r3(c6.disponible + 1455) && c6.calc.prom.fuera.length === 0, (c6.proyMes - c6.disponible).toFixed(2));
  await ctx.close();
  // Pago pendiente que ya se anotó como gasto (sin marcarlo en Pagos): no se resta dos veces
  ({ p, ctx } = await open(APP, Object.assign({}, d3, { items: it3.concat([{ id: 'cd', tipo: 'gasto', monto: 90, moneda: 'USD', cuenta: 1, cat: 'Vivienda', fecha: '2026-11-08', nota: 'Condominio' }]),
    payments: d3.payments.concat([{ id: 'q4', titulo: 'Condominio', monto: 90, moneda: 'USD', fecha: '2026-11-12', paid: false }]) })));
  const c7 = await p.evaluate(() => window.__cashflow('USD'));
  ok('pago pendiente ya anotado como gasto: no se resta otra vez', c7.comprometido === 0 && c7.proyMes === r3(c7.disponible + 1455), c7.comprometido + ' / ' + (c7.proyMes - c7.disponible).toFixed(2));
  await ctx.close();
  // …pero si el gasto es del mes anterior y ese pago ya está marcado, el pendiente de este mes sí se resta
  ({ p, ctx } = await open(APP, Object.assign({}, d3, { items: it3.concat([{ id: 'cd', tipo: 'gasto', monto: 90, moneda: 'USD', cuenta: 1, cat: 'Vivienda', fecha: '2026-11-08' }]),
    payments: d3.payments.concat([{ id: 'q5', titulo: 'Condominio', monto: 90, moneda: 'USD', fecha: '2026-11-05', paid: true }, { id: 'q6', titulo: 'Condominio', monto: 90, moneda: 'USD', fecha: '2026-11-15', paid: false }]) })));
  const c8 = await p.evaluate(() => window.__cashflow('USD'));
  ok('el gasto ya usado por un pago marcado no tapa el siguiente', c8.comprometido === 90, c8.comprometido);
  await ctx.close();
  // Un ingreso de la semana pasada igual al sueldo de esta no da por cobrado el sueldo pendiente
  ({ p, ctx } = await open(APP, Object.assign({}, d3, { items: it3.concat([{ id: 'sw', tipo: 'ingreso', monto: 200, moneda: 'USD', cuenta: 1, cat: 'Sueldo', fecha: '2026-11-07' }]),
    payments: d3.payments.concat([{ id: 'q7', titulo: 'Sueldo', monto: 200, moneda: 'USD', fecha: '2026-11-14', paid: false, cobro: true }]) })));
  const c9 = await p.evaluate(() => window.__cashflow('USD'));
  ok('el sueldo de la semana pasada no tapa el pendiente de esta', c9.porCobrar === 400, c9.porCobrar);
  await ctx.close();
  // 3. Lo que no es proyección no cambia: el saldo de arriba y «cuánto puedo gastar hoy»
  const d0 = Object.assign(require('./datos.js')(), { trendMode: 'mes' });
  const snap = async (url, data) => {
    const { p, ctx } = await open(url, data);
    const r = await p.evaluate(() => ({ bal: document.getElementById('balance').textContent, hoy: window.__dayBudget && JSON.stringify(window.__dayBudget()) }));
    await ctx.close(); return r;
  };
  for (const [n, d] of [['datos de ejemplo', d0], ['datos armados', d1]]) {
    const A = await snap('file://' + base, d), B = await snap(APP, d);
    ok(n + ': el saldo de arriba y «cuánto puedo gastar hoy» no cambian', A.bal === B.bal && A.hoy === B.hoy, B.bal);
  }
  console.log('errores', errs); await b.close();
})();
