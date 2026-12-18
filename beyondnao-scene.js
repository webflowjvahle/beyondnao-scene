/*! beyondNAO 3D scene v1.7.31 · Three.js r149 + GSAP ScrollTrigger · native scroll
 *  All visible elements are Webflow elements. This script adds a fixed WebGL scene
 *  behind them and only shows, hides and animates what is already on the page.
 *  Without WebGL, or if anything fails, the plain Webflow page remains.
 *  Hooks: .main with the sections .hero, #stations ([data-station] cards), #about;
 *  .scene-loader [data-bn=loader|pct]; .footer-bar (fixed over the scene in 3D) with
 *  [data-bn=hint|progress|progress-bar|links]; overlays #contact, #imprint, #privacy
 *  (.contact-overlay, each with [data-bn=close]), opened by links to #contact|#imprint|#privacy.
 *  The link slider (.scene-links) runs from its own script in the page settings.
 *  Shown or opened elements get the combo class is-active. The overlay also works
 *  without WebGL.
 *  Sound: custom attribute data-music="https://…" on the button [data-bn=sound].
 *  ?no3d in the URL forces the fallback (for testing).
 */
(function(){
'use strict';
if(window.__bnScene)return;window.__bnScene=1;
const D=document,HTML=D.documentElement,ME=D.currentScript;
const CDN={
  three:'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js',
  gsap:'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js',
  st:'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js'};
const MUSIC=ME&&ME.dataset.music||'';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const sm=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const hb=u=>{u=cl(u);return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2};
const qs=s=>D.querySelector(s);
const bn=(k,r)=>(r||D).querySelector('[data-bn="'+k+'"]');

/* ---------- geometry constants of the logo icon (shared by the mini icons and the scene) ---------- */
const BARS=[[1.987,31.578,95.006,90.723,95.006],[14.387,14.773,105.513,75.469,105.515],[26.788,6.416,113.871,50.838,113.727],[39.189,4.111,116.175,26.211,116.175],[51.589,1.582,118.703,1.986,118.703],[63.99,4.111,116.175,26.211,118.501],[76.389,6.416,113.871,50.838,113.87],[88.79,14.773,105.513,75.469,105.463],[101.19,31.578,95.006,90.723,95.006]];
const H=3.4,S=H/117.1,CX=51.589,CY=60.14;
const X=v=>(v-CX)*S,Y=v=>(CY-v)*S;
const YB=Y(118.703),FY=YB-0.04;
const PB=YB+.02,PT=1.35,PRad=3.0;
/* pyramid corners as plain arrays [x,y,z] */
const pL=[-PRad*Math.cos(Math.PI/6),PB,PRad/2],pR=[PRad*Math.cos(Math.PI/6),PB,PRad/2],pK=[0,PB,-PRad],pA=[0,PT,0];
const va=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vs=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vk=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const vd=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],vx=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const vn=a=>vk(a,1/(Math.hypot(a[0],a[1],a[2])||1)),vm=(a,b)=>vk(va(a,b),.5);

/* ---------- mini icon: small line drawing of the pyramid, the station's corner filled green (no WebGL needed) ---------- */
function mini(k){
  const az=.95,el=.42,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);
  const pr=v=>{const x=v[0]*ca-v[2]*sa,z=v[0]*sa+v[2]*ca,y=(v[1]-PB)*1.7;return {x,y:y*ce-z*se,d:y*se+z*ce}};
  const C=[0,(PB*3+PT)/4,0],corners=[pL,pK,pR],sun=vn([-.5,.8,.4]);
  const faces=[];
  corners.forEach((v,ki)=>{const o=corners.filter(q=>q!==v),m1=vm(v,o[0]),m2=vm(v,o[1]);[[pA,v,m1],[pA,m2,v]].forEach(f=>faces.push({f,ki}))});
  const hull=[pL,pR,pK,pA].map(q=>va(vk(vs(q,C),1.22),C));
  const all=[...faces.flatMap(F=>F.f),...hull].map(pr);
  const xs=all.map(q=>q.x),ys=all.map(q=>-q.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const s=Math.min(50/(x1-x0),44/(y1-y0)),P=q=>{const a=pr(q);return [((a.x-x0)*s+3).toFixed(1),((-a.y-y0)*s+3).toFixed(1)]};
  let out='';
  [[0,1],[0,2],[1,2],[0,3],[1,3],[2,3]].forEach(([a,b])=>{const A=P(hull[a]),B=P(hull[b]);out+='<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke-width=".6" opacity=".5"/>'});
  faces.map(F=>{let n=vn(vx(vs(F.f[1],F.f[0]),vs(F.f[2],F.f[0])));if(vd(n,vs(F.f[0],C))<0)n=vk(n,-1);
      const vis=pr(va(n,F.f[0])).d-pr(F.f[0]).d>0;return {...F,n,vis,d:F.f.reduce((a,q)=>a+pr(q).d,0)}})
    .filter(F=>F.vis).sort((a,b)=>a.d-b.d).forEach(F=>{const l=Math.max(0,vd(F.n,sun));
      const fill=F.ki===k?'rgb('+Math.round(l*38)+','+Math.round(40+l*48)+','+Math.round(27+l*40)+')':'rgb('+Math.round(215+l*35)+','+Math.round(215+l*35)+','+Math.round(215+l*35)+')';
      out+='<polygon points="'+F.f.map(P).map(a=>a.join(',')).join(' ')+'" fill="'+fill+'" stroke-width=".7"/>'});
  hull.forEach(q=>{const a=P(q);out+='<circle cx="'+a[0]+'" cy="'+a[1]+'" r="1.3" fill="#0F0E0D" stroke="none"/>'});
  return '<svg class="bn-mini" aria-hidden="true" focusable="false" width="48" height="42" viewBox="0 0 56 50" fill="none" stroke="#0F0E0D" stroke-linejoin="round">'+out+'</svg>';
}

/* ---------- styles (everything that changes layout is scoped to html.bn-3d) ---------- */
const CSS=`
.text-wrap.cc-station-num{display:flex;align-items:center;gap:0.875rem}
.bn-mini{display:block;flex:none}
.bn-canvas{position:fixed;inset:0;width:100%;height:100%;display:block;z-index:0;pointer-events:none;opacity:0}
html.bn-3d .bn-canvas.on{opacity:1}
html.bn-3d .main{position:relative;z-index:1;height:890vh}
html.bn-3d .hero{position:fixed;left:0;right:0;bottom:calc(clamp(6rem,15vh,9.375rem) - 6rem);z-index:2;pointer-events:none}
 html.bn-3d .cc-hero-flow,html.bn-3d .cc-about-flow{position:relative}
 html.bn-3d .cc-hero-flow::before,html.bn-3d .cc-about-flow::before,html.bn-3d .scene-links::before{content:"";position:absolute;top:-60px;right:-90px;bottom:-60px;left:-90px;z-index:-1;pointer-events:none;background:radial-gradient(closest-side,rgba(245,245,245,.96) 55%,rgba(245,245,245,.75) 75%,rgba(245,245,245,0) 100%)}
html.bn-3d #stations,html.bn-3d #about{height:0;min-height:0;padding:0;margin:0;overflow:visible}
html.bn-3d [data-station]{position:fixed;left:50%;bottom:clamp(4.5rem,10vh,6rem);z-index:2;margin:0;width:min(68.75rem,calc(100vw - 2 * clamp(1.25rem,4vw,3.5rem)));opacity:0;transform:translate(-50%,0.875rem);pointer-events:none;will-change:opacity,transform}
html.bn-3d #about>*{position:fixed;left:0;right:0;bottom:9.375rem;padding-top:0!important;padding-bottom:0!important;z-index:2;opacity:0;pointer-events:none;will-change:opacity,transform}
html.bn-3d .cc-hero-title,html.bn-3d .cc-about-flow{position:relative;isolation:isolate}
html.bn-3d .cc-hero-title::before,html.bn-3d .cc-about-flow::before{content:'';position:absolute;inset:-3.75rem -5.625rem;z-index:-1;pointer-events:none;background:radial-gradient(closest-side,rgba(245,245,245,.96) 55%,rgba(245,245,245,.75) 75%,rgba(245,245,245,0) 100%)}
html.bn-3d .footer-bar{position:fixed;left:0;right:0;bottom:0;pointer-events:none}
html.bn-3d .footer-bar a,html.bn-3d .footer-bar button,html.bn-3d .footer-bar .scene-links{pointer-events:auto}
.contact-overlay{-webkit-backdrop-filter:blur(0.25rem);overscroll-behavior:contain}
/* long overlays (imprint, privacy): the box scrolls, not the overlay, so Close stays put in every browser (backdrop-filter makes the overlay the
   containing block of its fixed children); the text fades out softly at the top before it reaches Close */
.contact-overlay.cc-legal{overflow:hidden;padding-top:4rem;padding-bottom:0}
.contact-overlay.cc-legal .contact-box{max-height:100%;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding-top:2rem;padding-bottom:4rem;-webkit-mask-image:linear-gradient(transparent 0,#000 2rem);mask-image:linear-gradient(transparent 0,#000 2rem);scrollbar-width:none}
.contact-overlay.cc-legal .contact-box::-webkit-scrollbar{display:none}
.contact-overlay h2{color:#fff}
.contact-overlay .cc-contact-flow>*{opacity:0;transform:translateY(0.5rem);transition:opacity .5s ease,transform .5s ease}
.contact-overlay.is-active .cc-contact-flow>*{opacity:1;transform:none}
.contact-overlay a:focus-visible,.contact-close:focus-visible{outline:0.09375rem solid #fff;outline-offset:0.25rem;border-radius:0.25rem}
html.bn-3d .hero .text-eyebrow{position:relative;z-index:1}
.scene-links a:focus-visible,.scene-links button:focus-visible,.scene-legal a:focus-visible{outline:0.09375rem solid #0F0E0D;outline-offset:0.25rem;border-radius:0.25rem}
.scene-loader-icon{animation:bn-pulse 1.6s ease-in-out infinite}
@keyframes bn-pulse{0%,100%{transform:scale(.92);opacity:.45}50%{transform:scale(1);opacity:1}}
@keyframes bn-ca{0%{text-shadow:-0.1875rem 0 rgba(255,40,40,.45),0.1875rem 0 rgba(40,90,255,.45)}100%{text-shadow:0 0 rgba(255,40,40,0),0 0 rgba(40,90,255,0)}}
.bn-ca{animation:bn-ca .8s ease-out}

@media (max-width:767px){
  html.bn-3d [data-station]{bottom:3.75rem}
  html.bn-3d #about>*{bottom:7rem}
}
/* phone landscape (low height): two columns, text and cards left, scene right; long body text scrolls inside the card */
@media (orientation:landscape) and (max-height:500px){html.bn-3d .nav{padding-top:.75rem;padding-bottom:.75rem}html.bn-3d .cc-hero-flow{max-width:none}html.bn-3d .hero h1{font-size:2rem;white-space:nowrap}html.bn-3d .hero h1 br{display:none}html.bn-3d .cc-hero-flow::before,html.bn-3d .cc-hero-title::before{inset:-.75rem -3rem -1.5rem}html.bn-3d [data-station]{left:clamp(1.25rem,4vw,3.5rem);bottom:4rem;width:min(44vw,28rem);max-height:37vh;box-sizing:border-box;display:flex;flex-direction:column;gap:.5rem;padding:.875rem 1.25rem;transform:translate(0,.875rem)}html.bn-3d [data-station] .cc-station-head{padding-right:0;flex:none}html.bn-3d [data-station] .cc-station-body{flex:0 1 auto;min-height:0;display:block}html.bn-3d [data-station] .cc-station-body>*+*{margin-top:.5rem}html.bn-3d #about>*{left:clamp(1.25rem,4vw,3.5rem);right:auto;bottom:4rem;width:min(44vw,28rem);max-width:none;margin:0;padding-left:0!important;padding-right:0!important}html.bn-3d .cc-about-flow{align-items:flex-start;text-align:left;max-height:37vh}html.bn-3d .cc-about-flow>*{flex:none}html.bn-3d .cc-about-flow::before{display:none}html.bn-3d [data-station] .cc-station-body,html.bn-3d .cc-about-flow{flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:1rem;-webkit-mask-image:linear-gradient(#000 calc(100% - 1.5rem),transparent);mask-image:linear-gradient(#000 calc(100% - 1.5rem),transparent)}}
@media (prefers-reduced-motion:reduce){.bn-canvas{transition:none}.bn-ca{animation:none}.scene-loader-icon{animation:none}}
`;

/* ---------- boot ---------- */
const NO3D=/[?&]no3d\b/.test(location.search);
/* reload always starts at the top (Jens 2026-12-14); a #hash link still jumps to its target */
const toTop=()=>{if(!location.hash)window.scrollTo(0,0)};
try{if('scrollRestoration' in history)history.scrollRestoration='manual'}catch(e){}
toTop();addEventListener('pagehide',()=>window.scrollTo(0,0));addEventListener('load',toTop,{once:true});
function loadScript(src){return new Promise((res,rej)=>{const s=D.createElement('script');s.src=src;s.async=true;s.crossOrigin='anonymous';s.onload=res;s.onerror=()=>rej(new Error('load '+src));D.head.appendChild(s)})}
/* hardware WebGL only: software renderers (SwiftShader, llvmpipe, no GPU) get the plain page,
   the scene would block the main thread for seconds there */
const FC={failIfMajorPerformanceCaveat:!/[?&]force3d\b/.test(location.search)};
function webglOK(){try{const c=D.createElement('canvas');const g=c.getContext('webgl2',FC)||c.getContext('webgl',FC);if(!g)return false;
  const di=g.getExtension('WEBGL_debug_renderer_info'),r=di?String(g.getParameter(di.UNMASKED_RENDERER_WEBGL)):'';
  const x=g.getExtension('WEBGL_lose_context');if(x)x.loseContext();return /[?&]force3d\b/.test(location.search)||!/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r)}catch(e){return false}}
