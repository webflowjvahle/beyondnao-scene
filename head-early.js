/* beyondNAO: 3D-Layout schon vor dem ersten Paint setzen (kein Layout-Sprung) */
(function(){try{
if(/[?&]no3d\b/.test(location.search))return;
var c=document.createElement('canvas'),f=/[?&]force3d\b/.test(location.search),o={failIfMajorPerformanceCaveat:!f},g=c.getContext('webgl2',o)||c.getContext('webgl',o);if(!g)return;
var d=g.getExtension('WEBGL_debug_renderer_info'),r=d?String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)):'',x=g.getExtension('WEBGL_lose_context');if(x)x.loseContext();
if(!f&&/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r))return;
document.documentElement.classList.add('bn-3d');
var s=document.createElement('style');s.id='bn-pre';s.textContent=
'html.bn-3d .main{position:relative;z-index:1;height:850vh}'+
'html.bn-3d .hero{position:fixed;left:0;right:0;bottom:calc(clamp(6rem,15vh,9.375rem) - 6rem);z-index:2;pointer-events:none}'+
/* soft light glow behind hero text, about text and link carousel, as in the prototype */
'html.bn-3d .cc-hero-flow,html.bn-3d .cc-about-flow{position:relative}'+
'html.bn-3d .cc-hero-flow::before,html.bn-3d .cc-about-flow::before,html.bn-3d .scene-links::before{content:"";position:absolute;top:-60px;right:-90px;bottom:-60px;left:-90px;z-index:-1;pointer-events:none;background:radial-gradient(closest-side,rgba(245,245,245,.96) 55%,rgba(245,245,245,.75) 75%,rgba(245,245,245,0) 100%)}'+
'html.bn-3d #stations,html.bn-3d #about{height:0;min-height:0;padding:0;margin:0;overflow:visible}'+
'html.bn-3d [data-station]{position:fixed;left:50%;bottom:clamp(4.5rem,10vh,6rem);z-index:2;margin:0;width:min(68.75rem,calc(100vw - 2 * clamp(1.25rem,4vw,3.5rem)));opacity:0;transform:translate(-50%,0.875rem);pointer-events:none}'+
'html.bn-3d #about>*{position:fixed;left:0;right:0;bottom:9.375rem;padding-top:0!important;padding-bottom:0!important;z-index:2;opacity:0;pointer-events:none}'+
'html.bn-3d .hero,html.bn-3d #stations,html.bn-3d #about,html.bn-3d .footer-bar{background-image:none}'+
'html.bn-3d .footer-bar{position:fixed;left:0;right:0;bottom:0;pointer-events:none}'+
'@media (max-width:767px){html.bn-3d [data-station]{bottom:3.75rem}html.bn-3d #about>*{bottom:7rem}}'+
/* phone landscape: two columns (text left, scene right) */
'@media (orientation:landscape) and (max-height:500px){html.bn-3d .nav{padding-top:.75rem;padding-bottom:.75rem}html.bn-3d .cc-hero-flow{max-width:none}html.bn-3d .hero h1{font-size:2rem;white-space:nowrap}html.bn-3d .hero h1 br{display:none}html.bn-3d .cc-hero-flow::before,html.bn-3d .cc-hero-title::before{inset:-.75rem -3rem -1.5rem}html.bn-3d [data-station]{left:clamp(1.25rem,4vw,3.5rem);bottom:4rem;width:min(44vw,28rem);max-height:37vh;box-sizing:border-box;display:flex;flex-direction:column;gap:.5rem;padding:.875rem 1.25rem;transform:translate(0,.875rem)}html.bn-3d [data-station] .cc-station-head{padding-right:0;flex:none}html.bn-3d [data-station] .cc-station-body{flex:0 1 auto;min-height:0;display:block}html.bn-3d [data-station] .cc-station-body>*+*{margin-top:.5rem}html.bn-3d #about>*{left:clamp(1.25rem,4vw,3.5rem);right:auto;bottom:4rem;width:min(44vw,28rem);max-width:none;margin:0;padding-left:0!important;padding-right:0!important}html.bn-3d .cc-about-flow{align-items:flex-start;text-align:left;max-height:37vh}html.bn-3d .cc-about-flow>*{flex:none}html.bn-3d .cc-about-flow::before{display:none}html.bn-3d [data-station] .cc-station-body,html.bn-3d .cc-about-flow{flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:1rem;-webkit-mask-image:linear-gradient(#000 calc(100% - 1.5rem),transparent);mask-image:linear-gradient(#000 calc(100% - 1.5rem),transparent)}}';
document.head.appendChild(s)}catch(e){}})();
