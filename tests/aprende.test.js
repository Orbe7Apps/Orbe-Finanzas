// Cuentas nuevas (opción B, 08-12-2026): los primeros 14 días no hay estimaciones; la burbuja dice «A fin de mes · En N días»
// y al tocar se abre «Tu predicción del mes» con el progreso y lo que verá. El aviso de rojo por pagos sigue funcionando.
// Uso: node tests/aprende.test.js   (capturas en tests/out/aprende-*.png)
const path = require('path'), fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../index.html'), OUT = path.resolve(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
const its = []; for (let i = 0; i < 5; i++) { const d = new Date('2026-12-04T12:00:00'); d.setDate(d.getDate() + i); its.push({ id: 'c' + i, tipo: 'gasto', monto: 9, moneda: 'USD', cuenta: 1, cat: 'Alimentación', fecha: d.toISOString().slice(0, 10) }); }
const base = { onb: true, disp: 'USD', rate: 230, rateDate: '2026-12-08', trendMode: 'mes', goals: [], items: its, cfOpen: true,
  accounts: [{ id: 1, nombre: 'Banco', moneda: 'USD', saldo: 400, creado: '2026-12-04' }],
  payments: [{ id: 'q1', titulo: 'Alquiler', monto: 90, moneda: 'USD', fecha: '2026-12-15', paid: false }] };
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x !== undefined ? ' — ' + x : ''));
  const open = async (data, cs) => {
    const ctx = await b.newContext({ ...devices['iPhone 15'], colorScheme: cs || 'light' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-08T12:00:00'));
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(d => { localStorage.setItem('gastos-v1', JSON.stringify(d)); localStorage.setItem('orbe-act', String(Date.now())); }, data);
    await p.goto(APP); await p.waitForTimeout(2500); return { p, ctx };
  };
  for (const [n, x, cs] of [['claro', {}, 'light'], ['oscuro', { theme: 'dark' }, 'dark'], ['bn', { mono: true }, 'light']]) {
    const { p, ctx } = await open(Object.assign({}, base, x), cs);
    const c = await p.evaluate(() => window.__cashflow('USD'));
    if (n === 'claro') ok('día 5 de 14: aprendiendo, sin estimaciones', c.aprendiendo && c.aprendiendo.dias === 5 && c.aprendiendo.faltan === 9 && c.proyMes === null && c.proySemana === null && c.calc === null, JSON.stringify(c.aprendiendo));
    const rows = await p.evaluate(() => document.getElementById('cf-rows').textContent);
    ok(n + ': la burbuja dice «A fin de mes · En 9 días» y no muestra gasto por día', /A fin de mes \(estimado\)En 9 días/.test(rows) && !/Gastas por día|Al domingo|Cómo se calcula/.test(rows), rows.slice(-60));
    await p.click('#cf-learn'); await p.waitForTimeout(1200);
    const s = await p.evaluate(() => ({ vis: !document.getElementById('pr-sheet').hidden, h: document.getElementById('h-pr').textContent, t: document.getElementById('pr-body').textContent }));
    ok(n + ': al tocar abre «Tu predicción del mes» con 5/14 y lo que verá', s.vis && s.h === 'Tu predicción del mes' && /5\/14/.test(s.t) && /Faltan 9 días/.test(s.t) && /En qué se va tu dinero/.test(s.t));
    if (x.mono) ok('blanco y negro sin color', await p.evaluate(() => [...document.querySelectorAll('#pr-sheet .pr-ring .bar, #pr-sheet h3, .cf-soon')].every(e => { const v = getComputedStyle(e)[e.tagName === 'circle' ? 'stroke' : 'color'].match(/\d+/g).map(Number); return v[0] === v[1] && v[1] === v[2]; })));
    await p.screenshot({ path: OUT + '/aprende-' + n + '.png' });
    await ctx.close();
  }
  // Pago grande: el aviso de rojo sigue (sin gasto por día)
  let { p, ctx } = await open(Object.assign({}, base, { payments: [{ id: 'q1', titulo: 'Alquiler', monto: 500, moneda: 'USD', fecha: '2026-12-15', paid: false }] }));
  const c2 = await p.evaluate(() => window.__cashflow('USD'));
  ok('aprendiendo: el rojo por un pago grande sigue avisando', c2.deficit && c2.deficit.fecha === '2026-12-15' && c2.deficit.monto === -145, JSON.stringify(c2.deficit));
  await ctx.close();
  // Después de 14 días: todo normal
  ({ p, ctx } = await open(Object.assign({}, base, { accounts: [{ id: 1, nombre: 'Banco', moneda: 'USD', saldo: 400, creado: '2026-11-20' }] })));
  const c3 = await p.evaluate(() => window.__cashflow('USD'));
  ok('desde el día 14: predicción normal', c3.aprendiendo === null && c3.proyMes !== null && c3.calc, c3.proyMes);
  await ctx.close();
  console.log('errores', errs); await b.close();
})();
