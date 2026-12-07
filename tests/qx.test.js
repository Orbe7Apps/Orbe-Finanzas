// Escribe o dicta (registro rápido): la frase llena Nuevo movimiento y nada se guarda hasta tocar «Agregar movimiento».
const path = require('path'), fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
const HOY = new Date('2026-11-12T12:00:00');   // jueves
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x !== undefined ? ' — ' + x : ''));
  const base = require('./datos.js')();
  const d = Object.assign(base, {
    country: 'VE', disp: 'USD', lastAcc: 2,
    accounts: base.accounts.concat([{ id: 5, nombre: 'Banco de Venezuela', moneda: 'VES', saldo: 50000, creado: '2026-09-01' }, { id: 6, nombre: 'Efectivo', moneda: 'USD', saldo: 80, creado: '2026-09-01' }, { id: 7, nombre: 'Ahorro', moneda: 'USD', saldo: 300, creado: '2026-09-01', ahorro: true }]),
    items: base.items.concat([{ id: 'h1', tipo: 'gasto', cat: 'Hogar', monto: 12, moneda: 'USD', fecha: '2026-11-03', cuenta: 6, nota: 'Ferretería El Clavo' }])
  });
  async function page(cf) {
    const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 2, colorScheme: cf.cs || 'light' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(HOY);
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(x => { if (!localStorage.getItem('gastos-v1')) localStorage.setItem('gastos-v1', JSON.stringify(x)); localStorage.setItem('orbe-act', String(Date.now())); }, Object.assign({}, d, cf.st || {}));
    await p.goto(APP); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#inst{display:none!important}' });
    return { p, ctx };
  }
  let { p, ctx } = await page({});
  // 1. El intérprete
  const P = (t, tipo) => p.evaluate(([t, tipo]) => window.__qxParse(t, tipo), [t, tipo || 'gasto']);
  const cases = [
    ['Gasté 25 dólares en supermercado', { tipo: 'gasto', monto: 25, moneda: 'USD', cat: 'Alimentación', nota: 'Supermercado', cuenta: 2 }],
    ['25 en súper', { monto: 25, cat: 'Alimentación', nota: 'Súper' }],
    ['pagué la luz 30,50', { monto: 30.5, cat: 'Servicios', nota: 'Luz' }],
    ['Taxi 8$ ayer', { monto: 8, moneda: 'USD', cat: 'Transporte', fecha: '2026-11-11', nota: 'Taxi' }],
    ['1.200 bs de farmacia con Banco de Venezuela', { monto: 1200, moneda: 'VES', cuenta: 5, cat: 'Salud', nota: 'Farmacia' }],
    ['almuerzo 12,75 en efectivo', { monto: 12.75, cuenta: 6, cat: 'Restaurantes', nota: 'Almuerzo' }],
    ['Me pagaron la quincena 450', { tipo: 'ingreso', monto: 450, cat: 'Sueldo', nota: 'Quincena' }],
    ['recibí 100 de un cliente', { tipo: 'ingreso', monto: 100, cat: 'Freelance' }],
    ['ferretería el clavo 9', { monto: 9, cat: 'Hogar', cuenta: 6, nota: 'Ferretería el clavo' }],
    ['Netflix 15.99 el lunes', { monto: 15.99, cat: 'Suscripciones', fecha: '2026-11-09', nota: 'Netflix' }],
    ['regalo para mamá 40 el 3 de noviembre', { monto: 40, cat: 'Regalos', fecha: '2026-11-03', nota: 'Regalo para mamá' }],
    ['gasté en el cine', { cat: 'Ocio', nota: 'Cine' }],
    ['algo raro 7', { monto: 7, nota: 'Algo raro' }]
  ];
  for (const [t, exp] of cases) {
    const r = await P(t);
    const bad = Object.keys(exp).filter(k => r[k] !== exp[k]);
    ok('«' + t + '»', !bad.length, bad.length ? bad.map(k => k + ': ' + JSON.stringify(r[k]) + ' ≠ ' + JSON.stringify(exp[k])).join(', ') : '');
  }
  const r0 = await P('gasté en el cine'); ok('sin monto: lo dice y no inventa uno', r0.monto === undefined && r0.falta.indexOf('monto') >= 0);
  const r1 = await P('algo raro 7'); ok('sin categoría reconocible: no inventa una', !r1.cat);
  // 2. En la hoja: llena, no guarda, y guarda bien al tocar Agregar
  const n0 = await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.length);
  await p.evaluate(() => { document.getElementById('fab').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); });
  await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('[data-dial="mov"]').click()); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('qx-mic').click()); await p.waitForTimeout(300);
  ok('la barra está arriba del monto', await p.evaluate(() => { const q = document.getElementById('qx-w'); return !q.hidden && q.getBoundingClientRect().bottom <= document.getElementById('amt-card').getBoundingClientRect().top + 1; }));
  await p.fill('#qx', 'Gasté 25 dólares en supermercado'); await p.press('#qx', 'Enter'); await p.waitForTimeout(500);
  const f = await p.evaluate(() => ({ m: document.getElementById('monto').value, c: document.getElementById('cat').value, n: document.getElementById('nota').value, cu: document.getElementById('cuenta').value, h: document.getElementById('qx-hint').textContent, open: !document.getElementById('sheet').hidden }));
  ok('la hoja queda llena con lo que dijiste', f.m === '25,00' && f.c === 'Alimentación' && f.n === 'Supermercado' && f.cu === '2', JSON.stringify(f));
  ok('pide revisar y no guarda nada', f.open && /Revisa/.test(f.h) && (await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.length)) === n0, f.h);
  await p.screenshot({ path: OUT + '/qx-L.png' });
  await p.evaluate(() => document.getElementById('add').click()); await p.waitForTimeout(600);
  const last = await p.evaluate(() => { const it = JSON.parse(localStorage.getItem('gastos-v1')).items; return it[it.length - 1]; });
  ok('al tocar Agregar se guarda una sola vez y bien', last.monto === 25 && last.cat === 'Alimentación' && last.nota === 'Supermercado' && last.tipo === 'gasto' && (await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.length)) === n0 + 1, JSON.stringify(last));
  // la nota escrita a mano recuerda la categoría y la cuenta de ese comercio
  await p.evaluate(() => { document.getElementById('fab').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); }); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('[data-dial="mov"]').click()); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('qx-mic').click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.getElementById('ms-nota').click()); await p.waitForTimeout(400);
  await p.fill('#nota', 'ferretería el clavo'); await p.evaluate(() => document.getElementById('nota').dispatchEvent(new Event('change', { bubbles: true }))); await p.waitForTimeout(400);
  const nm = await p.evaluate(() => ({ c: document.getElementById('cat').value, cu: document.getElementById('cuenta').value }));
  ok('nota a mano: pone la categoría y la cuenta de la última vez', nm.c === 'Hogar' && nm.cu === '6', JSON.stringify(nm));
  await p.evaluate(() => { const b = [...document.querySelectorAll('#cat-quick [data-c], #cat-quick button')].find(x => /Restaurantes/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(300);
  const c1 = await p.evaluate(() => document.getElementById('cat').value);
  await p.fill('#nota', 'Ferretería El Clavo'); await p.evaluate(() => document.getElementById('nota').dispatchEvent(new Event('change', { bubbles: true }))); await p.waitForTimeout(400);
  ok('si ya elegiste la categoría, la respeta', await p.evaluate(() => document.getElementById('cat').value) === c1 && c1 !== 'Hogar', c1);
  const nn = await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.length);
  ok('y no guarda nada', nn === n0 + 1);
  await p.evaluate(() => document.getElementById('sheet-close').click()); await p.waitForTimeout(700);
  // al editar un movimiento la barra no aparece
  await p.evaluate(() => document.querySelector('.tab[data-tab="3"]').click()); await p.waitForTimeout(900);
  await p.evaluate((id) => { const e = document.querySelector('[data-h-edit="' + id + '"]'); if (e) e.click(); }, last.id); await p.waitForTimeout(1000);
  const ed = await p.evaluate(() => ({ t: document.getElementById('h-new').textContent, h: document.getElementById('qx-w').hidden, open: !document.getElementById('sheet').hidden }));
  ok('al editar un movimiento no aparece la barra', ed.open && ed.h && /Editar/.test(ed.t), JSON.stringify(ed));
  await p.evaluate(() => document.getElementById('sheet-close').click()); await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelector('.tab[data-tab="0"]') && document.querySelector('.tab[data-tab="0"]').click()); await p.waitForTimeout(700);
  // ingreso cambia el tipo de la hoja
  await p.evaluate(() => { document.getElementById('fab').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); }); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('[data-dial="mov"]').click()); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('qx-mic').click()); await p.waitForTimeout(300);
  ok('al abrir de nuevo la barra está vacía', await p.evaluate(() => document.getElementById('qx').value === '' && document.getElementById('qx-hint').hidden));
  await p.fill('#qx', 'me pagaron la quincena 450'); await p.press('#qx', 'Enter'); await p.waitForTimeout(500);
  ok('un ingreso cambia la hoja a Ingreso', await p.evaluate(() => document.querySelector('.type-seg [data-type="ingreso"]').getAttribute('aria-pressed') === 'true' && document.getElementById('cat').value === 'Sueldo'));
  await p.fill('#qx', 'gasté en el cine'); await p.press('#qx', 'Enter'); await p.waitForTimeout(400);
  ok('sin monto avisa', await p.evaluate(() => /monto/.test(document.getElementById('qx-hint').textContent)));
  await ctx.close();
  // 4. Capturas en oscuro y blanco y negro
  for (const [n, cf] of [['D', { cs: 'dark', st: { theme: 'dark' } }], ['M', { st: { mono: true } }]]) {
    ({ p, ctx } = await page(cf));
    await p.evaluate(() => { document.getElementById('fab').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); }); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('[data-dial="mov"]').click()); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('qx-mic').click()); await p.waitForTimeout(300);
    await p.screenshot({ path: OUT + '/qx-' + n + '-0.png' });
    await p.fill('#qx', 'Gasté 25 dólares en supermercado'); await p.press('#qx', 'Enter'); await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + '/qx-' + n + '.png' });
    if (n === 'M') ok('blanco y negro: la barra no tiene color', await p.evaluate(() => { const s = getComputedStyle(document.querySelector('.qx svg')).color; const m = s.match(/\d+/g).map(Number); return m[0] === m[1] && m[1] === m[2]; }));
    await ctx.close();
  }
  console.log('errores', errs); await b.close();
})();
