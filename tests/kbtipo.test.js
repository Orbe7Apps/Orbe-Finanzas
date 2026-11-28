// Teclado numérico y de letras tienen alturas distintas: la hoja sube justo lo necesario, sin pasarse y volver
const path=require('path');const {chromium,devices}=require('playwright');const APP='file://'+path.resolve(__dirname,'../index.html');let fail=0;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 15'],viewport:{width:393,height:852}});const p=await ctx.newPage();
await p.route(/dolarapi|pydolar|supabase|er-api|tasa.json|coingecko/,r=>r.abort());
await p.addInitScript(x=>{localStorage.setItem('gastos-v1',JSON.stringify(x));localStorage.setItem('orbe-act',String(Date.now()));
 const et=new EventTarget();et.height=innerHeight;et.offsetTop=0;et.width=innerWidth;et.offsetLeft=0;et.scale=1;window.__vv=et;Object.defineProperty(window,'visualViewport',{get:()=>et});
 window.__rec=(f,ms)=>new Promise(res=>{const v=[],t0=performance.now();(function s(n){v.push(f());if(n-t0<ms)requestAnimationFrame(s);else res(v);})(t0);});},require('./datos.js')());
await p.goto(APP);await p.waitForTimeout(4000);
await p.evaluate(()=>document.getElementById('fab').click());await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('[data-dial="mov"]').click());await p.waitForTimeout(900);
const kb=async(f,k)=>{const pr=p.evaluate(()=>__rec(()=>Math.round(document.querySelector('#sheet .sheet').getBoundingClientRect().bottom),1400));
 await p.evaluate(f=>{if(f==='nota')document.getElementById('ms-nota').click();else document.getElementById(f).focus();},f);await p.waitForTimeout(300);
 await p.evaluate(k=>{__vv.height=innerHeight-k;__vv.dispatchEvent(new Event('resize'));},k);const v=await pr;
 let rev=0,dir=0;for(let i=1;i<v.length;i++){const s=Math.sign(v[i]-v[i-1]);if(s&&dir&&s!==dir)rev++;if(s)dir=s;}
 const ok=rev===0&&Math.abs(v[v.length-1]-(852-k))<=2;if(!ok)fail++;console.log((ok?'✓ ':'✗ FALLA ')+f+' con teclado de '+k+' px: sube sin pasarse (cambios de sentido '+rev+', fondo '+v[v.length-1]+')');
 await p.evaluate(()=>{document.activeElement.blur();__vv.height=innerHeight;__vv.dispatchEvent(new Event('resize'));});await p.waitForTimeout(700);};
await kb('nota',336);await kb('monto',260);await kb('nota',336);await kb('monto',260);
console.log(fail?fail+' FALLA':'todo bien','errores',[]);await b.close();})();