function ready(fn){D.readyState==='loading'?D.addEventListener('DOMContentLoaded',fn,{once:true}):fn()}

/* hide the loader for good: works even when the page head forces .scene-loader{display:flex} */
function hideLoader(el){el=el||bn('loader');if(!el)return;el.classList.remove('is-active');el.classList.add('is-done');el.style.setProperty('display','none','important')}
/* loader: the Webflow element [data-bn=loader] ("Loading n%"), shown from the moment the script runs */
function makeLoader(){
  const el=bn('loader');if(el){D.body.appendChild(el);el.classList.add('is-active')}
  const pct=el&&bn('pct',el),t0=performance.now();let loaded=false,raf=0,done=null;
  const P={el,
    finish(){loaded=true;return new Promise(r=>done=r)},
    kill(){cancelAnimationFrame(raf);hideLoader(el)}};
  (function tick(){const e=performance.now()-t0,target=loaded?100:Math.min(90,e/25),shown=Math.min(target,e/16);
    if(pct)pct.textContent=Math.floor(shown)+'%';
    if(shown>=100&&e>1600){done&&done();return}
    raf=requestAnimationFrame(tick)})();
  return P}

/* ---------- UI that works with and without WebGL: contact overlay ---------- */
const UI={links:null,scramble:null};
function initUI(){
/* the link slider in the footer has its own script in the Webflow page settings */
const links=bn('links');
/* overlays: #contact (Get in touch), #imprint and #privacy, all .contact-overlay, opened with the combo is-active */
const OV=['contact','imprint','privacy'].map(id=>qs('#'+id)).filter(Boolean);UI.links=links;if(!OV.length)return;
OV.forEach(C=>{D.body.append(C);C.inert=true;   // direct children of body, so inert on the rest of the page leaves them usable
  [...C.querySelectorAll('.cc-contact-flow>*')].forEach((el,i)=>el.style.transitionDelay=(.12+i*.06)+'s')});
let cur=null,gtFrom=null;
/* while an overlay is open the page must not scroll: wheel, touch and scroll keys are blocked
   (except inside the overlay when its own content scrolls), and any scroll that still happens is undone */
let lockY=0;
const inOv=t=>{if(!cur||!cur.contains(t))return false;for(let e=t;e&&e!==cur.parentNode;e=e.parentElement){if(e.scrollHeight>e.clientHeight+1&&/auto|scroll/.test(getComputedStyle(e).overflowY))return true}return false};
const stopWheel=e=>{if(!inOv(e.target))e.preventDefault()};
const KEYS={' ':1,PageUp:1,PageDown:1,Home:1,End:1,ArrowUp:1,ArrowDown:1};
const stopKey=e=>{if(KEYS[e.key]&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName||'')&&!inOv(e.target))e.preventDefault()};
const holdY=()=>{if(window.scrollY!==lockY)window.scrollTo(0,lockY)};
function lock(o){const f=o?addEventListener:removeEventListener;
  f('wheel',stopWheel,{passive:false});f('touchmove',stopWheel,{passive:false});f('keydown',stopKey);f('scroll',holdY,{passive:true});
  if(o)lockY=window.scrollY;else holdY();UI.frozen=o}
function ovSet(C){if(C===cur)return;
  const was=cur;
  if(was){was.inert=true;was.classList.remove('is-active')}
  if(!!C!==!!was){lock(!!C);[...D.body.children].forEach(el=>{if(!OV.includes(el)&&el.tagName!=='SCRIPT'&&el.tagName!=='STYLE')el.inert=!!C})}
  cur=C;D.body.classList.toggle('bn-gtopen',!!C);
  if(C){if(!was)gtFrom=D.activeElement;C.inert=false;C.scrollTop=0;{const bx=C.querySelector('.contact-box');if(bx)bx.scrollTop=0}C.classList.add('is-active');
    setTimeout(()=>(bn('close',C)||C).focus({preventScroll:true}),60);if(UI.scramble)UI.scramble(C.querySelector('h2'))}
  else if(gtFrom&&gtFrom.focus)gtFrom.focus({preventScroll:true})}
OV.forEach(C=>{const cb=bn('close',C);if(cb)cb.addEventListener('click',e=>{e.preventDefault();ovSet(null)});
  C.addEventListener('click',e=>{if(e.target===C)ovSet(null)})});
addEventListener('keydown',e=>{if(e.key==='Escape'&&cur)ovSet(null)});
/* links: "#contact" and the "Get in touch" mailto links open the contact overlay instead of the mail app,
   "#imprint" and "#privacy" open the legal overlays (also from inside another overlay) */
D.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a');if(!a)return;
  const h=a.getAttribute('href')||'';let T=null;
  if(/^#(contact|imprint|privacy)$/.test(h))T=qs(h);
  else if(/^mailto:/i.test(h)&&/get in touch/i.test(a.textContent)&&!(cur&&cur.contains(a)))T=qs('#contact');
  if(T&&OV.includes(T)){e.preventDefault();ovSet(T)}},true);
/* direct link to /#imprint or /#privacy opens the overlay */
const hs=location.hash;if(/^#(imprint|privacy)$/.test(hs)&&qs(hs))setTimeout(()=>ovSet(qs(hs)),0);
}

function boot(){
  if(window.__bnBooted)return;window.__bnBooted=1;
  const st=D.createElement('style');st.id='bn-scene-css';st.textContent=CSS;D.head.appendChild(st);
  try{initUI()}catch(e){console.warn('[beyondNAO] UI:',e)}
  const cards=['clients','advisors','partners'].map(k=>qs('[data-station="'+k+'"]'));
  cards.forEach((c,i)=>{const n=c&&c.querySelector('.cc-station-num');if(n&&!n.querySelector('svg'))n.insertAdjacentHTML('afterbegin',mini(i))});
  const els={scene:qs('.main'),hero:qs('.hero'),stations:qs('#stations'),about:qs('#about')};
  if(NO3D||!webglOK()||cards.some(c=>!c)||Object.values(els).some(e=>!e)){HTML.classList.remove('bn-3d');hideLoader();return}   // fallback: plain Webflow page
  const L=makeLoader();
  const bail=e=>{HTML.classList.remove('bn-3d');L.kill();
    D.querySelectorAll('[data-bn=hint],[data-bn=progress],[data-bn=sound]').forEach(el=>el.classList.remove('is-active'));
    const lk=bn('links');if(lk){lk.style.opacity='';lk.inert=false}
    [els.hero,els.hero.firstElementChild,bn('hint')].forEach(x=>{if(x){x.style.opacity='';x.style.visibility=''}});const c=qs('.bn-canvas');if(c)c.remove();
    console.warn('[beyondNAO] 3D scene off:',e)};
  const guard=setTimeout(()=>bail('timeout'),12000);   // never keep the page behind the loader
  (async()=>{try{
    if(!window.THREE)await loadScript(CDN.three);
    if(!window.gsap)await loadScript(CDN.gsap);
    if(!window.ScrollTrigger)await loadScript(CDN.st);
    gsap.registerPlugin(ScrollTrigger);
    const api=await start(els,cards);
    clearTimeout(guard);
    await L.finish();
    /* loader fades out (0.8s) while the logo intro starts, as in the prototype */
    if(L.el)gsap.to(L.el,{autoAlpha:0,duration:.8,ease:'power1.out',onComplete:()=>L.kill()});else L.kill();
    api.playIntro();
  }catch(e){clearTimeout(guard);bail(e)}})();
}
if(D.body&&qs('.footer-bar, #contact'))boot();else ready(boot);

/* ================================================================================== */
async function start(E,CARDS){
const yieldTask=()=>new Promise(r=>setTimeout(r,0));   // split the scene build into short tasks (no long main-thread block)
const THREE=window.THREE;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const VA=a=>V(a[0],a[1],a[2]);
const mob=innerWidth<820;
const rmq=matchMedia('(prefers-reduced-motion: reduce)');let reduce=rmq.matches;
/* phone landscape: two columns, text left, scene right (same query as the CSS) */
const lsq=matchMedia('(orientation:landscape) and (max-height:500px)');

/* ---------- DOM: canvas; the HUD and end-screen elements already exist in Webflow ---------- */
const cv=D.createElement('canvas');cv.className='bn-canvas';cv.setAttribute('aria-hidden','true');D.body.prepend(cv);
const hint=bn('hint'),prog=bn('progress'),pfill=bn('progress-bar'),links=UI.links;
[hint,prog].forEach(el=>el&&el.classList.add('is-active'));
const aboutBox=E.about.firstElementChild;
const heroBox=E.hero.firstElementChild;
const titles=CARDS.map(c=>c.querySelector('h2,h3'));
const aboutTitle=E.about.querySelector('h2');

/* ---------- renderer / scene ---------- */
const BG=0xF5F5F5;
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'});
const DPR_MAX=Math.min(devicePixelRatio,(screen.width*screen.height*devicePixelRatio*devicePixelRatio>5e6)?1.75:2);let dpr=DPR_MAX;
renderer.setPixelRatio(dpr);
renderer.setClearColor(BG,1);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.autoClear=false;
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(BG,30,90);
const cam=new THREE.PerspectiveCamera(3,1,0.1,400);
scene.add(new THREE.HemisphereLight(0xffffff,0x2a2a2a,0.35));
const sun=new THREE.DirectionalLight(0xffffff,1.15);
sun.position.set(-8,11,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:4,far:30});sun.shadow.radius=14;sun.shadow.bias=-0.0008;sun.shadow.normalBias=0.03;
scene.add(sun);
const rim=new THREE.DirectionalLight(0xffffff,0.12);rim.position.set(6,3,-6);scene.add(rim);

