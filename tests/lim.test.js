// Límites semanales y mensuales por separado: una categoría puede tener los dos y se editan sin pisarse
const path = require('path'), fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
(async () => { const b = await chromium.launch(); const errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x ? ' — ' + x : ''));
  const t = new Date(), m1 = iso(new Date(t.getFullYear(), t.getMonth(), 1));
  const it = [{ id: 'a', tipo: 'gasto', cat: 'Transporte', monto: 20, moneda: 'USD', fecha: iso(t), cuenta: 2 }, { id: 'b', tipo: 'gasto', cat: 'Alimentación', monto: 80, moneda: 'USD', fecha: iso(t), cuenta: 2 }, { id: 'i', tipo: 'ingreso', cat: 'Sueldo', monto: 900, moneda: 'USD', fecha: m1, cuenta: 2 }];
  // Datos con el formato viejo: un solo periodo («sem») para todos los límites
  const d = { onb: true, theme: 'light', msumSeen: '2099-01', backupAt: Date.now(), rate: 230, rateDate: iso(t), accounts: [{ id: 2, nombre: 'Binance', moneda: 'USD', saldo: 1500, creado: '2026-01-01' }], items: it, limits: { 'Transporte': 25 }, limPer: 'sem' };
  const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
  await p.addInitScript(x => { if (!localStorage.getItem('gastos-v1')) localStorage.setItem('gastos-v1', JSON.stringify(x)); localStorage.setItem('orbe-act', String(Date.now())); }, d);
  await p.goto(APP); await p.waitForTimeout(3000); await p.addStyleTag({ content: '#inst{display:none!important}' });
  const st = () => p.evaluate(() => { window.__s && window.__s(); const o = JSON.parse(localStorage.getItem('gastos-v1')); return { m: o.limits || {}, w: o.limitsW || {}, per: o.limPer }; });
  await p.evaluate(() => document.querySelector('[data-cv-ring="Transporte"]') && 0);
  // Forzar un guardado tocando y cerrando la hoja de límites
  await p.evaluate(() => document.getElementById('cat-lim').click()); await p.waitForTimeout(400);
  await p.evaluate(() => document.getElementById('lim-save').click()); await p.waitForTimeout(400);
  let s = await st();
  ok('el límite semanal viejo pasa a ser semanal y el mensual queda libre', s.w['Transporte'] === 25 && !s.m['Transporte'] && s.per === undefined, JSON.stringify(s));
  // Hoja de una categoría: poner el mensual sin tocar el semanal
  const openCvl = () => p.evaluate(() => { const r = document.querySelector('[data-cv-ring="Transporte"]'); r.click(); });
  await openCvl(); await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('[data-cvd-lim="Transporte"]').click()); await p.waitForTimeout(500);
  ok('abre en Semanal (el que ya tiene) con su monto', await p.evaluate(() => document.querySelector('[data-cvl-per="sem"]').getAttribute('aria-pressed') === 'true' && /25/.test(document.getElementById('cvl-amt').value)), await p.evaluate(() => document.getElementById('cvl-amt').value));
  await p.evaluate(() => document.querySelector('[data-cvl-per="mes"]').click()); await p.waitForTimeout(200);
  ok('en Mensual el campo está vacío y muestra el semanal aparte', await p.evaluate(() => document.getElementById('cvl-amt').value === '' && /semanal/i.test(document.getElementById('cvl-per-note').textContent) && document.getElementById('cvl-del').hidden), await p.evaluate(() => document.getElementById('cvl-per-note').textContent));
  await p.evaluate(([q, v]) => { document.querySelector(q).value = v; }, ['#cvl-amt', '90,00']); await p.evaluate(() => document.getElementById('cvl-save').click()); await p.waitForTimeout(500);
  s = await st();
  ok('guardar el mensual no borra el semanal', s.w['Transporte'] === 25 && Math.abs(s.m['Transporte'] - 90) < 0.01, JSON.stringify(s));
  ok('el detalle muestra los dos límites', await p.evaluate(() => { const t = document.getElementById('cvcard').innerText; return /Límite de la semana/.test(t) && /Límite del mes/.test(t); }));
  await p.screenshot({ path: OUT + '/lim-detalle.png', fullPage: false });
  // Cambiar el semanal y quitarlo: el mensual sigue
  await p.evaluate(() => document.querySelector('[data-cvd-lim="Transporte"]').click()); await p.waitForTimeout(500);
  ok('con los dos, abre en Mensual', await p.evaluate(() => document.querySelector('[data-cvl-per="mes"]').getAttribute('aria-pressed') === 'true' && /90/.test(document.getElementById('cvl-amt').value)));
  await p.evaluate(() => document.querySelector('[data-cvl-per="sem"]').click()); await p.waitForTimeout(200);
  await p.evaluate(([q, v]) => { document.querySelector(q).value = v; }, ['#cvl-amt', '30,00']); await p.evaluate(() => document.getElementById('cvl-save').click()); await p.waitForTimeout(400);
  s = await st(); ok('modificar el semanal deja el mensual igual', s.w['Transporte'] === 30 && Math.abs(s.m['Transporte'] - 90) < 0.01, JSON.stringify(s));
  await p.evaluate(() => document.querySelector('[data-cvd-lim="Transporte"]').click()); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-cvl-per="sem"]').click()); await p.waitForTimeout(200);
  await p.evaluate(() => document.getElementById('cvl-del').click()); await p.waitForTimeout(400);
  s = await st(); ok('quitar el semanal deja el mensual', !s.w['Transporte'] && Math.abs(s.m['Transporte'] - 90) < 0.01, JSON.stringify(s));
  // Hoja de todos los límites: cada pestaña con su lista
  await p.evaluate(() => document.getElementById('cat-lim').click()); await p.waitForTimeout(400);
  const v = () => p.evaluate(() => document.querySelector('#lim-list [data-lim="Transporte"]').value);
  ok('Límites: en Mensual se ve el mensual', /90/.test(await v()));
  await p.evaluate(() => document.querySelector('[data-lper="sem"]').click()); await p.waitForTimeout(200);
  ok('Límites: en Semanal está vacío', (await v()) === '');
  await p.evaluate(([q, v]) => { document.querySelector(q).value = v; }, ['#lim-list [data-lim="Alimentación"]', '40,00']);
  await p.evaluate(() => document.querySelector('[data-lper="mes"]').click()); await p.waitForTimeout(200);
  ok('volver a Mensual conserva lo escrito', /90/.test(await v()) && await p.evaluate(() => document.querySelector('#lim-list [data-lim="Alimentación"]').value === ''));
  await p.evaluate(() => document.getElementById('lim-save').click()); await p.waitForTimeout(400);
  s = await st(); ok('guardar: semanal en Alimentación y mensual en Transporte', s.w['Alimentación'] === 40 && Math.abs(s.m['Transporte'] - 90) < 0.01 && !s.m['Alimentación'], JSON.stringify(s));
  ok('Alimentación (80 de 40 esta semana) se marca pasada', await p.evaluate(() => /lleva el 200 %/.test(document.querySelector('[data-cv-ring="Alimentación"]').getAttribute('aria-label'))), await p.evaluate(() => document.querySelector('[data-cv-ring="Alimentación"]').getAttribute('aria-label')));
  await ctx.close();
  console.log('errores', errs); if (errs.length) console.log('Error: hubo errores de página'); await b.close(); })();
