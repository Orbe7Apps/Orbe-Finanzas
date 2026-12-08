// Registro mínimo (opción B, 07-12-2026): el + abre el menú y «Nuevo movimiento» abre la hoja limpia; mantener presionado abre Plantillas.
// La hoja no tiene títulos, el dictado es un micrófono junto a las fichas y las categorías son círculos con «Más».
const path = require('path');
const APP = 'file://' + path.resolve(__dirname, '../index.html');
const { chromium, devices } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = [];
  const ok = (n, c, x) => console.log((c ? '✓ ' : '✗ FALLA ') + n + (x ? ' — ' + x : ''));
  for (const mono of [false, true]) {
    const d = require('./datos.js')(); if (mono) d.mono = true; d.accounts[0].nombre = 'Banco Nacional de Crédito Ahorros';
    const ctx = await b.newContext({ ...devices['iPhone 15'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/, r => r.abort());
    await p.addInitScript(x => { if (!localStorage.getItem('gastos-v1')) localStorage.setItem('gastos-v1', JSON.stringify(x)); localStorage.setItem('orbe-act', String(Date.now())); }, d);
    await p.goto(APP); await p.waitForTimeout(3500);
    const t = mono ? 'b/n: ' : '';
    await p.evaluate(() => document.getElementById('fab').click()); await p.waitForTimeout(500);
    ok(t + 'un toque en + abre el menú', await p.evaluate(() => !document.getElementById('dial').hidden && document.getElementById('sheet').hidden));
    await p.evaluate(() => document.querySelector('[data-dial="mov"]').click()); await p.waitForTimeout(900);
    ok(t + '«Nuevo movimiento» abre la hoja', await p.evaluate(() => !document.getElementById('sheet').hidden));
    const s = await p.evaluate(() => ({ title: getComputedStyle(document.getElementById('h-new')).position === 'absolute', lab: document.getElementById('monto-label').classList.contains('sr-only'), qx: document.getElementById('qx-w').hidden, mas: document.querySelector('#cat-btn span').textContent, row: !!document.querySelector('.cat-row #cat-quick') && !!document.querySelector('.cat-row #cat-btn'), add: document.getElementById('add').textContent }));
    ok(t + 'sin título ni «Monto ($)» a la vista', s.title && s.lab, JSON.stringify(s));
    ok(t + 'categorías en una fila con «Más»', s.row && s.mas === 'Más', s.mas);
    ok(t + 'el botón dice «Agregar»', s.add === 'Agregar', s.add);
    ok(t + 'la barra de dictado empieza oculta', s.qx);
    const ln = await p.evaluate(() => { const r = [...document.querySelectorAll('#mv-strip .ms')].map(e => e.getBoundingClientRect()), m = document.getElementById('qx-mic'), mr = m.getBoundingClientRect(), sr = m.querySelector('svg').getBoundingClientRect(); const row = document.getElementById('ms-row').getBoundingClientRect(); return { tops: new Set(r.map(x => Math.round(x.top))).size, inside: row.right <= mr.left && mr.right <= innerWidth, dx: Math.abs(sr.left + sr.width / 2 - mr.left - mr.width / 2), dy: Math.abs(sr.top + sr.height / 2 - mr.top - mr.height / 2) }; });
    ok(t + 'con un nombre de cuenta largo, fichas y micrófono siguen en una línea', ln.tops === 1 && ln.inside, JSON.stringify(ln));
    ok(t + 'el micrófono queda centrado en su círculo', ln.dx < 0.5 && ln.dy < 0.5, JSON.stringify(ln));
    // Con una nota muy larga, la cuenta no se sale de su burbuja: la fila se desliza de lado y el micrófono queda fijo (opción A, 08-12-2026)
    await p.evaluate(() => { const n = document.getElementById('nota'); n.value = 'Compra en el supermercado Central Madeirense de la avenida'; n.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(300);
    const nl = await p.evaluate(() => { const a = document.getElementById('ms-acc'), ar = a.getBoundingClientRect(), av = a.querySelector('.acc-av').getBoundingClientRect(), r = document.getElementById('ms-row'), m = document.getElementById('qx-mic').getBoundingClientRect(); const before = r.scrollLeft; r.scrollLeft = 999; const moved = r.scrollLeft > before; r.scrollLeft = 0; return { avIn: av.left >= ar.left - 0.5 && av.right <= ar.right + 0.5, moved, mic: m.right <= innerWidth && m.width === 40, fade: r.style.getPropertyValue('--fr') }; });
    ok(t + 'con una nota larga la cuenta no se sale de su burbuja y la fila se desliza', nl.avIn && nl.moved && nl.mic && nl.fade === '22px', JSON.stringify(nl));
    await p.evaluate(() => { const n = document.getElementById('nota'); n.value = ''; n.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(100);
    await p.evaluate(() => document.getElementById('qx-mic').click()); await p.waitForTimeout(300);
    ok(t + 'el micrófono muestra la barra', await p.evaluate(() => !document.getElementById('qx-w').hidden && document.activeElement.id === 'qx'));
    if (mono) {
      const col = await p.evaluate(() => [...document.querySelectorAll('#sheet .cat-row .cq svg, #sheet .cat-row .cb-ic')].map(e => getComputedStyle(e).backgroundColor).filter(c => { const m = c.match(/\d+(\.\d+)?/g); if (!m) return false; const [r, g, bl] = m.map(Number); return Math.max(r, g, bl) - Math.min(r, g, bl) > 12; }));
      ok('b/n: los círculos no tienen color', col.length === 0, JSON.stringify(col));
    }
    const n0 = await p.evaluate(() => JSON.parse(localStorage.getItem('gastos-v1')).items.length);
    await p.evaluate(() => { const m = document.getElementById('monto'); m.value = '7,00'; m.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#cat-quick .cq:nth-child(2)').click(); });
    await p.waitForTimeout(200); await p.evaluate(() => document.getElementById('add').click()); await p.waitForTimeout(700);
    const it = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('gastos-v1')); return [s.items.length, s.items[s.items.length - 1]]; });
    ok(t + 'guarda el gasto con la categoría tocada', it[0] === n0 + 1 && it[1].monto === 7 && it[1].tipo === 'gasto', JSON.stringify(it[1]));
    const fb = await p.evaluate(() => { const r = document.getElementById('fab').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.mouse.move(fb[0], fb[1]); await p.mouse.down(); await p.waitForTimeout(800); await p.mouse.up(); await p.waitForTimeout(700);
    ok(t + 'mantener presionado el + abre Plantillas', await p.evaluate(() => !document.getElementById('tpl-sheet').hidden && document.getElementById('dial').hidden));
    await ctx.close();
  }
  ok('sin errores de la página', !errs.length, errs.join(' | '));
  await b.close(); })();
