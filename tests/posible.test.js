// Cobros posibles (opción A, 08-12-2026): en la hoja de cobro se elige Seguro o Posible; lo posible no se suma
// a fin de mes y «Cómo se calcula» dice cuánto quedaría si llega. Los botones Pago/Cobro y Seguro/Posible van centrados.
// Uso: node tests/posible.test.js   (capturas en tests/out/posible-*.png)
const path = require('path'), fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../index.html'), OUT = path.resolve(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
const it = []; for (let i = 0; i < 30; i++) { const d = new Date('2026-11-11T12:00:00'); d.setDate(d.getDate() + i); it.push({ id: 'c' + i, tipo: 'gasto', monto: 10, moneda: 'USD', cuenta: 1, cat: 'Alimentación', fecha: d.toISOString().slice(0, 10) }); }
const base = { onb: true, disp: 'USD', rate: 230, rateDate: '2026-12-10', trendMode: 'mes', goals: [], items: it, cfOpen: true,
  accounts: [{ id: 1, nombre: 'Banco', moneda: 'USD', saldo: 1000, creado: '2026-08-01' }],
  payments: [{ id: 'q1', titulo: 'Condominio', monto: 90, moneda: 'USD', fecha: '2026-12-15', paid: false }, { id: 'q2', titulo: 'Sueldo', monto: 200, moneda: 'USD', fecha: '2026-12-15', paid: false, cobro: true },
    { id: 'q3', titulo: 'Posible aguinaldo', monto: 150, moneda: 'USD', fecha: '2026-12-20', paid: false, cobro: true, posible: true }] };
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x !== undefined ? ' — ' + x : ''));
  for (const [n, x, cs] of [['claro', {}, 'light'], ['oscuro', { theme: 'dark' }, 'dark'], ['bn', { mono: true }, 'light']]) {
    const ctx = await b.newContext({ ...devices['iPhone 15'], colorScheme: cs }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-10T12:00:00'));
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(d => { if (!localStorage.getItem('gastos-v1')) localStorage.setItem('gastos-v1', JSON.stringify(d)); localStorage.setItem('orbe-act', String(Date.now())); }, Object.assign({}, base, x));
    await p.goto(APP); await p.waitForTimeout(2500);
    const c = await p.evaluate(() => window.__cashflow('USD'));
    if (n === 'claro') {
      ok('el cobro posible no se suma: por cobrar solo lo seguro', c.porCobrar === 200 && c.porCobrarPosible === 150, c.porCobrar + ' / ' + c.porCobrarPosible);
      // 1000 − 300 gastado (ya en el saldo) = 700; − 90 + 200 − 10 × 21
      ok('fin de mes sin lo posible', c.proyMes === Math.round((c.disponible - 90 + 200 - 210) * 100) / 100, c.proyMes);
    }
    await p.click('#cf-how'); await p.waitForTimeout(1000);
    const txt = await p.evaluate(() => document.getElementById('pr-body').textContent);
    const exp = (c.proyMes + 150).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    ok(n + ': «Cómo se calcula» dice cuánto quedaría si llega lo posible', txt.includes('Si llega lo posible (+$150,00): $' + exp), exp);
    await p.click('#pr-close'); await p.waitForTimeout(700);
    // Hoja de cobro: Seguro / Posible, centrado, y se guarda
    await p.evaluate(() => document.querySelector('.tab[data-tab="2"]').click()); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('[data-pay-tab="cobro"]').click()); await p.waitForTimeout(300);
    await p.evaluate(() => document.getElementById('pay-new').click()); await p.waitForTimeout(900);
    const lay = await p.evaluate(() => {
      const sh = document.querySelector('#pg-sheet .sheet').getBoundingClientRect(), cen = el => { const r = el.getBoundingClientRect(); return Math.abs((r.left + r.right) / 2 - (sh.left + sh.right) / 2); };
      return { vis: !document.getElementById('pg-seg-w').hidden, k: cen(document.querySelector('.pg-kind')), s: cen(document.querySelector('.pg-seg')) };
    });
    ok(n + ': Seguro/Posible solo en cobros y los dos selectores centrados', lay.vis && lay.k < 2 && lay.s < 2, JSON.stringify(lay));
    await p.evaluate(() => { document.getElementById('pg-titulo').value = 'Bono'; const m = document.getElementById('pg-monto'); m.value = '80,00'; m.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.click('[data-pg-pos="1"]'); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('#pg-sheet .sheet').scrollTo(0, 400)); await p.waitForTimeout(300);
    await p.screenshot({ path: OUT + '/posible-' + n + '.png' });
    await p.click('#pg-save'); await p.waitForTimeout(800);
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).payments.filter(x => x.titulo === 'Bono')[0]);
    ok(n + ': se guarda como posible', saved && saved.posible === true && saved.cobro === true, JSON.stringify(saved && { posible: saved.posible }));
    const row = await p.evaluate(() => [...document.querySelectorAll('.pay')].map(l => l.textContent).find(t => t.includes('Bono')) || '');
    ok(n + ': en la lista dice «Posible»', /Posible/.test(row), row.slice(0, 60));
    await p.evaluate(() => document.getElementById('pay-new').click()); await p.waitForTimeout(600);
    await p.click('[data-pg-kind="pago"]'); await p.waitForTimeout(200);
    ok(n + ': en pagos no aparece', await p.evaluate(() => document.getElementById('pg-seg-w').hidden));
    await ctx.close();
  }
  console.log('errores', errs); await b.close();
})();
