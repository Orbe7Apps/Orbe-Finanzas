// Flujo de caja (fase 0): cashflow() da los números correctos y el gráfico del Inicio sigue igual que antes.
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
    await p.goto(url); await p.waitForTimeout(3000);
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
  ok('fin de mes: ritmo 3/día × 20, gasto futuro, pago y cobro', c.proyMes === 540, c.proyMes);
  ok('domingo 15: ritmo 3/día × 5 y el gasto futuro', c.proySemana === 785, c.proySemana);
  ok('sin déficit', c.deficit === null);
  await ctx.close();
  ({ p, ctx } = await open(APP, Object.assign({}, d1, { payments: pays(true) })));
  const c2 = await p.evaluate(() => window.__cashflow('USD'));
  ok('déficit: el día del pago grande queda en rojo', c2.deficit && c2.deficit.fecha === '2026-11-20' && c2.deficit.monto === -130, JSON.stringify(c2.deficit));
  await ctx.close();
  // 2. Lo que se ve no cambia: gráfico del Inicio (normal y manteniendo presionado) y «Cuánto puedo gastar hoy»
  const d0 = Object.assign(require('./datos.js')(), { trendMode: 'mes' });
  const snap = async (url, data) => {
    const { p, ctx } = await open(url, data);
    const r = await p.evaluate(() => {
      const w = document.getElementById('trend-chart'), a = w.innerHTML; w._hold = true;
      return { a, bal: document.getElementById('balance').textContent, hoy: window.__dayBudget && JSON.stringify(window.__dayBudget()) };
    });
    await ctx.close(); return r;
  };
  for (const [n, d] of [['datos de ejemplo', d0], ['datos armados', d1]]) {
    const A = await snap('file://' + base, d), B = await snap(APP, d);
    ok(n + ': el gráfico del Inicio es idéntico al de antes', A.a === B.a && A.a.length > 100, A.a.length + ' / ' + B.a.length);
    ok(n + ': el saldo de arriba y «cuánto puedo gastar hoy» no cambian', A.bal === B.bal && A.hoy === B.hoy, B.bal);
  }
  console.log('errores', errs); await b.close();
})();