/* ---------- logo: icon bars + wordmark ---------- */
const root=new THREE.Group();scene.add(root);
const pyr=new THREE.Group();root.add(pyr);
const logo=new THREE.Group();root.add(logo);
const icon=new THREE.Group();logo.add(icon);
const LETTERS=["M166.392 49.0129C170.465 49.0129 173.985 49.6925 176.963 51.0468C179.936 52.4061 182.405 54.2151 184.365 56.4739C186.326 58.7328 187.793 61.3143 188.776 64.2185C189.753 67.1179 190.242 70.0759 190.242 73.0877C190.242 76.1777 189.753 79.209 188.776 82.1866C187.793 85.1593 186.306 87.8337 184.312 90.2099C182.312 92.5861 179.843 94.488 176.904 95.9205C173.961 97.3531 170.573 98.0669 166.73 98.0669C163.865 98.0669 161.268 97.4802 158.931 96.3166C156.594 95.148 154.751 93.735 153.392 92.0776V97.2749H142.318V96.1455C142.841 96.1455 143.335 95.9205 143.789 95.4658C144.239 95.016 144.635 94.488 144.973 93.8866C145.31 93.2852 145.554 92.6252 145.706 91.9113C145.858 91.1975 145.936 90.5375 145.936 89.9312V32.2867C145.936 31.0057 145.745 29.7981 145.369 28.6687C144.992 27.5392 143.897 26.9379 142.093 26.8596V25.7302L153.397 22.2246V54.5524C155.128 52.8216 157.181 51.4624 159.557 50.4797C161.929 49.5018 164.207 49.0129 166.392 49.0129ZM167.522 94.2289C170.235 94.0773 172.568 93.4172 174.533 92.2536C176.489 91.0851 178.127 89.5938 179.452 87.7848C180.772 85.9807 181.75 83.9272 182.39 81.6243C183.031 79.3264 183.348 76.9746 183.348 74.5642C183.348 71.8507 182.972 69.2105 182.224 66.6534C181.471 64.0914 180.356 61.7935 178.885 59.7595C177.413 57.7207 175.589 56.0828 173.404 54.8409C171.218 53.5942 168.73 52.9732 165.948 52.9732C164.363 52.9732 162.818 53.3301 161.312 54.0489C159.807 54.7676 158.467 55.7063 157.303 56.8749C156.135 58.0434 155.191 59.4368 154.477 61.0552C153.763 62.6735 153.402 64.3897 153.402 66.1987V80.2113C153.402 82.3968 153.812 84.3574 154.644 86.0882C155.475 87.8239 156.57 89.2907 157.924 90.4984C159.279 91.7011 160.809 92.6301 162.505 93.2657C164.202 93.9013 165.874 94.224 167.532 94.224L167.522 94.2289Z", "M200.861 74.4472C201.165 77.0874 201.8 79.5907 202.788 81.962C203.766 84.3333 205.066 86.4259 206.685 88.2349C208.308 90.0439 210.283 91.496 212.62 92.5912C214.957 93.6864 217.666 94.2291 220.761 94.2291C222.418 94.2291 224.169 93.9847 226.017 93.4958C227.86 93.0019 229.576 92.3077 231.16 91.4031C232.739 90.4986 234.152 89.3888 235.394 88.0687C236.641 86.7486 237.487 85.2622 237.942 83.6048H238.959V92.0779C238.504 92.0779 238 92.2294 237.433 92.5326C236.866 92.8357 236.206 93.2122 235.453 93.6571C233.942 94.5665 231.908 95.5248 229.351 96.5418C226.789 97.5587 223.396 98.0672 219.177 98.0672C215.788 98.0672 212.561 97.5734 209.511 96.5955C206.46 95.6177 203.766 94.1069 201.433 92.073C199.092 90.039 197.234 87.4379 195.835 84.2746C194.442 81.1112 193.743 77.3416 193.743 72.9706C193.743 70.1886 194.212 67.3626 195.156 64.4975C196.094 61.6324 197.527 59.0557 199.448 56.7529C201.375 54.4549 203.839 52.5872 206.856 51.1547C209.867 49.727 213.486 49.0083 217.71 49.0083C221.479 49.0083 224.77 49.6488 227.596 50.9298C230.422 52.2157 232.759 53.9807 234.607 56.2444C236.45 58.5033 237.824 61.1826 238.734 64.2677C239.638 67.3626 240.088 70.7509 240.088 74.4423H200.866L200.861 74.4472ZM217.25 52.7486C214.61 52.7486 212.332 53.2717 210.415 54.3278C208.489 55.3839 206.851 56.7382 205.496 58.3957C204.142 60.058 203.086 61.9404 202.333 64.0477C201.58 66.155 201.091 68.2671 200.861 70.3793H233.077C232.999 68.1938 232.603 66.0425 231.894 63.9352C231.175 61.828 230.173 59.9456 228.897 58.2881C227.62 56.6307 225.997 55.291 224.037 54.274C222.081 53.2571 219.812 52.7486 217.25 52.7486Z", "M261.901 113.444C260.845 116.608 259.51 118.759 257.892 119.888C256.269 121.013 254.592 121.585 252.861 121.585C251.732 121.585 250.729 121.433 249.869 121.13C248.998 120.827 248.246 120.47 247.605 120.055C246.965 119.639 246.461 119.243 246.08 118.871C245.703 118.49 245.473 118.192 245.4 117.962L249.13 108.809C249.507 110.164 249.883 111.181 250.26 111.86C250.631 112.608 251.164 113.288 251.839 113.894C252.519 114.496 253.35 114.799 254.328 114.799C256.137 114.799 257.564 113.479 258.621 110.843L264.16 96.9382L245.962 55.795C245.586 54.8905 244.965 53.8589 244.095 52.6855C243.229 51.5218 242.041 50.9351 240.535 50.9351V49.8057H255.457V50.9351C255.154 50.9351 254.778 51.1991 254.328 51.7223C253.873 52.2552 253.648 52.9348 253.648 53.7611C253.648 54.4407 253.795 55.0421 254.103 55.5701L268.003 87.5557L281.346 54.8905C281.571 54.3625 281.683 53.8735 281.683 53.4188C281.683 52.6659 281.434 52.0645 280.95 51.6098C280.456 51.1551 279.952 50.9302 279.424 50.9302V49.8008H290.391V50.9302C289.183 50.9302 288.147 51.4387 287.281 52.4557C286.411 53.4775 285.717 54.6216 285.189 55.9075L261.901 113.444Z", "M315.487 98.0721C311.717 98.0721 308.324 97.4512 305.312 96.2044C302.3 94.9625 299.714 93.2659 297.567 91.1196C295.426 88.9732 293.764 86.4259 292.595 83.4874C291.427 80.5441 290.845 77.3465 290.845 73.88C290.845 70.1886 291.485 66.815 292.766 63.7641C294.052 60.7132 295.822 58.0974 298.081 55.9119C300.34 53.7264 303.014 52.0299 306.109 50.8271C309.199 49.6195 312.548 49.0132 316.171 49.0132C319.794 49.0132 323.104 49.5999 326.116 50.7684C329.128 51.9321 331.724 53.5749 333.914 55.6821C336.1 57.7943 337.796 60.2976 339.004 63.2018C340.207 66.1012 340.808 69.2841 340.808 72.7506C340.808 75.9922 340.265 79.136 339.17 82.1918C338.075 85.2427 336.457 87.9366 334.31 90.2688C332.164 92.6108 329.524 94.4883 326.399 95.9208C323.275 97.3534 319.633 98.0672 315.496 98.0672L315.487 98.0721ZM314.753 52.7486C312.045 52.9002 309.659 53.5602 307.595 54.7238C305.527 55.8924 303.806 57.3983 302.408 59.2464C301.019 61.0946 299.968 63.1872 299.254 65.5194C298.54 67.8564 298.184 70.2277 298.184 72.6381C298.184 75.425 298.614 78.119 299.479 80.7201C300.345 83.3163 301.582 85.6387 303.2 87.6726C304.813 89.7066 306.75 91.3249 309.003 92.5326C311.257 93.7353 313.775 94.3367 316.552 94.3367C319.33 94.3367 321.789 93.7353 323.935 92.5326C326.077 91.3249 327.861 89.7652 329.289 87.8389C330.717 85.9174 331.787 83.7514 332.496 81.341C333.21 78.9306 333.567 76.5202 333.567 74.1098C333.567 71.6212 333.196 69.1179 332.443 66.595C331.695 64.0672 330.526 61.7742 328.952 59.7011C327.372 57.6281 325.402 55.9511 323.036 54.6701C320.669 53.3891 317.902 52.7486 314.753 52.7486Z", "M390.644 89.9325C390.644 90.5388 390.717 91.1989 390.869 91.9127C391.02 92.6265 391.265 93.2866 391.602 93.888C391.939 94.4893 392.316 95.0174 392.731 95.4672C393.142 95.9219 393.651 96.1468 394.257 96.1468V97.2762H379.682V96.1468C380.205 96.1468 380.699 95.9219 381.149 95.4672C381.603 95.0174 381.999 94.4893 382.337 93.888C382.674 93.2866 382.919 92.6265 383.07 91.9127C383.217 91.1989 383.295 90.5388 383.295 89.9325V68.9087C383.295 66.1951 382.919 63.8238 382.166 61.7899C381.413 59.756 380.396 58.0545 379.115 56.7002C377.834 55.3459 376.382 54.3485 374.763 53.708C373.14 53.0675 371.502 52.7497 369.845 52.7497C368.187 52.7497 366.544 53.087 364.926 53.7666C363.308 54.4462 361.875 55.3312 360.633 56.4215C359.387 57.5167 358.37 58.7928 357.578 60.2645C356.79 61.7361 356.394 63.2567 356.394 64.8457V89.9374C356.394 90.5437 356.468 91.2038 356.619 91.9176C356.771 92.6314 357.015 93.2915 357.353 93.8929C357.69 94.4942 358.066 95.0223 358.482 95.4721C358.893 95.9268 359.401 96.1517 360.007 96.1517V97.2811H345.315V96.1517C345.838 96.1517 346.332 95.9268 346.787 95.4721C347.237 95.0223 347.633 94.4942 347.97 93.8929C348.307 93.2915 348.552 92.6314 348.703 91.9176C348.855 91.2038 348.933 90.5437 348.933 89.9374V58.739C348.933 57.458 348.743 56.2357 348.366 55.0672C347.99 53.9035 346.894 53.2777 345.09 53.1995V52.1874L356.394 48.5693V54.7836C356.917 54.1822 357.597 53.5222 358.428 52.8083C359.259 52.0945 360.257 51.4149 361.42 50.7744C362.589 50.1339 363.948 49.6059 365.493 49.1903C367.033 48.7796 368.862 48.5693 370.974 48.5693C374.514 48.5693 377.531 49.1756 380.019 50.3784C382.503 51.5909 384.542 53.1457 386.121 55.0672C387.7 56.9887 388.854 59.1008 389.568 61.3988C390.282 63.6967 390.644 65.9409 390.644 68.1215V89.9374V89.9325Z", "M435.63 97.2801V92.3028C434.349 93.7353 432.637 95.0554 430.486 96.2631C428.335 97.4707 425.646 98.0721 422.409 98.0721C418.415 98.0721 414.929 97.3729 411.951 95.9795C408.973 94.5861 406.504 92.7575 404.544 90.4986C402.588 88.2349 401.136 85.6583 400.192 82.754C399.249 79.8547 398.779 76.8576 398.779 73.7676C398.779 70.7558 399.268 67.7587 400.251 64.7811C401.229 61.8084 402.696 59.1487 404.656 56.8116C406.612 54.4745 409.061 52.5921 412.005 51.1596C414.943 49.7319 418.331 49.0132 422.174 49.0132C424.736 49.0132 427.264 49.4875 429.748 50.4262C432.237 51.3698 434.192 52.5921 435.625 54.098V32.0621C435.625 30.7811 435.439 29.5784 435.063 28.4441C434.686 27.3146 433.591 26.7133 431.782 26.635V25.5056L443.086 22V89.9315C443.086 90.5378 443.159 91.1978 443.311 91.9116C443.462 92.6255 443.687 93.2855 443.99 93.8869C444.294 94.4883 444.67 95.0163 445.12 95.4661C445.574 95.9208 446.098 96.1457 446.699 96.1457V97.2752H435.62L435.63 97.2801ZM423.196 94.3367C424.78 94.3367 426.325 94.0238 427.831 93.3784C429.337 92.7379 430.657 91.8725 431.787 90.7822C432.916 89.687 433.84 88.4109 434.554 86.9392C435.268 85.4676 435.63 83.8688 435.63 82.138V66.6537C435.63 64.5415 435.18 62.6396 434.275 60.943C433.371 59.2464 432.241 57.7943 430.887 56.5916C429.533 55.3839 428.042 54.4598 426.423 53.8242C424.8 53.1837 423.24 52.8659 421.734 52.8659C419.246 52.8659 417.021 53.4478 415.065 54.6114C413.105 55.7799 411.447 57.2907 410.088 59.134C408.734 60.9821 407.717 63.0552 407.037 65.3482C406.358 67.6511 406.02 69.9295 406.02 72.1883C406.02 74.8236 406.397 77.4394 407.15 80.0405C407.898 82.6367 409.013 84.9787 410.484 87.0517C411.956 89.1248 413.745 90.836 415.858 92.1952C417.965 93.5495 420.409 94.2683 423.196 94.3367Z", "M482.401 95.273H482.957V96.3793H470.669V95.273H471.225C471.743 95.273 472.235 95.0538 472.716 94.6102C473.197 94.1666 473.582 93.6481 473.881 93.0602C474.175 92.4723 474.416 91.8255 474.603 91.1253C474.784 90.4252 474.881 89.7784 474.881 89.1905V30.1885C474.881 29.67 474.822 29.0821 474.715 28.414C474.603 27.7512 474.4 27.1259 474.106 26.5326C473.812 25.9447 473.405 25.4423 472.887 25.0414C472.368 24.6405 471.743 24.4321 471.006 24.4321H470.45V23.3257H481.626L521.809 86.641V30.1885C521.809 29.67 521.712 29.0821 521.531 28.414C521.349 27.7512 521.087 27.1259 520.756 26.5326C520.424 25.9447 520.034 25.4423 519.59 25.0414C519.147 24.6405 518.628 24.4321 518.04 24.4321H517.485V23.3257H529.879V24.4321H529.323C528.735 24.4321 528.217 24.6405 527.773 25.0414C527.33 25.4423 526.945 25.9447 526.614 26.5326C526.282 27.1259 526.042 27.7512 525.892 28.414C525.742 29.0821 525.668 29.67 525.668 30.1885V96.3793H518.81L478.74 32.8449V89.1852C478.74 89.7731 478.814 90.4198 478.959 91.12C479.108 91.8202 479.349 92.4669 479.68 93.0548C480.012 93.6428 480.402 94.1612 480.845 94.6049C481.289 95.0485 481.808 95.2676 482.395 95.2676L482.401 95.273Z", "M578.148 95.2728H578.704C580.473 95.2728 581.36 94.4657 581.36 92.8355C581.36 92.2476 581.248 91.6169 581.029 90.9541L571.071 64.0588H551.701L542.07 90.5105C541.845 91.0985 541.739 91.6543 541.739 92.1728C541.739 93.1349 542 93.8885 542.519 94.4444C543.032 95.0002 543.583 95.2728 544.181 95.2728H544.737V96.3792H532.449V95.2728H533.005C533.962 95.2728 534.902 94.7063 535.827 93.5571C536.746 92.4133 537.5 91.0664 538.093 89.5164L563.444 22L588.239 88.8536C588.752 90.3288 589.468 91.7719 590.393 93.1723C591.318 94.578 592.51 95.2782 593.99 95.2782H594.546V96.3845H578.169V95.2782L578.148 95.2728ZM552.797 60.296H569.837L561.317 37.1634L552.797 60.296Z", "M634.055 22.2192C639.806 22.2192 644.974 23.2347 649.544 25.2658C654.119 27.2915 658.016 30.0227 661.228 33.4541C664.44 36.8855 666.904 40.8728 668.641 45.4053C670.373 49.943 671.244 54.6893 671.244 59.6333C671.244 65.1652 670.229 70.2535 668.203 74.9036C666.172 79.5536 663.387 83.5355 659.849 86.8547C656.306 90.1739 652.19 92.7768 647.503 94.6582C642.815 96.5449 637.818 97.4803 632.505 97.4803C626.823 97.4803 621.708 96.4487 617.176 94.3803C612.633 92.3172 608.8 89.5859 605.663 86.1919C602.525 82.798 600.11 78.8855 598.415 74.46C596.721 70.0344 595.871 65.4271 595.871 60.6274C595.871 55.9026 596.716 51.2365 598.415 46.6239C600.11 42.0113 602.606 37.9011 605.887 34.2826C609.169 30.6694 613.172 27.7512 617.897 25.5384C622.617 23.3203 628.004 22.2139 634.055 22.2139V22.2192ZM633.996 93.6106C638.951 93.3861 643.291 92.2637 647.027 90.2327C650.763 88.2016 653.884 85.6254 656.402 82.4879C658.914 79.3505 660.779 75.9031 661.998 72.1349C663.222 68.3722 663.831 64.6468 663.831 60.9535C663.831 56.8967 663.088 52.8025 661.613 48.6656C660.138 44.534 658.027 40.7926 655.29 37.4307C652.553 34.0741 649.282 31.3429 645.477 29.237C641.671 27.1365 637.401 26.0836 632.671 26.0836C628.09 26.0836 623.985 27.0991 620.361 29.1248C616.737 31.1558 613.648 33.7588 611.104 36.9283C608.549 40.1031 606.614 43.6414 605.283 47.5539C603.953 51.4663 603.284 55.3039 603.284 59.0667C603.284 63.1235 604.065 67.1963 605.615 71.2958C607.17 75.39 609.308 79.0993 612.05 82.4185C614.787 85.7376 618.015 88.4314 621.746 90.4999C625.482 92.5684 629.565 93.5999 634.001 93.5999L633.996 93.6106Z"];
function pathShapes(d){const sp=new THREE.ShapePath();const tk=d.match(/[MLHVCZ]|-?\d*\.?\d+/g);let i=0,cx=0,cy=0,cmd='';
  const n=()=>parseFloat(tk[i++]);const P=(x,y)=>[X(x),Y(y)];
  while(i<tk.length){if(/[MLHVCZ]/.test(tk[i]))cmd=tk[i++];
    if(cmd==='M'){cx=n();cy=n();sp.moveTo(...P(cx,cy));cmd='L'}
    else if(cmd==='L'){cx=n();cy=n();sp.lineTo(...P(cx,cy))}
    else if(cmd==='H'){cx=n();sp.lineTo(...P(cx,cy))}
    else if(cmd==='V'){cy=n();sp.lineTo(...P(cx,cy))}
    else if(cmd==='C'){const a=P(n(),n()),b=P(n(),n());cx=n();cy=n();sp.bezierCurveTo(a[0],a[1],b[0],b[1],...P(cx,cy))}}
  return sp.toShapes(false)}
