// Varios días (opción A): el mismo cobro o pago en los días que elijas, cada uno aparte y contado una sola vez.
const path = require('path'), fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
const HOY = new Date('2026-11-12T12:00:00');
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x !== undefined ? ' — ' + x : ''));
  const base = require('./datos.js')();
  async function page(x, cs) {
    const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 2, colorScheme: cs || 'light' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(HOY);
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(d => { if (!localStorage.getItem('gastos-v1')) localStorage.setItem('gastos-v1', JSON.stringify(d)); localStorage.setItem('orbe-act', String(Date.now())); }, Object.assign(JSON.parse(JSON.stringify(base)), x || {}));
    await p.goto(APP); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#inst{display:none!important}' });
    await p.evaluate(() => document.querySelector('.tab[data-tab="2"]').click()); await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('[data-pay-tab="cobro"]').click()); await p.waitForTimeout(300);
    await p.evaluate(() => document.getElementById('pay-new').click()); await p.waitForTimeout(800);
    await p.evaluate(() => { document.getElementById('pg-titulo').value = 'Cliente'; const m = document.getElementById('pg-monto'); m.value = '50,00'; m.dispatchEvent(new Event('input', { bubbles: true })); });
    return { p, ctx };
  }
  const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')));
  const tx = (p, id) => p.evaluate(id => document.getElementById(id).textContent, id);
  let { p, ctx } = await page();
  ok('la etiqueta dice «Monto a cobrar» en un cobro', (await tx(p, 'pg-monto-l')) === 'Monto a cobrar');
  ok('el mes no se ve antes de elegir «Varios días»', !(await p.evaluate(() => document.getElementById('pg-days').classList.contains('open'))));
  await p.evaluate(() => document.querySelector('[data-pg-rep="d"]').click()); await p.waitForTimeout(600);
  ok('al elegir «Varios días» aparece el mes con hoy marcado', await p.evaluate(() => document.getElementById('pg-days').classList.contains('open') && document.querySelector('[data-pdd="2026-11-12"]').classList.contains('on')));
  ok('los días que ya pasaron no se pueden tocar', await p.evaluate(() => document.querySelector('[data-pdd="2026-11-11"]').disabled));
  for (const d of ['2026-11-12', '2026-11-13', '2026-11-20', '2026-11-27']) await p.evaluate(d => document.querySelector('[data-pdd="' + d + '"]').click(), d);
  await p.evaluate(() => document.getElementById('pg-dnext').click());
  await p.evaluate(() => document.querySelector('[data-pdd="2026-12-04"]').click()); await p.waitForTimeout(300);
  let h = await tx(p, 'pg-rep-hint');
  ok('dice cuántos cobros y el total', /^4 cobros de \$50,00 · \$200,00 en total$/.test(h), h);
  ok('el botón dice cuántos guarda', (await tx(p, 'pg-save')) === 'Guardar 4 cobros');
  ok('la ficha de fecha dice los días', await p.evaluate(() => document.querySelector('#pg-sheet .big-strip .ms span').textContent) === '4 días');
  await p.evaluate(() => document.getElementById('pg-dprev').click()); await p.waitForTimeout(1000);
  ok('el mes queda a la vista', await p.evaluate(() => { const r = document.getElementById('pg-days').getBoundingClientRect(), f = document.getElementById('pg-save').getBoundingClientRect(); return r.bottom <= f.top + 40; }));
  await p.screenshot({ path: OUT + '/varios-L.png' });
  const n0 = (await st(p)).payments.length;
  await p.evaluate(() => document.getElementById('pg-save').click()); await p.waitForTimeout(700);
  let s = await st(p), nuevos = s.payments.slice(n0);
  ok('guarda un cobro por día, sin repetir', nuevos.length === 4 && nuevos.map(x => x.fecha).join() === '2026-11-13,2026-11-20,2026-11-27,2026-12-04' && nuevos.every(x => x.cobro && x.monto === 50 && !x.serie) && new Set(nuevos.map(x => String(x.id))).size === 4, nuevos.map(x => x.fecha).join());
  ok('quedan en la lista de noviembre', (await p.evaluate(() => document.querySelectorAll('#pay-list .pay.cobro').length)) >= 3);
  const cf = await p.evaluate(() => window.__cashflow('USD').porCobrar);
  ok('«por cobrar» del mes suma solo los de noviembre (una vez cada uno)', Math.abs(cf - 150) < 0.01, cf);
  await ctx.close();
  // al editar no se ofrece «Varios días»
  ({ p, ctx } = await page({ payments: [{ id: 7, titulo: 'Cliente', monto: 50, moneda: 'USD', fecha: '2026-11-20', paid: false, cobro: true }] }));
  await p.evaluate(() => { document.getElementById('pg-close').click(); }); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('#pay-list [data-pid="7"] .pay-main, #pay-list [data-pid="7"]').click()); await p.waitForTimeout(800);
  ok('al editar no aparece «Varios días»', await p.evaluate(() => document.getElementById('pg-rep-d').hidden && document.getElementById('h-pg').textContent === 'Editar cobro'));
  await ctx.close();
  // pagos: misma función, otras palabras; sin días no guarda
  ({ p, ctx } = await page());
  await p.evaluate(() => document.querySelector('[data-pg-kind="pago"]').click());
  await p.evaluate(() => document.querySelector('[data-pg-rep="d"]').click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-pdd="2026-11-12"]').click()); await p.waitForTimeout(200);
  h = await tx(p, 'pg-rep-hint'); ok('sin días pide tocarlos', /Toca los días/.test(h), h);
  const n1 = (await st(p)).payments.length;
  await p.evaluate(() => document.getElementById('pg-save').click()); await p.waitForTimeout(400);
  ok('sin días no guarda y avisa', (await st(p)).payments.length === n1 && /Toca los días/.test(await tx(p, 'pg-err')));
  for (const d of ['2026-11-14', '2026-11-28']) await p.evaluate(d => document.querySelector('[data-pdd="' + d + '"]').click(), d);
  ok('en pagos el botón dice «Programar 2 pagos»', (await tx(p, 'pg-save')) === 'Programar 2 pagos');
  await p.evaluate(() => document.querySelector('[data-pg-rep="once"]').click()); await p.waitForTimeout(300);
  ok('al volver a «Una vez» queda la primera fecha elegida', (await p.evaluate(() => document.getElementById('pg-fecha').value)) === '2026-11-14');
  await ctx.close();
  for (const [n, x, cs] of [['D', { theme: 'dark' }, 'dark'], ['M', { mono: true }, 'light']]) {
    ({ p, ctx } = await page(x, cs));
    await p.evaluate(() => document.querySelector('[data-pg-rep="d"]').click());
    for (const d of ['2026-11-20', '2026-11-27']) await p.evaluate(d => document.querySelector('[data-pdd="' + d + '"]').click(), d);
    await p.waitForTimeout(1200); await p.screenshot({ path: OUT + '/varios-' + n + '.png' }); await ctx.close();
  }
  ok('sin errores de la página', !errs.length, errs.join(' | '));
  await b.close();
})();
