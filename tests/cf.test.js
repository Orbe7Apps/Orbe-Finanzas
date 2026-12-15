// Flujo de caja en Inicio (opción A): «Libre para usar» bajo el total, el detalle al tocarla y el aviso de déficit.
const path = require('path'), fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
const HOY = new Date('2026-11-12T12:00:00');   // jueves
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x !== undefined ? ' — ' + x : ''));
  const base = require('./datos.js')();
  const pays = (big) => [{ id: 'p1', titulo: 'Alquiler', monto: big ? 2600 : 600, moneda: 'USD', fecha: '2026-11-20', paid: false }, { id: 'p2', titulo: 'Internet', monto: 40, moneda: 'USD', fecha: '2026-11-15', paid: false }, { id: 'p3', titulo: 'Cliente', monto: 150, moneda: 'USD', fecha: '2026-11-25', paid: false, cobro: true }];
  const D = (x) => Object.assign(JSON.parse(JSON.stringify(base)), {
    goals: [{ id: 901, nombre: 'Viaje', meta: 800, moneda: 'USD' }],
    items: base.items.concat([{ id: 's1', tipo: 'ahorro', monto: 100, moneda: 'USD', cuenta: 2, cat: 'Ahorro', fecha: '2026-11-03' }, { id: 's2', tipo: 'traspaso', fecha: '2026-11-05', cat: 'Ahorro', moneda: 'USD', monto: 200, desde: { k: 'cuenta', id: 2, moneda: 'USD', monto: 200 }, hacia: { k: 'meta', id: 901, moneda: 'USD', monto: 200 } }]),
    payments: pays(false) }, x || {});
  async function page(data, cs, keep) {
    const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 2, colorScheme: cs || 'light' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
    await p.clock.setFixedTime(HOY);
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(([x, keep]) => { if (!localStorage.getItem('gastos-v1')) localStorage.setItem('gastos-v1', JSON.stringify(x)); localStorage.setItem('orbe-act', String(Date.now())); }, [data, !!keep]);
    await p.goto(APP); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#inst{display:none!important}' });
    return { p, ctx };
  }
  const st = (p) => p.evaluate(() => { const w = document.getElementById('cf-w'), l = document.getElementById('cf-line'), r = document.getElementById('cf-rows'); return { hid: w.hidden, line: l.textContent, exp: l.getAttribute('aria-expanded'), boxH: Math.round(document.getElementById('cf-box').getBoundingClientRect().height), rows: r.innerText.replace(/\s+/g, ' ').trim(), cf: window.__cashflow() }; });
  let { p, ctx } = await page(D());
  let s = await st(p);
  ok('se ve «Libre para usar» con el número del cálculo', !s.hid && /Libre para usar/.test(s.line) && s.line.indexOf('1.665,12') >= 0, s.line);
  ok('el detalle empieza cerrado', s.exp === 'false' && s.boxH < 2, s.boxH);
  ok('va entre el total y la píldora «este mes»', await p.evaluate(() => { const ids = ['balance', 'cf-w', 'bal-delta'].map(i => document.getElementById(i).getBoundingClientRect().top); return ids[0] < ids[1] && ids[1] < ids[2]; }));
  await p.screenshot({ path: OUT + '/cf-L-0.png', clip: { x: 0, y: 0, width: 393, height: 700 } });
  await p.click('#cf-line'); await p.waitForTimeout(1000); s = await st(p);
  ok('al tocarla se despliega el detalle', s.exp === 'true' && s.boxH > 150, s.boxH);
  ok('el detalle suma bien', /Disponible hoy \$2\.305,12/.test(s.rows) && /Pagos por vencer este mes −\$640,00/.test(s.rows) && /Libre para usar \$1\.665,12/.test(s.rows) && /Reservado \(ahorro y metas\) \$300,00/.test(s.rows) && /Por cobrar este mes \+\$150,00/.test(s.rows) && /A fin de mes \(estimado\)/.test(s.rows), s.rows);
  await p.screenshot({ path: OUT + '/cf-L-1.png', clip: { x: 0, y: 0, width: 393, height: 780 } });
  await p.reload(); await p.waitForTimeout(5500); s = await st(p);
  ok('se recuerda abierto tras recargar', s.exp === 'true' && s.boxH > 150, s.boxH);
  await p.click('#cf-line'); await p.waitForTimeout(1000); s = await st(p);
  ok('tocar otra vez lo pliega', s.exp === 'false' && s.boxH < 2, s.boxH);
  // ocultar montos de ahorro
  await ctx.close();
  ({ p, ctx } = await page(D({ hideSav: true, cfOpen: true }))); s = await st(p);
  ok('con los ahorros ocultos, lo reservado también se oculta', /Reservado \(ahorro y metas\) ••••/.test(s.rows), s.rows);
  await ctx.close();
  // sin pagos pendientes: sigue visible en Inicio para ver la estimación del mes
  ({ p, ctx } = await page(D({ payments: [] }))); s = await st(p);
  ok('sin pagos por vencer sigue visible con «Libre para usar»', !s.hid && /Libre para usar/.test(s.line));
  await p.click('#set-cf'); await p.waitForTimeout(200); s = await st(p);
  ok('apagar «Estimaciones del mes» en Ajustes oculta «Libre para usar»', s.hid); await ctx.close();
  // déficit
  ({ p, ctx } = await page(D({ payments: pays(true) }))); s = await st(p);
  ok('si el mes queda en rojo, avisa el día', !s.hid && /El 20 nov quedarías en/.test(s.line) && s.cf.deficit && s.cf.deficit.fecha === '2026-11-20', s.line);
  await p.screenshot({ path: OUT + '/cf-L-def.png', clip: { x: 0, y: 0, width: 393, height: 700 } });
  await ctx.close();
  // con gráfico: la línea y la píldora siguen bajo el total, antes del gráfico
  ({ p, ctx } = await page(D({ trendMode: 'mes' })));
  ok('con gráfico: la línea y la píldora siguen bajo el total', await p.evaluate(() => { const t = id => document.getElementById(id).getBoundingClientRect().top; return !document.getElementById('cf-w').hidden && t('cf-w') < t('bal-delta') && t('bal-delta') < t('trend') && document.getElementById('bal-delta').previousElementSibling === document.getElementById('cf-w'); }));
  await ctx.close();
  // oscuro y blanco y negro
  for (const [n, x, cs] of [['D', { theme: 'dark', cfOpen: true }, 'dark'], ['M', { mono: true, cfOpen: true }, 'light'], ['Mdef', { mono: true, payments: pays(true) }, 'light']]) {
    ({ p, ctx } = await page(D(x), cs)); await p.waitForTimeout(600);
    await p.screenshot({ path: OUT + '/cf-' + n + '.png', clip: { x: 0, y: 0, width: 393, height: 780 } });
    if (n[0] === 'M') ok('blanco y negro sin color' + (n === 'Mdef' ? ' (aviso)' : ''), await p.evaluate(() => { const c = getComputedStyle(document.getElementById('cf-line')).color.match(/\d+/g).map(Number); return c[0] === c[1] && c[1] === c[2]; }));
    await ctx.close();
  }
  console.log('errores', errs); await b.close();
})();
