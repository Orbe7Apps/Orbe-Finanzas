// Historial: el calendario «Gastos por día» se pliega a la semana de hoy, como el de Pagos
const path = require('path'), fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x ? ' — ' + x : ''));
  const cm = new Date(); const ym = cm.getFullYear() + '-' + String(cm.getMonth() + 1).padStart(2, '0');
  const d = JSON.parse(JSON.stringify(require('./datos.js')()).replace(/2026-11-0/g, ym + '-0'));
  for (const cf of [{ n: 'L', st: {} }, { n: 'D', st: { theme: 'dark' } }, { n: 'M', st: { mono: true } }]) {
    const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 2, colorScheme: cf.st.theme || 'light' }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(x => { localStorage.setItem('gastos-v1', JSON.stringify(x)); localStorage.setItem('orbe-act', String(Date.now())); }, Object.assign({}, d, cf.st));
    await p.goto(APP); await p.waitForTimeout(4000); await p.addStyleTag({ content: '#inst{display:none!important}' });
    await p.click('.tab[data-tab="3"]'); await p.waitForTimeout(1200);
    const n = () => p.evaluate(() => document.querySelectorAll('#hist-days .hdot').length);
    const btn = () => p.evaluate(() => { const x = document.querySelector('#hist-days [data-cal-more]'); return x ? x.textContent : null; });
    if (cf.n === 'L') {
      ok('mes actual: solo la semana de hoy', (await n()) <= 7 && (await p.evaluate(() => !!document.querySelector('#hist-days .hdot.hoy'))), (await n()) + ' días');
      ok('botón «Ver todo el mes»', (await btn()) === 'Ver todo el mes');
      ok('separado de la búsqueda (≥ 16 px)', await p.evaluate(() => document.getElementById('hist-q').parentNode.getBoundingClientRect().top - document.getElementById('hist-days').getBoundingClientRect().bottom >= 16));
    }
    await p.screenshot({ path: OUT + '/hcal-' + cf.n + '-0.png', clip: { x: 0, y: 0, width: 393, height: 560 } });
    await p.click('#hist-days [data-cal-more]'); await p.waitForTimeout(700);
    if (cf.n === 'L') {
      ok('al tocarlo se ve todo el mes', (await n()) >= 28, (await n()) + ' días');
      ok('y el botón dice «Ver solo esta semana»', (await btn()) === 'Ver solo esta semana');
      await p.click('#hist-days [data-cal-more]'); await p.waitForTimeout(700);
      ok('tocar otra vez lo pliega', (await n()) <= 7);
      await p.click('#hist-prev'); await p.waitForTimeout(600); await p.click('#hist-prev'); await p.waitForTimeout(900);
      ok('mes pasado con gastos: todo el mes y sin botón', (await n()) >= 28 && (await btn()) === null);
      await p.click('#hist-next'); await p.waitForTimeout(600); await p.click('#hist-next'); await p.waitForTimeout(900);
    }
    await p.screenshot({ path: OUT + '/hcal-' + cf.n + '-1.png', clip: { x: 0, y: 0, width: 393, height: 760 } });
    await ctx.close();
  }
  console.log('errores', errs); await b.close(); })();
