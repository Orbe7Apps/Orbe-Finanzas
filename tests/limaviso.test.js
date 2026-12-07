// Aviso de límite en Nuevo movimiento (opción B): desde el 80 % y al pasarse, antes de guardar.
const path = require('path'), fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
const HOY = new Date('2026-11-12T12:00:00');
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x !== undefined ? ' — ' + x : ''));
  const base = require('./datos.js')();   // Alimentación: límite $150, llevas $62,40 en noviembre
  async function page(x, cs) {
    const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 2, colorScheme: cs || 'light' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(HOY);
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(d => { if (!localStorage.getItem('gastos-v1')) localStorage.setItem('gastos-v1', JSON.stringify(d)); localStorage.setItem('orbe-act', String(Date.now())); }, Object.assign(JSON.parse(JSON.stringify(base)), x || {}));
    await p.goto(APP); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#inst{display:none!important}' });
    await p.evaluate(() => document.getElementById('fab').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))); await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('[data-dial="mov"]').click()); await p.waitForTimeout(1200);
    return { p, ctx };
  }
  const setM = (p, v) => p.evaluate(v => { const m = document.getElementById('monto'); m.value = v; m.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  const cat = (p, c) => p.evaluate(c => { const s = document.getElementById('cat'); s.value = c; s.dispatchEvent(new Event('change', { bubbles: true })); }, c);
  const w = (p) => p.evaluate(() => { const e = document.getElementById('lim-warn'); return { h: e.hidden, t: e.textContent }; });
  let { p, ctx } = await page();
  await cat(p, 'Alimentación'); await setM(p, '10,00'); await p.waitForTimeout(200);
  ok('lejos del límite no avisa', (await w(p)).h);
  await setM(p, '60,00'); await p.waitForTimeout(300); let r = await w(p);
  ok('al 80 % avisa cuánto queda', !r.h && /llegas al 81 % de tu límite del mes · te quedan \$27,60/.test(r.t), r.t);
  await p.screenshot({ path: OUT + '/lw-L.png' });
  await setM(p, '100,00'); await p.waitForTimeout(300); r = await w(p);
  ok('si te pasas, dice por cuánto', !r.h && /te pasas por \$12,40 de tu límite del mes/.test(r.t), r.t);
  await cat(p, 'Transporte'); await p.waitForTimeout(300);
  ok('en una categoría sin límite no avisa', (await w(p)).h);
  await p.evaluate(() => document.querySelector('.type-seg [data-type="ingreso"]').click()); await p.waitForTimeout(300);
  ok('en un ingreso no avisa', (await w(p)).h);
  await p.evaluate(() => document.querySelector('.type-seg [data-type="gasto"]').click()); await p.waitForTimeout(300);
  await cat(p, 'Alimentación'); await setM(p, '60,00'); await p.waitForTimeout(300);
  const n0 = await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.length);
  await p.evaluate(() => document.getElementById('add').click()); await p.waitForTimeout(600);
  ok('el aviso no impide guardar', (await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.length)) === n0 + 1);
  await ctx.close();
  // semanal más apretado
  ({ p, ctx } = await page({ limitsW: { 'Restaurantes': 15 } }));
  await cat(p, 'Restaurantes'); await setM(p, '18,00'); await p.waitForTimeout(300); r = await w(p);
  ok('usa el límite semanal si es el más apretado', /te pasas por \$3,00 de tu límite semanal/.test(r.t), r.t);
  await ctx.close();
  // la escritura rápida también avisa
  ({ p, ctx } = await page());
  await p.fill('#qx', 'gasté 70 en el supermercado'); await p.press('#qx', 'Enter'); await p.waitForTimeout(500); r = await w(p);
  ok('con «Escribe o dicta» también avisa', !r.h && /88 %/.test(r.t), r.t);
  await ctx.close();
  for (const [n, x, cs] of [['D', { theme: 'dark' }, 'dark'], ['M', { mono: true }, 'light']]) {
    ({ p, ctx } = await page(x, cs)); await cat(p, 'Alimentación'); await setM(p, '60,00'); await p.waitForTimeout(800);
    await p.screenshot({ path: OUT + '/lw-' + n + '.png' });
    if (n === 'M') ok('blanco y negro sin color', await p.evaluate(() => { const c = getComputedStyle(document.getElementById('lim-warn')).color.match(/\d+/g).map(Number); return c[0] === c[1] && c[1] === c[2]; }));
    await ctx.close();
  }
  console.log('errores', errs); await b.close();
})();