const wordMat=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,fog:false,side:THREE.DoubleSide,depthWrite:false});
const letters=LETTERS.map(d=>{const m=new THREE.Mesh(new THREE.ShapeGeometry(pathShapes(d),12),wordMat.clone());logo.add(m);return m});
const LOGO_SHIFT=-(336-51.589)*S,LOGO_K=.24;
const iconMat=new THREE.MeshStandardMaterial({color:0x000000,roughness:.48,metalness:.05,fog:false,transparent:true,opacity:1});
function capsule(r,ya,yb,m){const len=Math.max(ya-yb,.0001);const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r*S,len,8,20),m);mesh.castShadow=true;mesh.position.y=(ya+yb)/2;return mesh}
const iconBars=BARS.map(([bx,y1,y2,k1,k2],i)=>{const h=new THREE.Group();h.position.set(X(bx),YB,0);
  const t=capsule((i===4?2.00988:1.76615)/2,Y(y1)-YB,Y(y2)-YB,iconMat),k=capsule(3.97384/2,Y(k1)-YB,Y(k2)-YB,iconMat);h.add(t,k);icon.add(h);return {h,d:Math.abs(i-4)}});

await yieldTask();
/* ---------- pyramid: three corner pieces (Clients left, Advisors back, Partners right) ---------- */
const PL=VA(pL),PRt=VA(pR),PBk=VA(pK),PA=VA(pA);
const md=(a,b)=>a.clone().add(b).multiplyScalar(.5);
function outward(pos){
  const n=pos.length/9,ce=V(0,0,0);for(let i=0;i<pos.length;i+=3)ce.add(V(pos[i],pos[i+1],pos[i+2]));ce.multiplyScalar(3/pos.length);
  for(let t=0;t<n;t++){const o=t*9,a=V(pos[o],pos[o+1],pos[o+2]),b=V(pos[o+3],pos[o+4],pos[o+5]),c=V(pos[o+6],pos[o+7],pos[o+8]);
    const nr=b.clone().sub(a).cross(c.clone().sub(a));const m=a.clone().add(b).add(c).multiplyScalar(1/3).sub(ce);
    if(nr.dot(m)<0){pos[o+3]=c.x;pos[o+4]=c.y;pos[o+5]=c.z;pos[o+6]=b.x;pos[o+7]=b.y;pos[o+8]=b.z}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g}
function quadPyr(a,b,c,d,e){const P=[a,b,c,d,e],F=[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[1,3,2],[1,4,3]];const pos=[];F.forEach(f=>f.forEach(i=>pos.push(P[i].x,P[i].y,P[i].z)));return outward(pos)}
const BASE_COL=new THREE.Color(0xDADADA),GREEN=new THREE.Color(0x0A3D2C).convertSRGBToLinear(),GREEN_EM=new THREE.Color(0x00281B).convertSRGBToLinear().multiplyScalar(.9);
/* FIX: the solids are transparent from the start (no material switch, no shader recompile while dissolving) */
const solidMat=()=>new THREE.MeshLambertMaterial({color:0xDADADA,transparent:true,opacity:1,side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
const lineMat=()=>new THREE.LineBasicMaterial({color:0x111111,transparent:true,opacity:0});
const dotGeo=new THREE.SphereGeometry(.035,10,8);
function wire(pts,c,scale,edges,wc){wc=wc||c;
  const g=new THREE.Group();const m=lineMat(),cm=lineMat();const dm=new THREE.MeshBasicMaterial({color:0x111111,transparent:true,opacity:0});
  const R0=Math.max(...pts.map(p=>p.distanceTo(wc)));const outer=pts.map(p=>{const d=p.clone().sub(wc);return p.clone().add(d.normalize().multiplyScalar(R0*(scale-1))).sub(c)});
  const inner=pts.map(p=>p.clone().sub(c));
  if(!edges){edges=[];for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)edges.push([i,j])}
  const seg=[];edges.forEach(([a,b])=>seg.push(outer[a],outer[b]));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg),m));
  const con=[];outer.forEach((o,i)=>con.push(inner[i],o));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(con),cm));
  const dots=new THREE.InstancedMesh(dotGeo,dm,outer.length);const M=new THREE.Matrix4();outer.forEach((o,i)=>{M.makeTranslation(o.x,o.y,o.z);dots.setMatrixAt(i,M)});g.add(dots);
  return {g,m,cm,dm};
}
function piece(pts,k){
  const c=V(0,0,0);pts.forEach(p=>c.add(p));c.multiplyScalar(1/pts.length);
  const g=new THREE.Group();g.position.copy(c);pyr.add(g);
  const mat=solidMat();const mesh=new THREE.Mesh(quadPyr(...pts.map(p=>p.clone().sub(c))),mat);mesh.castShadow=true;g.add(mesh);
  const edgeMat=new THREE.LineBasicMaterial({color:0x3E3E3E,transparent:true,opacity:0});g.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,1),edgeMat));
  const w=wire(pts,c,1.22,[[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,4],[4,1]],c);g.add(w.g);
  return {k,g,c,mat,mesh,w,edgeMat,ang:0};
}
const bundles=[
  piece([PA,PL,md(PL,PRt),V(0,PB,0),md(PL,PBk)],0),
  piece([PA,PBk,md(PBk,PL),V(0,PB,0),md(PBk,PRt)],1),
  piece([PA,PRt,md(PRt,PBk),V(0,PB,0),md(PRt,PL)],2)];
