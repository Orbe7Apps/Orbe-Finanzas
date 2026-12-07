// Importar movimientos del banco (opción B, en Ajustes): CSV y Excel, vista previa, repetidos apagados y nada se guarda hasta «Agregar».
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const { chromium, devices } = require('playwright');
const HOY = new Date('2026-11-21T12:00:00');
// Un .xlsx mínimo (zip con deflate) para probar la lectura de Excel
function xlsx(rows) {
  const ss = [], idx = s => { let i = ss.indexOf(s); if (i < 0) { ss.push(s); i = ss.length - 1; } return i; };
  const col = j => String.fromCharCode(65 + j);
  const sheet = '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + rows.map((r, i) => '<row r="' + (i + 1) + '">' + r.map((v, j) => typeof v === 'number' ? '<c r="' + col(j) + (i + 1) + '"><v>' + v + '</v></c>' : '<c r="' + col(j) + (i + 1) + '" t="s"><v>' + idx(v) + '</v></c>').join('') + '</row>').join('') + '</sheetData></worksheet>';
  const sst = '<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + ss.map(s => '<si><t>' + s + '</t></si>').join('') + '</sst>';
  const files = [['xl/sharedStrings.xml', sst], ['xl/worksheets/sheet1.xml', sheet]], loc = [], cen = []; let off = 0;
  for (const [n, t] of files) {
    const raw = Buffer.from(t), d = zlib.deflateRawSync(raw), nb = Buffer.from(n);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(nb.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    loc.push(h, nb, d); cen.push(c, nb); off += 30 + nb.length + d.length;
  }
  const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, e]);
}
(async () => {
  const b = await chromium.launch(), errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x !== undefined ? ' — ' + x : ''));
  const base = require('./datos.js')();   // Binance (USD, id 2): sueldo $900 el 1 nov, Alimentación $43,68 el 2 nov
  async function page(st, cs) {
    const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 2, colorScheme: cs || 'light' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(HOY);
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(d => { if (!localStorage.getItem('gastos-v1')) localStorage.setItem('gastos-v1', JSON.stringify(d)); localStorage.setItem('orbe-act', String(Date.now())); }, Object.assign(JSON.parse(JSON.stringify(base)), st || {}));
    await p.goto(APP); await p.waitForTimeout(3200); await p.addStyleTag({ content: '#inst{display:none!important}' });
    return { p, ctx };
  }
  let { p, ctx } = await page();
  const P = t => p.evaluate(t => window.__impParse(t), t);
  // 1. Lectura de formatos de bancos
  let r = await P('Transaction Date,Post Date,Description,Category,Type,Amount,Memo\n11/18/2026,11/19/2026,UBER *TRIP,Travel,Sale,-7.40,\n11/15/2026,11/15/2026,PAYROLL ACME,,Payment,"1,250.00",\n');
  ok('formato EE. UU. (mes/día, coma de miles, signo)', r.length === 2 && r[0].fecha === '2026-11-18' && r[0].tipo === 'gasto' && r[0].monto === 7.4 && r[0].cat === 'Transporte' && r[1].tipo === 'ingreso' && r[1].monto === 1250 && r[1].cat === 'Sueldo', JSON.stringify(r));
  ok('descripción en mayúsculas queda legible', r[0].nota === 'Uber *Trip', r[0].nota);
  r = await P('Banco Ejemplo\nCuenta 0102-xxxx\n\nFecha;Concepto;Débito;Crédito;Saldo\n14/11/2026;FARMACIA SAAS;12,30;;987,70\n13/11/2026;PAGO NOMINA;;900,00;1.000,00\n02/11/2026;NETFLIX.COM;1.215,99;;100,00\n');
  ok('formato con títulos más abajo, «;», día/mes y débito/crédito', r.length === 3 && r[0].fecha === '2026-11-14' && r[0].cat === 'Salud' && r[1].tipo === 'ingreso' && r[1].monto === 900 && r[1].cat === 'Sueldo' && r[2].monto === 1215.99 && r[2].cat === 'Suscripciones', JSON.stringify(r));
  r = await P('Fecha,Descripción,Monto\n2026-11-10,Starbucks,5.50\n2026-11-09,Mercado Central,48.10\n');
  ok('tarjeta sin signo: los positivos se toman como gastos', r.length === 2 && r.every(x => x.tipo === 'gasto') && r[0].cat === 'Restaurantes' && r[1].cat === 'Alimentación', JSON.stringify(r));
  r = await P('Fecha;Tipo;Categoría;Cuenta;Hacia;Nota;Monto;Moneda;Equivalente en USD\n2026-11-02;Gasto;Mascotas;Binance;;Croquetas;-9,00;USD;-9,00\n');
  ok('lee la exportación de Orbe con su categoría', r.length === 1 && r[0].cat === 'Mascotas' && r[0].monto === 9 && r[0].tipo === 'gasto', JSON.stringify(r));
  r = await P('05/03/2026,Algo,-10\n');
  ok('sin títulos y fecha ambigua usa día/mes (país VE)', r.length === 1 && r[0].fecha === '2026-03-05', JSON.stringify(r));
  // 2. Ajustes: la fila está justo encima de Exportar
  await p.evaluate(() => document.getElementById('set-open').click()); await p.waitForTimeout(1200);
  const pos = await p.evaluate(() => { const a = document.getElementById('im-all'); return !!a && a.nextElementSibling && a.nextElementSibling.id === 'ex-all' && !!a.querySelector('.set-ic'); });
  ok('«Importar movimientos del banco» en Ajustes, encima de Exportar, con ícono', pos);
  await p.evaluate(() => document.getElementById('im-all').scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + '/im-ajustes.png' });
  // 3. Vista previa con un archivo: repetidos apagados y nada guardado todavía
  const csv = 'Fecha,Descripción,Monto\n18/11/2026,UBER,-7.40\n17/11/2026,Netflix,-15.99\n15/11/2026,Pago nómina,900.00\n14/11/2026,Farmacia Saas,-12.30\n12/11/2026,Mercado Central,-48.10\n10/11/2026,Starbucks,-5.50\n02/11/2026,Walmart,-43.68\n01/11/2026,Pago nómina,900.00\n';
  const n0 = await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.length);
  await p.setInputFiles('#im-file', { name: 'banco.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await p.waitForTimeout(1300);
  let s = await p.evaluate(() => ({ open: !document.getElementById('im-sheet').hidden, h: document.getElementById('h-im').textContent, sum: document.getElementById('im-sum').textContent, go: document.getElementById('im-go').textContent, rows: [...document.querySelectorAll('.im-row')].map(r => r.className + '|' + r.textContent) }));
  ok('abre la hoja de revisión con la cuenta', s.open && s.h === 'Importar a Binance', s.h);
  ok('cuenta los del archivo y los que ya estaban', /8 movimientos del archivo · 2 ya estaban \(no se agregan\)/.test(s.sum), s.sum);
  ok('el botón dice cuántos se agregan', s.go === 'Agregar 6 movimientos', s.go);
  ok('los repetidos quedan apagados y dicen «Ya está en Orbe»', s.rows.filter(x => /dup/.test(x) && !/\bon\b/.test(x) && /Ya está en Orbe/.test(x)).length === 2, s.rows.filter(x => /dup/.test(x)).join(' / '));
  ok('pone la categoría por la descripción', s.rows.some(x => /Uber.*Transporte/.test(x)) && s.rows.some(x => /Pago nómina15 nov · Sueldo/.test(x)), s.rows.slice(0, 3).join(' / '));
  ok('no guarda nada antes de tocar Agregar', n0 === await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.length));
  for (const [mn, st, cs] of [['claro', {}, 'light'], ['oscuro', { theme: 'dark' }, 'dark'], ['bn', { mono: true }, 'light']]) {
    const q = await page(st, cs);
    if (mn !== 'claro') { await q.p.evaluate(() => document.getElementById('set-open').click()); await q.p.waitForTimeout(1000); await q.p.evaluate(() => document.getElementById('im-all').scrollIntoView({ block: 'center' })); await q.p.waitForTimeout(400); await q.p.screenshot({ path: OUT + '/im-ajustes-' + mn + '.png' }); }
    await q.p.setInputFiles('#im-file', { name: 'banco.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }); await q.p.waitForTimeout(1400);
    await q.p.screenshot({ path: OUT + '/im-' + mn + '.png' });
    await q.ctx.close();
  }
  // 4. Desmarcar, cambiar categoría y agregar
  await p.evaluate(() => document.querySelector('.im-row[data-im="5"]').click()); await p.waitForTimeout(200);
  await p.evaluate(() => { const s = document.querySelector('[data-imc="3"]'); s.value = 'Cuidado personal'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.waitForTimeout(200);
  s = await p.evaluate(() => document.getElementById('im-go').textContent);
  ok('desmarcar uno baja la cuenta', s === 'Agregar 5 movimientos', s);
  await p.evaluate(() => document.getElementById('im-go').click()); await p.waitForTimeout(900);
  const its = await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.filter(i => i.src === 'banco'));
  ok('agrega solo los marcados, con su cuenta, moneda y marca de importado', its.length === 5 && its.every(i => i.cuenta === 2 && i.moneda === 'USD') && !its.some(i => i.nota === 'Starbucks') && !its.some(i => i.nota === 'Walmart'), its.map(i => i.nota).join(', '));
  ok('respeta la categoría cambiada', (its.find(i => i.nota === 'Farmacia Saas') || {}).cat === 'Cuidado personal');
  ok('cierra la hoja', await p.evaluate(() => document.getElementById('im-sheet').hidden));
  // Importar lo mismo otra vez: todo sale repetido
  await p.setInputFiles('#im-file', { name: 'banco.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }); await p.waitForTimeout(1200);
  s = await p.evaluate(() => document.getElementById('im-go').textContent);
  ok('al reimportar el mismo archivo solo quedan marcados los que no agregaste', s === 'Agregar 1 movimiento', s);
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  ok('Escape cierra la hoja', await p.evaluate(() => document.getElementById('im-sheet').hidden));
  // 5. Excel (.xlsx) con fechas como número de Excel
  const xb = xlsx([['Fecha', 'Descripción', 'Importe'], [46342, 'Farmacia', -20.5], [46341, 'Sueldo', 1000]]);
  await p.setInputFiles('#im-file', { name: 'banco.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: xb }); await p.waitForTimeout(1500);
  s = await p.evaluate(() => ({ sum: document.getElementById('im-sum').textContent, rows: [...document.querySelectorAll('.im-row')].map(r => r.textContent) }));
  ok('lee un Excel .xlsx', /2 movimientos del archivo/.test(s.sum) && /Farmacia.*16 nov.*−\$20,50/.test(s.rows[0]) && /Sueldo.*15 nov.*\+\$1\.000,00/.test(s.rows[1]), s.sum + ' | ' + s.rows.join(' / '));
  ok('sin errores de la página', !errs.length, errs.join(' | '));
  await b.close();
})();
