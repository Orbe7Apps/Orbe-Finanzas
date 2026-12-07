// Teclado: la hoja sube una sola vez y justo lo necesario (números o letras), también si el iPhone desplaza la pantalla
const path=require('path');const {chromium,devices}=require('playwright');const APP='file://'+path.resolve(__dirname,'../index.html');let fail=0;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 15'],viewport:{width:393,height:852}});const p=await ctx.newPage();
await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/,r=>r.abort());
await p.addInitScript(x=>{localStorage.setItem('gastos-v1',JSON.stringify(x));localStorage.setItem('orbe-act',String(Date.now()));
 const et=new EventTarget();et.height=innerHeight;et.offsetTop=0;et.width=innerWidth;et.offsetLeft=0;et.scale=1;window.__vv=et;Object.defineProperty(window,'visualViewport',{get:()=>et});
 window.__rec=(f,ms)=>new Promise(res=>{const v=[],t0=performance.now();(function s(n){v.push(f());if(n-t0<ms)requestAnimationFrame(s);else res(v);})(t0);});},require('./datos.js')());
await p.goto(APP);await p.waitForTimeout(4000);
await p.evaluate(()=>document.getElementById('fab').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('[data-dial="mov"]').click());await p.waitForTimeout(900);
const kb=async(f,k)=>{const pr=p.evaluate(()=>__rec(()=>Math.round(document.querySelector('#sheet .sheet').getBoundingClientRect().bottom),1400));
 await p.evaluate(f=>{if(f==='nota')document.getElementById('ms-nota').click();else document.getElementById(f).focus();},f);await p.waitForTimeout(300);
 await p.evaluate(k=>{__vv.height=innerHeight-k;__vv.dispatchEvent(new Event('resize'));},k);const v=await pr;
 let rev=0,dir=0;for(let i=1;i<v.length;i++){const s=Math.sign(v[i]-v[i-1]);if(s&&dir&&s!==dir)rev++;if(s)dir=s;}
 const ok=rev===0&&Math.abs(v[v.length-1]-(852-k))<=2;if(!ok)fail++;console.log((ok?'✓ ':'✗ FALLA ')+f+' con teclado de '+k+' px: sube sin pasarse (cambios de sentido '+rev+', fondo '+v[v.length-1]+')');
 await p.evaluate(()=>{document.activeElement.blur();__vv.height=innerHeight;__vv.dispatchEvent(new Event('resize'));});await p.waitForTimeout(700);};
await kb('nota',336);await kb('monto',260);await kb('nota',336);await kb('monto',260);
// El iPhone, además, desplaza la pantalla poco a poco: la hoja no debe moverse en la pantalla por eso
const pr=p.evaluate(()=>__rec(()=>Math.round(document.querySelector('#sheet .sheet').getBoundingClientRect().bottom-__vv.offsetTop),1500));
await p.evaluate(()=>document.getElementById('monto').focus());await p.waitForTimeout(100);
await p.evaluate(()=>{__vv.height=innerHeight-260;__vv.dispatchEvent(new Event('resize'));});
for(let o=0;o<=120;o+=20){await p.waitForTimeout(40);await p.evaluate(o=>{__vv.offsetTop=o;__vv.dispatchEvent(new Event('scroll'));},o);}
const w=await pr;
const fr=await p.evaluate(()=>{const r=document.getElementById('kb-fill').getBoundingClientRect();return {top:Math.round(r.top),bot:Math.round(r.bottom),kt:Math.round(__vv.offsetTop+__vv.height),fin:innerHeight+__vv.offsetTop};});
const ok3=fr.top<=fr.kt&&fr.bot>=fr.fin;if(!ok3)fail++;console.log((ok3?'✓ ':'✗ FALLA ')+'el relleno tapa desde el teclado hasta abajo aunque el iPhone desplace la pantalla '+JSON.stringify(fr));let rv=0,dr=0;for(let i=1;i<w.length;i++){const s=Math.sign(w[i]-w[i-1]);if(s&&dr&&s!==dr)rv++;if(s)dr=s;}
const ok2=rv===0&&Math.abs(w[w.length-1]-(852-260))<=2;if(!ok2)fail++;console.log((ok2?'✓ ':'✗ FALLA ')+'con el iPhone desplazando la pantalla, la hoja sube una sola vez y queda sobre el teclado (cambios de sentido '+rv+', fondo en pantalla '+w[w.length-1]+')');
await p.evaluate(()=>{document.activeElement.blur();__vv.offsetTop=0;__vv.height=innerHeight;__vv.dispatchEvent(new Event('resize'));});await p.waitForTimeout(500);
console.log(fail?fail+' FALLA':'todo bien','errores',[]);await b.close();})();