bundles.forEach(B=>{const v=[PL,PBk,PRt][B.k];B.out=V(v.x,0,v.z).normalize()});
const wholeWire=wire([PL,PRt,PBk,PA],V(0,(PB*3+PT)/4,0),1.28,null);wholeWire.g.position.set(0,(PB*3+PT)/4,0);pyr.add(wholeWire.g);

await yieldTask();
/* ---------- floor shadow ---------- */
const shadowPlane=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.05,depthWrite:false}));
shadowPlane.rotation.x=-Math.PI/2;shadowPlane.position.y=FY;shadowPlane.receiveShadow=true;scene.add(shadowPlane);

/* ---------- finale: pyramid dissolves into particles that form the icon ----------
   FIX: the morph runs in the vertex shader. The CPU only samples start/end points once (idle, before use). */
function sampleMeshes(meshes,n){
  const tris=[];let tot=0;
  meshes.forEach(m=>{m.updateMatrixWorld(true);const g=m.geometry,P=g.attributes.position,I=g.index,cnt=I?I.count:P.count;
    for(let i=0;i<cnt;i+=3){const ia=I?I.getX(i):i,ib=I?I.getX(i+1):i+1,ic=I?I.getX(i+2):i+2;
      const A=V(P.getX(ia),P.getY(ia),P.getZ(ia)).applyMatrix4(m.matrixWorld),B=V(P.getX(ib),P.getY(ib),P.getZ(ib)).applyMatrix4(m.matrixWorld),C=V(P.getX(ic),P.getY(ic),P.getZ(ic)).applyMatrix4(m.matrixWorld);
      const ar=B.clone().sub(A).cross(C.clone().sub(A)).length()/2;if(ar<1e-7)continue;tot+=ar;tris.push([A,B,C,tot])}});
  const out=new Float32Array(n*3);
  for(let i=0;i<n;i++){const r=Math.random()*tot;let lo=0,hi=tris.length-1;while(lo<hi){const mi=(lo+hi)>>1;if(tris[mi][3]<r)lo=mi+1;else hi=mi}
    const [A,B,C]=tris[lo];let u=Math.random(),v=Math.random();if(u+v>1){u=1-u;v=1-v}
    out[i*3]=A.x+(B.x-A.x)*u+(C.x-A.x)*v;out[i*3+1]=A.y+(B.y-A.y)*u+(C.y-A.y)*v;out[i*3+2]=A.z+(B.z-A.z)*u+(C.z-A.z)*v}
  return out}
const PN=mob?2600:5200;
const pgeo=new THREE.BufferGeometry();
{const del=new Float32Array(PN),ph=new Float32Array(PN);for(let i=0;i<PN;i++){del[i]=Math.random()*.45;ph[i]=Math.random()*6.283}
 pgeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(PN*3),3));pgeo.setAttribute('aTgt',new THREE.BufferAttribute(new Float32Array(PN*3),3));
 pgeo.setAttribute('aDel',new THREE.BufferAttribute(del,1));pgeo.setAttribute('aPh',new THREE.BufferAttribute(ph,1))}
const pmat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{uFm:{value:0},uT:{value:0},uOp:{value:0},uSize:{value:2*Math.min(devicePixelRatio,2)},uWob:{value:1}},
  vertexShader:'attribute vec3 aTgt;attribute float aDel,aPh;uniform float uFm,uT,uSize,uWob;'+
    'float hb(float u){u=clamp(u,0.,1.);return u<.5?4.*u*u*u:1.-pow(-2.*u+2.,3.)/2.;}'+
    'void main(){float k=hb((uFm-aDel*.5)/.55);float w=sin(k*3.14159265)*.55*uWob;float ph=aPh+uT*.6;'+
    'vec3 p=mix(position,aTgt,k)+vec3(sin(ph)*w,cos(ph*1.3)*w*.6,sin(ph*.7)*w);'+
    'gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=uSize;}',
  fragmentShader:'uniform float uOp;void main(){gl_FragColor=vec4(vec3(.1647),uOp);\n#include <encodings_fragment>\n}'});
const parts=new THREE.Points(pgeo,pmat);parts.frustumCulled=false;parts.visible=false;root.add(parts);
let partsReady=false;
function prepParticles(){
  if(partsReady)return;partsReady=true;
  const save=[pyr.scale.x,bundles.map(B=>[B.g.position.clone(),B.g.rotation.clone(),B.g.scale.clone()]),logo.scale.x,logo.position.x,logo.position.y,iconBars.map(b=>b.h.scale.y),root.rotation.clone(),root.scale.x];
  root.rotation.set(0,0,0);root.scale.setScalar(1);
  pyr.scale.setScalar(1);bundles.forEach(B=>{B.g.position.copy(B.c);B.g.rotation.set(0,0,0);B.g.scale.setScalar(1)});
  logo.scale.setScalar(LOGO_K*1.9);logo.position.set(0,.7,0);iconBars.forEach(b=>b.h.scale.y=1);
  root.updateMatrixWorld(true);
  const rinv=root.matrixWorld.clone().invert();
  const src=sampleMeshes(bundles.map(B=>B.mesh),PN);const lm=[];icon.traverse(o=>{if(o.isMesh)lm.push(o)});const tgt=sampleMeshes(lm,PN);
  const v=V(0,0,0);for(let i=0;i<PN*3;i+=3){v.set(src[i],src[i+1],src[i+2]).applyMatrix4(rinv);src[i]=v.x;src[i+1]=v.y;src[i+2]=v.z;v.set(tgt[i],tgt[i+1],tgt[i+2]).applyMatrix4(rinv);tgt[i]=v.x;tgt[i+1]=v.y;tgt[i+2]=v.z}
  pgeo.attributes.position.array.set(src);pgeo.attributes.position.needsUpdate=true;pgeo.attributes.aTgt.array.set(tgt);pgeo.attributes.aTgt.needsUpdate=true;
  pyr.scale.setScalar(save[0]);bundles.forEach((B,i)=>{B.g.position.copy(save[1][i][0]);B.g.rotation.copy(save[1][i][1]);B.g.scale.copy(save[1][i][2])});
  logo.scale.setScalar(save[2]);logo.position.set(save[3],save[4],0);iconBars.forEach((b,i)=>b.h.scale.y=save[5][i]);root.rotation.copy(save[6]);root.scale.setScalar(save[7]);
}

await yieldTask();
/* ---------- hover rings ---------- */
const rings=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.996,1,160),new THREE.MeshBasicMaterial({color:0x0F0E0D,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=FY+.004;m.visible=false;scene.add(m);return m});

/* ---------- dust (GPU) ---------- */
const DN=mob?350:800;
{const p=new Float32Array(DN*3),sp=new Float32Array(DN),ph=new Float32Array(DN);
 for(let i=0;i<DN;i++){p[i*3]=(Math.random()-.5)*40;p[i*3+1]=Math.random()*12;p[i*3+2]=(Math.random()-.5)*40;sp[i]=.06+Math.random()*.2;ph[i]=i}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aSp',new THREE.BufferAttribute(sp,1));g.setAttribute('aPh',new THREE.BufferAttribute(ph,1));
 var dustMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:true,
   uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{uT:{value:0},uFY:{value:FY},uScale:{value:1}}]),
   vertexShader:'attribute float aSp,aPh;uniform float uT,uFY,uScale;\n#include <fog_pars_vertex>\nvoid main(){vec3 p=position;p.y=uFY+mod(p.y+aSp*uT*.25,12.);p.x+=sin(uT*.2+aPh)*.1;vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;gl_PointSize=.03*uScale/-mvPosition.z;\n#include <fog_vertex>\n}',
   fragmentShader:'\n#include <fog_pars_fragment>\nvoid main(){vec2 c=gl_PointCoord-.5;if(length(c)>.5)discard;gl_FragColor=vec4(vec3(.647),.5);\n#include <encodings_fragment>\n#include <fog_fragment>\n}'});
 const d=new THREE.Points(g,dustMat);d.frustumCulled=false;scene.add(d)}

