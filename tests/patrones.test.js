// Patrones del diagnóstico del mes: pagos que se repiten, el comercio al que más vuelves y el día de la semana.
const path = require('path');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const { chromium, devices } = require('playwright');
const HOY = new Date('2026-11-21T12:00:00');
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x !== undefined ? ' — ' + x : ''));
  let n = 0; const it = [];
  const g = (f, monto, cat, nota) => it.push({ id: 'x' + (n++), tipo: 'gasto', monto, moneda: 'USD', cuenta: 2, cat, fecha: f, nota });
  ['2026-09-05', '2026-10-05', '2026-11-05'].forEach(f => g(f, 15.99, 'Suscripciones', 'Netflix'));
  ['2026-10-08', '2026-11-08'].forEach(f => g(f, 9.99, 'Suscripciones', 'Spotify'));
  g('2026-10-10', 30, 'Ocio', 'Cine'); g('2026-11-10', 55, 'Ocio', 'Cine');   // no se repite igual: no cuenta
  ['2026-11-02', '2026-11-04', '2026-11-09', '2026-11-12', '2026-11-16'].forEach(f => g(f, 5.5, 'Restaurantes', 'Starbucks'));
  // sábados: mucho gasto
  ['2026-10-03', '2026-10-10', '2026-10-17', '2026-10-24', '2026-10-31', '2026-11-07', '2026-11-14'].forEach(f => g(f, 60, 'Alimentación', 'Mercado'));
  const d = { onb: true, disp: 'USD', rate: 230, rateDate: '2026-11-21', accounts: [{ id: 2, nombre: 'Banco', moneda: 'USD', saldo: 3000, creado: '2026-09-01' }], items: it };
  const ctx = await b.newContext({ ...devices['iPhone 15'] }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(HOY);
  await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
  await p.addInitScript(x => { localStorage.setItem('gastos-v1', JSON.stringify(x)); localStorage.setItem('orbe-act', String(Date.now())); }, d);
  await p.goto(APP); await p.waitForTimeout(3000);
  const P = await p.evaluate(() => window.__patterns('2026-11'));
  P.forEach(x => console.log('   ', x[1], '|', x[2]));
  const sub = P.find(x => /repiten/.test(x[1]));
  ok('detecta los pagos que se repiten (Netflix y Spotify, no el cine)', sub && /Netflix \$15,99/.test(sub[2]) && /Spotify \$9,99/.test(sub[2]) && !/Cine/.test(sub[2]) && /25,98/.test(sub[2]), sub && sub[2]);
  const com = P.find(x => /Vas mucho a/.test(x[1]));
  ok('el comercio al que más vuelves', com && /Starbucks/.test(com[1]) && /5 veces/.test(com[2]) && /27,50/.test(com[2]), com && com[1] + ' ' + com[2]);
  const dia = P.find(x => /gastas más/.test(x[1]));
  ok('el día de la semana', dia && /sábados/.test(dia[1]), dia && dia[1]);
  // sin datos suficientes no inventa nada
  const P2 = await p.evaluate(() => window.__patterns('2026-08'));
  ok('en un mes sin datos no dice nada', P2.length === 0, JSON.stringify(P2));
  // aparecen en «¿Cómo va mi mes?»
  console.log('errores', errs); await b.close();
})();
