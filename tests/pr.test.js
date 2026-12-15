// «Cómo se calcula» (opción B, 08-12-2026): la burbuja de «Libre para usar» muestra el gasto por día y un botón
// que abre una hoja con la cuenta de fin de mes paso a paso, el gasto por categoría y lo que quedó fuera del promedio.
// Uso: node tests/pr.test.js   (capturas en tests/out/pr-*.png)
const path = require('path'), fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../index.html'), OUT = path.resolve(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
const days = (a, n) => { const o = []; const d = new Date(a + 'T12:00:00'); for (let i = 0; i < n; i++) { o.push(d.toISOString().slice(0, 10)); d.setDate(d.getDate() + 1); } return o; };
const it = [];
days('2026-11-11', 30).forEach((f, i) => it.push({ id: 'c' + i, tipo: 'gasto', monto: i % 3 ? 8 : 14, moneda: 'USD', cuenta: 1, cat: i % 2 ? 'Alimentación' : 'Transporte', fecha: f }));
days('2026-11-12', 10).forEach((f, i) => it.push({ id: 'r' + i, tipo: 'gasto', monto: 6, moneda: 'USD', cuenta: 1, cat: 'Restaurantes', fecha: f }));
['2026-09-15', '2026-10-15'].forEach((f, i) => it.push({ id: 's' + i, tipo: 'ingreso', monto: 400, moneda: 'USD', cuenta: 1, cat: 'Sueldo', fecha: f }));
it.push({ id: 'tv', tipo: 'gasto', monto: 300, moneda: 'USD', cuenta: 1, cat: 'Hogar', fecha: '2026-12-02', nota: 'Nevera' });
const base = { onb: true, disp: 'USD', rate: 230, rateDate: '2026-12-10', trendMode: 'mes', goals: [], items: it, cfOpen: true,
  accounts: [{ id: 1, nombre: 'Banco', moneda: 'USD', saldo: 1500, creado: '2026-08-01' }],
  payments: [{ id: 'q1', titulo: 'Condominio', monto: 90, moneda: 'USD', fecha: '2026-12-15', paid: false }, { id: 'q2', titulo: 'Cliente', monto: 120, moneda: 'USD', fecha: '2026-12-20', paid: false, cobro: true }] };
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x !== undefined ? ' — ' + x : ''));
  for (const [n, x, cs] of [['claro', {}, 'light'], ['oscuro', { theme: 'dark' }, 'dark'], ['bn', { mono: true }, 'light']]) {
    const ctx = await b.newContext({ ...devices['iPhone 15'], colorScheme: cs }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-10T12:00:00'));
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(d => { localStorage.setItem('gastos-v1', JSON.stringify(d)); localStorage.setItem('orbe-act', String(Date.now())); }, Object.assign({}, base, x));
    await p.goto(APP); await p.waitForTimeout(2500);
    const c = await p.evaluate(() => window.__cashflow('USD'));
    if (n === 'claro') {
      const k = c.calc, sum = c.disponible - c.comprometido + c.porCobrar + k.ing - k.fijos + k.fut - k.ritmo * k.dias;
      ok('las partes de la cuenta suman el fin de mes', Math.abs(sum - c.proyMes) < 0.011, sum.toFixed(2) + ' / ' + c.proyMes);
      ok('la nevera queda fuera del promedio', k.prom.fuera.length === 1 && k.prom.fuera[0].nota === 'Nevera', JSON.stringify(k.prom.fuera.map(f => f.nota)));
      ok('categorías de mayor a menor', k.prom.cats.length === 3 && k.prom.cats[0].v >= k.prom.cats[1].v, k.prom.cats.map(x => x.cat).join(', '));
      ok('sueldo que se repite cuenta como ingreso esperado', Math.abs(k.ing - 400) < 0.01, k.ing);
    }
    const row = await p.evaluate(() => [...document.querySelectorAll('#cf-rows .cf-row')].map(r => r.textContent).join(' | '));
    ok(n + ': la burbuja muestra el gasto por día', /Gastas por día \(promedio\)\$/.test(row), row.match(/Gastas por día[^|]*/));
    await p.click('#cf-how'); await p.waitForTimeout(1200);
    const s = await p.evaluate(() => ({ vis: !document.getElementById('pr-sheet').hidden, h: document.getElementById('h-pr').textContent, txt: document.getElementById('pr-body').textContent, spark: !!document.querySelector('#pr-spark svg path.ln'), area: !!document.querySelector('#pr-spark svg path.area') && !!document.querySelector('#pr-spark svg linearGradient'), icons: document.querySelectorAll('#pr-sheet .mp-ic svg').length }));
    ok(n + ': abre «Cierre de diciembre» con curva con degradado, ritmo e íconos', s.vis && /^Cierre de /.test(s.h) && s.spark && s.area && s.icons >= 3 && /Estimado al/.test(s.txt) && /por día ×/.test(s.txt) && /Nevera/.test(s.txt) && /Tu ritmo diario/.test(s.txt));
    if (x.mono) ok('blanco y negro sin color en la hoja', await p.evaluate(() => [...document.querySelectorAll('#pr-sheet .mp-pill, #pr-sheet .mp-big, #pr-sheet .mp-spark .ln, #pr-sheet .mp-ic, #pr-sheet .mp-cbar i, #pr-sheet .pra-val, #pr-sheet .pra-step')].every(e => { const st = getComputedStyle(e); return [st.color, st.backgroundColor, st.stroke].every(col => { if (!col || col === 'none') return true; const m = col.match(/\d+(?:\.\d+)?/g); return !m || m.length < 3 || (Math.abs(Number(m[0]) - Number(m[1])) < 1e-4 && Math.abs(Number(m[1]) - Number(m[2])) < 1e-4); }); })));
    if (n === 'claro') {
      ok('el teclado no se abre solo al abrir la hoja', await p.evaluate(() => document.activeElement.tagName !== 'INPUT'));
      const p0 = c.proyMes;
      await p.click('#pr-dec'); await p.waitForTimeout(200);
      const c1 = await p.evaluate(() => window.__cashflow('USD'));
      ok('botón − ajusta el gasto por día y recalcula fin de mes', c1.calc.manual && Math.abs(c1.proyMes - (p0 + c1.calc.dias)) < 0.02, c1.proyMes);
      await p.click('#pr-reset'); await p.waitForTimeout(200);
      const c2 = await p.evaluate(() => window.__cashflow('USD'));
      ok('«Usar promedio» devuelve al cálculo automático', !c2.calc.manual && Math.abs(c2.proyMes - p0) < 0.02, c2.proyMes);
    }
    await p.screenshot({ path: OUT + '/pr-' + n + '.png' });
    await p.click('#pr-close'); await p.waitForTimeout(900);
    ok(n + ': se cierra', await p.evaluate(() => document.getElementById('pr-sheet').hidden));
    await ctx.close();
  }
  console.log('errores', errs); await b.close();
})();