/* ---------- stippled pyramid landscape behind everything (GPU, built once per size) ---------- */
const landMat=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
  uniforms:{uMouse:{value:new THREE.Vector2()},uRes:{value:new THREE.Vector2(1,1)},uT:{value:0},uDpr:{value:1},uShift:{value:0},uAmp:{value:reduce?0:1}},
  vertexShader:'attribute float aS;attribute float aPh;attribute float aD;uniform vec2 uRes,uMouse;uniform float uT,uDpr,uShift,uAmp;void main(){float a=uAmp*(.9+2.2*aD);float sp=.7+.5*fract(aPh*3.7);vec2 q=position.xy+a*vec2(sin(uT*.9*sp+aPh)+.55*sin(uT*2.1*sp+aPh*2.7)+.3*sin(uT*4.3+aPh*5.1),cos(uT*.8*sp+aPh*1.7)+.55*cos(uT*1.9*sp+aPh*3.1)+.3*cos(uT*3.7+aPh*4.3));q+=uMouse*(4.+26.*aD);q.y+=uShift*(.25+aD);gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.);gl_PointSize=max(aS,1.5)*uDpr;}',
  fragmentShader:'void main(){vec2 c=gl_PointCoord-.5;float d=length(c);if(d>.48)discard;gl_FragColor=vec4(.76,.76,.75,1.);}'});
const landGeo=new THREE.BufferGeometry(),landPts=new THREE.Points(landGeo,landMat);landPts.frustumCulled=false;const bgScene=new THREE.Scene();bgScene.add(landPts);
function buildLand(){const W=innerWidth,Hh=innerHeight+40;let sd=23;const rnd=()=>{sd=(sd*16807)%2147483647;return (sd-1)/2147483646};
  const sc=Math.max(W,Hh*1.2)/1440,HOR=Hh*.30,VX=W*.5,NR=10,rows=[];
  const CL=[[0,-.62,[1]],[0,.48,[.95,.7]],[1,.08,[1]],[2,-.78,[1.1]],[3,.62,[1.2,.8]],[5,-.42,[1.2]],[7,.6,[1.3]],[9,-.8,[1.4]]];
  for(let r=0;r<NR;r++){const t=(r+1)/NR,z=Math.pow(t,2.2),base=HOR+(Hh-HOR)*z,s=.26+z;rows.push({base,peaks:[],z,str:(.42+.58*Math.pow(t,1.2)),edge:(2.5+5*z)*sc,rad:.75+1.15*z,s})}
  CL.forEach(([r,xw,sz])=>{const R=rows[r];let x=VX+xw*W*.6*(.35+.65*R.z);
    sz.forEach((f,k)=>{const w=(120+40*rnd())*f*R.s*sc;if(k)x+=w*(1.35+rnd()*.5)*(xw<0?1:-1);R.peaks.push([x,w*(1+rnd()*.15),w])})});
  const P=[],Sz=[],F=[],Dp=[];const N=Math.round(W*Hh*.32);
  for(let i=0;i<N;i++){const x=rnd()*W,y=HOR*.75+rnd()*(Hh-HOR*.75);let dens=0,R=null;
    for(let ri=NR-1;ri>=0;ri--){const Rr=rows[ri];let ry=Rr.base,pk=null;
      Rr.peaks.forEach(q=>{const d=Math.abs(x-q[0])/q[2];if(d<1){const yy=Rr.base-q[1]*(1-d);if(yy<ry){ry=yy;pk=q}}});
      if(y>=ry){R=Rr;const dy=y-ry;
        if(pk&&y<Rr.base)dens=R.str*(.36+Math.exp(-dy/R.edge));
        else dens=R.str*.03*(1+1.5*Math.exp(-(y-Rr.base)/(25*sc)));
        break}}
    if(!R){const hz=Math.exp(-Math.abs(y-HOR)/(12*sc));dens=.12*hz;R={rad:.6,z:0}}
    if(rnd()<dens*.55){P.push(x,y,0);Sz.push(R.rad*(.8+rnd()*.5));F.push(rnd()*6.283);Dp.push(R.z)}}
  landGeo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));landGeo.setAttribute('aS',new THREE.Float32BufferAttribute(Sz,1));landGeo.setAttribute('aPh',new THREE.Float32BufferAttribute(F,1));landGeo.setAttribute('aD',new THREE.Float32BufferAttribute(Dp,1));
  landMat.uniforms.uRes.value.set(W,innerHeight);landMat.uniforms.uDpr.value=renderer.getPixelRatio()}

await yieldTask();
/* ---------- camera ---------- */
const DEG=Math.PI/180;
const FOC=[[.25,.44],[.48,.60],[.64,.76]];
const PORTRAIT_SHRINK=1.11;
const FRONT={pos:V(0,0,120),look:V(0,0,0),fov:2.8};
const rig=(r,h,look,fov,az)=>({pos:V(Math.sin(az)*r,h,Math.cos(az)*r),look,fov});
const CK=[{p:.07,c:rig(16,2.4,V(0,.1,0),36,.85)},{p:.17,c:rig(15,2.3,V(0,.1,0),36,1.0)},{p:.24,c:rig(15.5,2.4,V(0,0,0),36,1.12)},
  {p:.36,c:rig(17,3,V(0,0,0),36,.62)},{p:.54,c:rig(17,3.2,V(0,0,0),36,.85)},{p:.70,c:rig(17,3,V(0,0,0),36,1.08)},
  {p:.80,c:rig(17,3.6,V(0,-.2,0),36,1.25)},{p:.885,c:rig(19,4.4,V(0,-.2,0),36,1.35)}];
const CPOS=new THREE.CatmullRomCurve3(CK.map(k=>k.c.pos),false,'centripetal'),CLOOK=new THREE.CatmullRomCurve3(CK.map(k=>k.c.look),false,'centripetal');
/* FIX: progress -> curve parameter through a monotone cubic (no speed jumps at the keyframes) */
const KP=CK.map(k=>k.p),KI=CK.map((k,i)=>i/(CK.length-1));
const KM=(()=>{const n=KP.length,d=[],m=new Array(n);for(let i=0;i<n-1;i++)d.push((KI[i+1]-KI[i])/(KP[i+1]-KP[i]));
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2/(1/d[i-1]+1/d[i]);return m})();
function curveU(p){p=cl(p,KP[0],KP[KP.length-1]);let i=0;while(i<KP.length-2&&p>KP[i+1])i++;
  const h=KP[i+1]-KP[i],t=(p-KP[i])/h,t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*KI[i]+(t3-2*t2+t)*h*KM[i]+(-2*t3+3*t2)*KI[i+1]+(t3-t2)*h*KM[i+1]}
const _r=V(0,0,0),Y_UP=V(0,1,0);
function at(p,t){const u=cl(curveU(p));const pos=CPOS.getPoint(u),look=CLOOK.getPoint(u);
  _r.copy(pos).sub(look).applyAxisAngle(Y_UP,reduce?0:Math.sin(t*.12)*.1);return {pos:look.clone().add(_r),look,fov:36}}
/* FIX: dolly zoom with even change of perspective: interpolate tan(fov/2) and the framed size in log space */
function blend(a,b,t){
  const ta=Math.tan(a.fov*DEG/2),tb=Math.tan(b.fov*DEG/2);
  const da=a.pos.distanceTo(a.look),db=b.pos.distanceTo(b.look);
  const tt=Math.exp(lerp(Math.log(ta),Math.log(tb),t)),hh=Math.exp(lerp(Math.log(da*ta),Math.log(db*tb),t));
  const look=a.look.clone().lerp(b.look,t);
  const dir=a.pos.clone().sub(a.look).normalize().lerp(b.pos.clone().sub(b.look).normalize(),t).normalize();
  return {pos:look.clone().add(dir.multiplyScalar(hh/tt)),look,fov:2*Math.atan(tt)/DEG}}
function camAt(p,t){
  if(p<.07)return blend(FRONT,at(p,t),sm(.02,.07,p)); /* camera holds still while the start logo is visible (p<.02), so the logo never zooms */
  if(p<.885)return at(p,t);
  return blend(at(.885,t),FRONT,sm(.885,.928,p));
}

/* ---------- scroll: native scroll over .main (850vh in 3D mode), mapped onto the scene's 0..1 progress ----------
   Timing in viewport heights from the top of main (750vh of scroll). */
const SEG=[[0,0],[7.5,1]]; /* linear over 7.5 viewport heights, as the prototype's LEN */
/* END_BUF: the scene reaches 100 % this many viewport heights before the page end, so browser toolbars (Safari landscape) can never cut it short */
const END_BUF=.4;
let anchors=[[0,0],[1,1]],target=0,cur=0,capY=Infinity; /* capY: the lowest scroll end the browser really allowed (iOS toolbars) */
const docTop=el=>el.getBoundingClientRect().top+scrollY;
let rects={cards:[0,0,0],about:0,hero:0,vh:innerHeight};
function measure(){
  /* end of the scene = the real end of the page scroll right now (Safari's toolbars change innerHeight) */
  const vh=innerHeight,st=docTop(E.scene),vMax=Math.max(vh,HTML.clientHeight,window.visualViewport?visualViewport.height:0),
    range=Math.max(1,Math.min(E.scene.offsetHeight-vh,HTML.scrollHeight-vMax-st,capY-st)-END_BUF*vh),k=range/(SEG[SEG.length-1][0]*vh);
  anchors=SEG.map(([v,p])=>[st+v*vh*k,p]);
  rects={cards:CARDS.map(c=>c.getBoundingClientRect().top-14),about:aboutBox.getBoundingClientRect().top,hero:(E.hero.querySelector('.cc-hero-flow')||heroBox).getBoundingClientRect().top,vh};
}
function progressAt(y){if(y<=anchors[0][0])return 0;for(let i=1;i<anchors.length;i++){const [y0,p0]=anchors[i-1],[y1,p1]=anchors[i];if(y<=y1)return lerp(p0,p1,cl((y-y0)/(y1-y0)))}return 1}
ScrollTrigger.addEventListener('refresh',measure);
/* toolbar show/hide on phones does not always trigger a ScrollTrigger refresh: re-measure on every resize */
{let rT=0;const re=()=>{clearTimeout(rT);rT=setTimeout(()=>{capY=Infinity;measure();if(!UI.frozen)target=progressAt(scrollY)},60)};addEventListener('resize',re);window.visualViewport&&visualViewport.addEventListener('resize',re)}
ScrollTrigger.create({trigger:D.body,start:0,end:'max',onUpdate:()=>{if(!UI.frozen)target=progressAt(scrollY)}});

/* ---------- scroll input like the prototype ----------
   wheel: 1:1, capped at 140px per event; touch: finger x2.2 plus the prototype's short inertia.
   The page still scrolls natively underneath (keyboard, scrollbar, anchors keep working). */
/* SWITCH touch scrolling: "proto" (default, Jens 2026-12-18: the prototype's x2.2 + short inertia) or "native" (the browser scrolls, Safari's toolbars collapse).
   Set with the attribute data-touch="proto" on the script tag, or test with ?touch=proto / ?touch=native in the URL. */
const TOUCH_MODE=((location.search.match(/[?&]touch=(native|proto)\b/)||[])[1])||(ME&&ME.getAttribute('data-touch'))||'proto';
const NT=TOUCH_MODE!=='proto'&&matchMedia('(pointer:coarse)').matches;
/* native finger scroll is 1:1, so the scroll path is 2.2x shorter to keep the prototype's tempo (7.5vh / 2.2 + 1vh) */
if(NT){E.scene.style.height='441vh';measure()}
let tv=0,tY=null,lastTY=0,vy=scrollY,skipT=false,tEl=null,tvE=0;
/* scrollable body text (phone landscape): the finger scrolls the text first, the rest drives the scene */
const scrollBox=t=>{const el=t&&t.closest&&t.closest('[data-station] .cc-station-body,.cc-about-flow');return el&&el.scrollHeight>el.clientHeight+1?el:null};
const eat=(el,d)=>{if(!el)return d;const b=el.scrollTop,m=el.scrollHeight-el.clientHeight;el.scrollTop=cl(b+d,0,m);return d-(el.scrollTop-b)};
const maxY=()=>Math.max(0,HTML.scrollHeight-innerHeight);
const go=d=>{const n=cl(vy+d,0,maxY());if(n===vy){tv=0;return}vy=n;window.scrollTo(0,vy);
  /* the browser stopped short of where we asked (Safari with its toolbar showing): that is the real end, so the scene ends there */
  const a=scrollY;if(d>0&&a<vy-1){vy=a;tv=0;if(a<capY-1){capY=a;measure()}if(!UI.frozen)target=progressAt(a)}};
addEventListener('wheel',e=>{if(UI.frozen||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  {const el=scrollBox(e.target);if(el&&(e.deltaY>0?el.scrollTop<el.scrollHeight-el.clientHeight-1:el.scrollTop>0))return}e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1);tv=0;go(cl(d,-140,140))},{passive:false});
addEventListener('touchstart',e=>{tv=0;tvE=0;vy=scrollY;tEl=scrollBox(e.target);if(NT||UI.frozen||e.touches.length>1){tY=null;return}
  skipT=!!(e.target.closest&&e.target.closest('.scene-links,.contact-overlay'));tY=lastTY=e.touches[0].clientY},{passive:true});
addEventListener('touchmove',e=>{if(tY===null||skipT||UI.frozen||e.touches.length>1)return;e.preventDefault();
  const y=e.touches[0].clientY;let d=lastTY-y;lastTY=y;
  if(tEl){const r=eat(tEl,d);tvE=d-r;if(Math.abs(r)<.01){tv=0;return}d=r}else tvE=0;
  d*=2.2;tv=d;go(d)},{passive:false});
addEventListener('touchend',()=>{tY=null;if(skipT)tv=0},{passive:true});
addEventListener('touchcancel',()=>{tY=null;tv=0},{passive:true});
addEventListener('scroll',()=>{if(tY===null&&Math.abs(tv)<=.5)vy=scrollY},{passive:true});

/* ---------- pointer ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(9,9);let hv=0,hasPointer=false,pmoved=false,lastHits=[],mx=0,my=0,smx=0,smy=0;
const hoverables=bundles.map(B=>B.mesh);
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;hasPointer=true;pmoved=true;ndc.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
D.addEventListener('pointerleave',()=>{hasPointer=false});

/* ---------- scramble text (titles when a station is reached) ---------- */
const GLY='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
/* each letter sits in a fixed-width box (measured once in the final text) and words never break,
   so the random glyphs can't change the line wrap while the title scrambles */
function scrambleBoxes(el){if(el._bnc&&el.isConnected&&el.contains(el._bnc[0].s))return el._bnc;
  const txt=el.dataset.bnTxt||(el.dataset.bnTxt=el.textContent);el.textContent='';const ch=[];
  txt.split(/(\s+)/).forEach(part=>{if(!part)return;if(/^\s+$/.test(part)){el.appendChild(D.createTextNode(' '));return}
    const w=D.createElement('span');w.style.cssText='display:inline-block;white-space:nowrap';w.setAttribute('aria-hidden','true');
    for(const c of part){const sp=D.createElement('span');sp.textContent=c;sp.style.display='inline-block';w.appendChild(sp);ch.push({s:sp,c})}
    el.appendChild(w)});
  const fs=parseFloat(getComputedStyle(el).fontSize)||16;
  ch.forEach(o=>{const wd=o.s.getBoundingClientRect().width;if(wd>0){o.s.style.width=(wd/fs).toFixed(4)+'em';o.s.style.textAlign='center'}});
  return el._bnc=ch}
function scramble(el,ms=700){if(!el||reduce)return;const txt=el.dataset.bnTxt||(el.dataset.bnTxt=el.textContent);cancelAnimationFrame(el._sr);
  if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label',txt);
  const ch=scrambleBoxes(el),n=ch.length,t0=performance.now();
  el.classList.remove('bn-ca');void el.offsetWidth;el.classList.add('bn-ca');
  (function f(){const k=Math.min(1,(performance.now()-t0)/ms);
    for(let i=0;i<n;i++){const o=ch[i];o.s.textContent=(k>=1||i<k*n)?o.c:GLY[(Math.random()*GLY.length)|0]}
    if(k<1)el._sr=requestAnimationFrame(f)})()}
UI.scramble=scramble;

/* ---------- sound: Webflow button [data-bn=sound] with the custom attribute data-music="https://…" ----------
   The button stays hidden until a URL is set. Music starts only after a click, fades in and out, loops. */
{const btn=bn('sound'),src=((btn&&btn.getAttribute('data-music'))||MUSIC).trim();
 if(btn&&src){let on=false,fr=0,music=null;btn.classList.add('is-active');
  const wave=bn('sound-wave',btn),lbl=bn('sound-label',btn);
  const fadeTo=(v,ms,done)=>{cancelAnimationFrame(fr);const v0=music.volume,t0=performance.now();(function f(){const k=Math.min(1,(performance.now()-t0)/ms);music.volume=v0+(v-v0)*k;if(k<1)fr=requestAnimationFrame(f);else if(done)done()})()};
  btn.addEventListener('click',e=>{e.preventDefault();on=!on;
    if(!music){music=new Audio(src);music.loop=true;music.preload='auto';music.volume=0}
    if(on){music.play().catch(()=>{on=false;draw()});fadeTo(.75,1200)}else fadeTo(0,700,()=>{if(!on)music.pause()});
    draw()});
  function draw(){if(lbl)lbl.textContent='Sound: '+(on?'On':'Off');btn.setAttribute('aria-pressed',String(on));
    if(wave)wave.setAttribute('d',on?'M11 4c1.3 1.6 1.3 4.4 0 6M13.2 2.4c2.3 2.6 2.3 6.6 0 9.2':'M11 4.5l4 5M15 4.5l-4 5')}
 }}

/* ---------- resize ---------- */
function resize(){renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
  dustMat.uniforms.uScale.value=innerHeight*renderer.getPixelRatio()/(2*Math.tan(36*DEG/2))}
let landT=0;let kW=1,kInit=false,sideV=0,sideInit=false;const wBox=new THREE.Box3(),wV=new THREE.Vector3();
addEventListener('resize',()=>{resize();clearTimeout(landT);landT=setTimeout(buildLand,200)});
rmq.addEventListener&&rmq.addEventListener('change',e=>{reduce=e.matches;landMat.uniforms.uAmp.value=reduce?0:1;pmat.uniforms.uWob.value=reduce?0:1});
pmat.uniforms.uWob.value=reduce?0:1;

/* ---------- style writes only when a value changes ---------- */
const memo=new Map();
const setS=(el,prop,v)=>{let m=memo.get(el);if(!m)memo.set(el,m={});if(m[prop]!==v){m[prop]=v;el.style[prop]=v}};
const q3=v=>Math.round(v*1000)/1000;

/* ---------- loop ---------- */
const clock=new THREE.Clock();let lastShown=[false,false,false],aboutShown=false;
/* ---------- start animation (GSAP timeline, timings as in the prototype) ----------
   bars grow from the centre out (0.75s each, 60ms stagger), the icon slides left (0.95s-1.65s),
   then the wordmark letters fade in one after another (from 1.2s, 40ms stagger) */
const SMOOTH=u=>u*u*(3-2*u);
const INTRO={ui:{v:0},on:0,bars:iconBars.map(()=>({s:0})),shift:{v:0},lets:letters.map(()=>({v:0}))};
function playIntro(){
  INTRO.on=1;
  if(reduce){INTRO.ui.v=1;INTRO.bars.forEach(b=>b.s=1);INTRO.shift.v=1;INTRO.lets.forEach(l=>l.v=1);return}
  const tl=gsap.timeline();
  tl.to(INTRO.ui,{v:1,duration:.8,ease:'power1.out'},0);   // with the loader fade-out
  iconBars.forEach((b,i)=>tl.to(INTRO.bars[i],{s:1,duration:.75,ease:'power2.inOut'},b.d*.06));
  tl.to(INTRO.shift,{v:1,duration:.7,ease:SMOOTH},.95);
  INTRO.lets.forEach((l,i)=>tl.to(l,{v:1,duration:.35,ease:SMOOTH},1.2+i*.04));
  return tl}
let ftAcc=0,ftN=0,adaptT=0;
const DBG=/[?&]bndebug\b/.test(location.search)&&D.createElement('div');
if(DBG){DBG.style.cssText='position:fixed;top:0;left:0;z-index:99999;background:rgba(0,0,0,.75);color:#0f0;font:11px/1.3 monospace;padding:4px 6px;pointer-events:none;white-space:pre';D.body.appendChild(DBG)}
let dbgT=0;
function frame(){const LS=lsq.matches;
  if(DBG&&(dbgT++%6===0)){const vv=window.visualViewport;DBG.textContent='p '+(cur*100).toFixed(1)+'% target '+(target*100).toFixed(1)+'%\nscrollY '+Math.round(scrollY)+' maxY '+Math.round(HTML.scrollHeight-innerHeight)+' end '+Math.round(anchors[anchors.length-1][0])+'\ninnerH '+innerHeight+' clientH '+HTML.clientHeight+' vvH '+(vv?Math.round(vv.height):'-')+' capY '+(capY===Infinity?'-':Math.round(capY))}
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  /* adaptive resolution: drop pixel ratio a step when frames stay slow */
  ftAcc+=dt;ftN++;if(ftN>=90){const avg=ftAcc/ftN;ftAcc=0;ftN=0;if(avg>.024&&dpr>1&&t-adaptT>2){dpr=Math.max(1,dpr-.25);adaptT=t;resize();landMat.uniforms.uDpr.value=renderer.getPixelRatio()}}
  /* inertia after a touch fling, as in the prototype */
  if(tY===null&&Math.abs(tv)>.5&&!UI.frozen){tv*=Math.pow(.004,dt);go(tv*dt*60*.9)}
  if(tY===null&&tEl&&Math.abs(tvE)>.3){tvE*=Math.pow(.03,dt);if(Math.abs(eat(tEl,tvE*dt*60))>.01)tvE=0}
  /* scene eases toward the scroll position with the prototype's rate (.92 per 60fps frame) */
  cur=reduce?target:cur+(target-cur)*(1-Math.pow(.92,dt*60));
  if(Math.abs(target-cur)<1e-5)cur=target;
  const p=cur;
  smx+=(mx-smx)*cl(dt*3);smy+=(my-smy)*cl(dt*3);


  const u=sm(.008,.06,p)*(1-sm(.88,.92,p));
  const away=sm(.15,.23,p)*(1-sm(.78,.84,p));
  const keep0=1-sm(.44,.49,p);
  const dis=sm(.875,.895,p);
  const whole=(1-away)*(1-dis);
  const focus=FOC.map(([a,b])=>sm(a,a+.05,p)*(1-sm(b,b+.05,p)));
  const end=sm(.89,.93,p)*(1-sm(.978,.995,p));

  root.rotation.set(0,0,0);
  root.scale.setScalar(1+(reduce?0:end*Math.sin(t*1.6)*.012));

  /* logo: builds once on start (icon, then slides left, wordmark), fades on scroll, returns at the end */
  const endZ=p>.5,Lw=endZ?sm(.925,.94,p):INTRO.on*(1-sm(.002,.02,p));
  const endK=endZ?lerp(1.9,1,hb(sm(.948,.978,p))):1;logo.scale.setScalar(LOGO_K*endK);
  logo.position.x=LOGO_SHIFT*LOGO_K*(endZ?hb(sm(.948,.978,p)):INTRO.shift.v);logo.position.y=.7;
  iconMat.opacity=Lw;
  letters.forEach((m,i)=>{m.material.opacity=endZ?sm(.955+i*.0025,.97+i*.0025,p):Lw*INTRO.lets[i].v;m.visible=m.material.opacity>.003});
  iconBars.forEach((b,i)=>{b.h.scale.y=Math.max(.001,endZ?1:INTRO.bars[i].s)});logo.visible=Lw>.003||letters.some(m=>m.visible);icon.visible=Lw>.003;
  const pyS=sm(.008,.06,p);pyr.scale.setScalar(Math.max(.001,pyS));pyr.visible=pyS>.002&&dis<.999;
  const solid=1-dis;
  bundles.forEach(B=>{const k=B.k,f=focus[k];
    const a=k===0?away*(1-keep0):away;
    const home=B.c.clone().add(B.out.clone().multiplyScalar(2.2*a)).add(V(0,.25*a,0));
    B.g.position.copy(home.lerp(V(0,-.7,0),f));
    B.ang=f<.01?0:B.ang+dt*(reduce?0:.18)*f;
    B.g.rotation.set(.12*f,(B.ang-.3)*f,0);
    B.g.scale.set(lerp(1,1.35,f),lerp(1,.9,f),lerp(1,1.35,f));
    const op=Math.max(1-a,f)*solid;
    B.mat.color.copy(BASE_COL).lerp(GREEN,f);B.mat.emissive.copy(GREEN_EM).multiplyScalar(f);B.mat.opacity=op;B.mat.depthWrite=op>.4;B.edgeMat.opacity=.75*op;B.g.visible=op>.004;B.mesh.castShadow=op>.5;
    B.w.m.opacity=.7*f;B.w.cm.opacity=.35*f;B.w.dm.opacity=f;B.w.g.visible=f>.004;
  });
  wholeWire.m.opacity=.6*whole;wholeWire.cm.opacity=.3*whole;wholeWire.dm.opacity=whole;wholeWire.g.visible=whole>.004;

  /* hover pulse */
  if(pmoved){pmoved=false;cam.updateMatrixWorld();ray.setFromCamera(ndc,cam);lastHits=hasPointer&&!reduce?ray.intersectObjects(hoverables.filter(m=>m.parent.visible&&m.material.opacity>.3),false):[]}
  hv+=((lastHits.length?1:0)-hv)*cl(dt*6);
  const anyF=Math.max(...focus);
  rings.forEach((r,i)=>{const ph=(t*.4+i/3)%1;const base=lerp(5.5,2.4,anyF);const op=u>.5?.14*hv*(1-ph):0;
    const s=base*(1+ph*1.3);r.scale.set(s,s,s);r.material.opacity=op;r.visible=op>.002});

  dustMat.uniforms.uT.value=reduce?0:t;

  /* particles (shader) */
  const pv=sm(.87,.885,p)*(1-sm(.93,.945,p));
  if(pv>0&&!partsReady)prepParticles();
  parts.visible=pv>.001;pmat.uniforms.uOp.value=.85*pv;pmat.uniforms.uFm.value=sm(.88,.925,p);pmat.uniforms.uT.value=t;

  /* camera + framing: keep the object in the free area above the text that is showing */
  const c=camAt(p,t);
  const Hh=innerHeight,W=innerWidth,top=LS?84:72;let bot=Hh-64;
  let lv=0,lt=bot;CARDS.forEach((L,k)=>{const v=sm(.6,1,focus[k]);if(v>lv){lv=v;lt=rects.cards[k]}});
  const aoV=sm(.80,.83,p)*(1-sm(.87,.89,p));
  /* phone landscape: text sits in the left column, so the scene is framed in the free right part instead of above the text */
  /* bound to the (already eased) progress, no extra time lag: the logo zone (p<.025) is always centred, also when scrolling back */
  sideV=LS?sm(.025,.06,p)*(1-sm(.86,.9,p)):0;
  const colR=Math.min(56,Math.max(20,W*.04))+Math.min(W*.44,448),sideX=Math.max(0,(colR+W-Math.min(56,Math.max(20,W*.04)))/2-W/2)*sideV;
  /* phone landscape start/end: logo stays centred; at the start it is framed in the room above the hero text */
  if(LS){lv=0;const hv=1-sm(.03,.06,p);if(hv>0&&rects.hero>top+40){bot=lerp(bot,rects.hero-10,hv);lv=hv}}else{bot=lerp(bot,lt-18,lv);if(aoV>0)bot=lerp(bot,rects.about-12,aoV)}
  const aoF=LS?0:aoV;
  const lo=sm(.972,.99,p);
  const R=Math.max(120,bot-top),off=(Hh/2-(top+bot)/2);
  {/* zoom out only as far as the tighter limit needs: width (portrait) or free height above the text; max instead of product keeps the pyramids large on phones */
   const asp=cam.aspect*Math.max(.3,(W-2*sideX)/W);
   const F=Math.max(Math.pow(Math.max(1,1.25/asp),.5),(Hh*(LS?.42:cam.aspect<1?.5:.62))/R*(lv>aoF?lv:aoF)+(1-Math.max(lv,aoF)));
   if(F>1.0001)c.pos=c.look.clone().add(c.pos.clone().sub(c.look).multiplyScalar(F))}
  cam.setViewOffset(W,Hh,-sideX,off,W,Hh);
  if(cam.aspect<1){/* portrait: the visible pyramids stay inside the page side padding (measured from the unmouse-shifted camera, smoothed) */
   cam.position.copy(c.pos);cam.fov=c.fov;cam.updateProjectionMatrix();cam.lookAt(c.look);cam.updateMatrixWorld();
   /* side padding like the nav (space/layout = clamp(1.25rem,4vw,3.5rem)); the big logo keeps 0.625rem more per side */
   const pad=Math.min(56,Math.max(20,W*.04));
   const fit=(px)=>{if(wBox.isEmpty())return 1;let x0=1,x1=-1;for(let i=0;i<8;i++){wV.set(i&1?wBox.max.x:wBox.min.x,i&2?wBox.max.y:wBox.min.y,i&4?wBox.max.z:wBox.min.z).project(cam);if(wV.z<1){x0=Math.min(x0,wV.x);x1=Math.max(x1,wV.x)}}
    const lim=1-2*px/W,e=Math.max(-x0,x1);return e>lim?Math.min(3,e/lim):1};
   wBox.makeEmpty();bundles.forEach(B=>{if(B.g.visible&&B.mat.opacity>.3){wBox.expandByObject(B.g);if(B.w.g.visible)wBox.expandByObject(B.w.g)}});
   /* PORTRAIT_SHRINK: phones show logo and pyramids a bit smaller (closer to the prototype, not as small) */
   let need=fit(pad)*PORTRAIT_SHRINK;
   /* big logo: measured in its final layout (slid left, end scale 1) during the whole start and end zone, also before it shows,
      so the camera is already at the logo's smallest framing and the logo never shrinks while it builds */
   if(p<.03||p>.9){
    const sx=logo.scale.x,px=logo.position.x;logo.scale.setScalar(LOGO_K);logo.position.x=LOGO_SHIFT*LOGO_K;logo.updateMatrixWorld(true);
    wBox.makeEmpty();wBox.expandByObject(logo);logo.scale.setScalar(sx);logo.position.x=px;logo.updateMatrixWorld(true);
    need=Math.max(need,fit(pad+10)*PORTRAIT_SHRINK)}
   if(!kInit){kW=need;kInit=true}
   kW+=(need-kW)*(reduce?1:cl(dt*5));
   if(kW>1.0001)c.pos=c.look.clone().add(c.pos.clone().sub(c.look).multiplyScalar(kW))}
  {const d=c.pos.distanceTo(c.look);scene.fog.near=Math.max(30,d*1.5);scene.fog.far=scene.fog.near+60}
  cam.position.copy(c.pos).add(V(smx*.7,-smy*.35,0).multiplyScalar(reduce?0:u*.9));
  cam.fov=c.fov;cam.updateProjectionMatrix();cam.lookAt(c.look);

  landMat.uniforms.uShift.value=-p*40;landMat.uniforms.uMouse.value.set(reduce?0:-smx,reduce?0:-smy);landMat.uniforms.uT.value=t;
  renderer.clear();renderer.render(bgScene,cam);renderer.render(scene,cam);

  /* HUD + overlays */
  /* H1, eyebrow and scroll hint fade in and out together, and fade out with the logo (p .002..02, as the prototype) */
  {const ho=INTRO.ui.v*(1-sm(.002,.02,p));const o=String(q3(ho));setS(heroBox,'opacity',o);if(hint){setS(hint,'opacity',o);setS(hint,'visibility',ho<.002?'hidden':'visible')}setS(E.hero,'visibility',ho<.002?'hidden':'visible')}
  if(pfill)setS(pfill,'transform','scaleX('+q3(p)+')');
  CARDS.forEach((el,k)=>{const f=sm(.6,1,focus[k]);setS(el,'opacity',String(q3(f)));setS(el,'transform','translate('+(LS?'0':'-50%')+','+q3((1-f)*14)+'px)');
    setS(el,'pointerEvents',f>.5?'auto':'none');
    if(f>.05&&!lastShown[k]){lastShown[k]=true;scramble(titles[k])}if(f<.01)lastShown[k]=false});
  const ao=aoV;setS(aboutBox,'opacity',String(q3(ao)));setS(aboutBox,'transform','translateY('+q3((1-ao)*20)+'px)');setS(aboutBox,'pointerEvents',ao>.5?'auto':'none');
  if(links){setS(links,'opacity',String(q3(lo)));if(links.inert!==(lo<.5))links.inert=lo<.5}
  if(ao>.3&&!aboutShown){aboutShown=true;scramble(aboutTitle)}if(ao<.01)aboutShown=false;
}

function tick(){frame()}

/* ---------- warm-up: compile every shader before it is needed, prepare particles while idle ---------- */
await yieldTask();
resize();await yieldTask();buildLand();
function warmUp(){try{parts.visible=true;rings.forEach(r=>r.visible=true);renderer.compile(scene,cam);renderer.compile(bgScene,cam);parts.visible=false;rings.forEach(r=>r.visible=false)}catch(e){}
  (window.requestIdleCallback||(f=>setTimeout(f,400)))(()=>prepParticles(),{timeout:2500})}

HTML.classList.add('bn-3d');
toTop();ScrollTrigger.refresh();measure();target=cur=progressAt(scrollY);
await yieldTask();warmUp();await yieldTask();
gsap.ticker.add(tick);
cv.classList.add('on');
window.__bn={get p(){return cur},get ready(){return partsReady},prepParticles};
return {playIntro};
}
})();
