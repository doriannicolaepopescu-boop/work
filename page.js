/* Films are fetched whole and played from memory. iPhone refuses a film from a host that answers a Range request with the whole file, as some hosts do. Until a film is ready, or if it never comes, its still picture stays. */
window.FILMS=(function(){
  var all=new Map(),max=(matchMedia('(pointer:coarse)').matches?6:12)*1048576;
  function far(v){var r=v.getBoundingClientRect();return Math.max(0,r.top-innerHeight,-r.bottom)}
  function drop(v){var f=all.get(v);if(!f)return;all.delete(v);clearTimeout(f.wait);if(f.ctl)f.ctl.abort();if(f.obj){v.pause();v.classList.remove('on');v.removeAttribute('src');v.load();setTimeout(function(){URL.revokeObjectURL(f.obj)},1000)}} // Safari may still be opening the film: let go a moment later
  // true when a download has started now; after three failures it waits until the film has been far away
  function get(v,url,done){
    var f=all.get(v);if(f&&f.url!==url){drop(v);f=null}
    if(!f)all.set(v,f={url:url,n:0});if(f.obj||f.ctl||f.wait||f.n>2)return false;
    var c=f.ctl=new AbortController();
    fetch(url,{signal:c.signal}).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){
      if(f.ctl!==c||all.get(v)!==f)return;f.ctl=null;f.size=b.size;f.obj=URL.createObjectURL(b.type==='video/mp4'?b:new Blob([b],{type:'video/mp4'}));
      v.onerror=function(){if(all.get(v)===f&&f.obj&&v.error){drop(v);all.set(v,{url:url,n:3})}};v.src=f.obj;tidy();done()
    }).catch(function(){if(all.get(v)!==f||f.ctl!==c)return;f.ctl=null;f.n++;f.wait=setTimeout(function(){f.wait=0;done()},2000*f.n)});
    return true}
  // stop downloads that are no longer near; above the limit, let go of the films that are farthest away
  function tidy(){var sum=0,L=[];all.forEach(function(f,v){var d=far(v);if(d>innerHeight*1.5&&!f.obj)return drop(v);if(f.obj){sum+=f.size;L.push([d,v,f.size])}});
    L.sort(function(a,b){return b[0]-a[0]}).forEach(function(x){if(sum>max&&x[0]>innerHeight*1.5){sum-=x[2];drop(x[1])}})}
  function busy(){var n=0;all.forEach(function(f){if(f.ctl)n++});return n}
  return {get:get,drop:drop,tidy:tidy,busy:busy,far:far}
})();
/* Film first, live letters second. Without WebGL, on weak phones, with reduced motion or without this script, the picture stays and every text and link works. */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var Q=new URLSearchParams(location.search),mq=matchMedia('(prefers-reduced-motion: reduce)'),film=$('.film'),video=null,live=null,loading=false,L=null;
  var still=mq.matches;
  var F={wide:{size:[1920,1280],keepX:.945,keepY:[.12,.97],up:.46,low:.795,top:.216},tall:{size:[1080,2400],keepX:.955,keepY:[.14,.896],up:.5,low:.61,top:.2}};
  var RO=document.documentElement.lang==='ro',W=RO?{stop:'Pauză',go:'Pornește',s:'Sunet: ',on:'pornit',off:'oprit'}:{stop:'Pause motion',go:'Play motion',s:'Sound: ',on:'on',off:'off'};
  var P=window.PAGE={again:function(){watch()},on:!mq.matches,pins:{},lost:function(){live=null;document.body.classList.remove('live')},live:function(){document.body.classList.add('live')},
    clock:function(){return ((video&&!video.paused?video.currentTime:0)+.8)%8},
    progress:function(n){var s=P.pins[n].parentNode,r=s.getBoundingClientRect(),d=r.height-innerHeight;return d>0?Math.max(0,Math.min(1,-r.top/d)):0}};
  $$('[data-scene]').forEach(function(e){P.pins[e.dataset.scene]=e});
  function tall(){return innerWidth/innerHeight<.8}
  // the film sits exactly where the live camera will look
  function fit(){$$('.work .pin').forEach(function(p){p.style.setProperty('--cap',$('.strip',p).offsetHeight+22+'px')});['home','end'].forEach(place)}
  function place(k){var pin=P.pins[k],film=pin&&$('.film',pin);if(!film)return;var f=F[tall()?'tall':'wide'],w=pin.clientWidth,h=pin.clientHeight,W=f.size[0],H=f.size[1],st=$('.strip',pin).offsetTop-6,M=$('.menu'),mt=w>820?M.offsetTop+M.offsetHeight:0,s=Math.max(w/W,h/H);s=Math.min(s,w/(W*f.keepX));s=Math.min(s,h/(H*(f.keepY[1]-f.keepY[0])),(st-mt-12)/(H*(f.low-f.top)));var y=(h-H*s)*(k==='end'&&f===F.tall?0:f.up);y=Math.max(Math.min(y,st-f.low*H*s-6),mt+6-f.top*H*s);film.className='film set';film.style.cssText='left:'+(w-W*s)/2+'px;top:'+y+'px;width:'+W*s+'px;height:'+H*s+'px'}
  fit();document.fonts&&document.fonts.ready.then(function(){fit();live&&live.resize()});
  function roll(){if(video||!P.on)return;video=document.createElement('video');video.muted=true;video.loop=true;video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('aria-hidden','true');video.addEventListener('playing',function(){video.classList.add('on')});film.appendChild(video);start()}
  function start(){if(!video||!P.on||live||!seen.has(P.pins.home))return;FILMS.get(video,'film/loop-'+(tall()?'tall':'wide')+'.mp4',start);if(video.src&&video.paused){var p=video.play();if(p)p.catch(function(){})}}
  // what can run the live scene?
  function able(){if(Q.has('film'))return false;try{var c=document.createElement('canvas'),g=c.getContext('webgl2');if(!g)return false;var x=g.getExtension('WEBGL_debug_renderer_info'),n=x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context').loseContext();if(/swiftshader|llvmpipe|software/i.test(n)&&!Q.has('force'))return false}catch(e){return false}
    var c=navigator.connection;if(c&&(c.saveData||/2g/.test(c.effectiveType||'')))return false;return !(navigator.deviceMemory&&navigator.deviceMemory<3)}
  if(!still&&innerHeight>500&&able())document.documentElement.classList.add('deep');
  var deep=document.documentElement.classList.contains('deep');
  P.low=Q.has('low')||matchMedia('(pointer:coarse)').matches;
  var got={};P.script=script;function script(u){return got[u]=got[u]||new Promise(function(ok,no){var s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
  function load(){if(loading||!P.on||!able())return;loading=true;script('data-letters.js');script('data-physics.js');script('data-'+(tall()?'tall':'wide')+'.js');script('live.js').then(function(){return LIVE.start(P)}).then(function(a){live=a;if(video){if(!video.src)FILMS.drop(video);setTimeout(function(){video.pause()},700)};watch();paint()}).catch(function(e){console.warn('3D scene not started',e);P.lost()})}
  var seen=new Set();
  function watch(){if(!live)return;var n=null;['home','work','end'].forEach(function(k){if(P.pins[k]&&seen.has(P.pins[k])){var r=P.pins[k].getBoundingClientRect();if(!n||Math.abs(r.top)<Math.abs(P.pins[n].getBoundingClientRect().top))n=k}});if(n)live.enter(n);live.run(!!n&&!document.hidden)}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?seen.add(e.target):seen.delete(e.target)});watch();if(video&&!live)P.on&&seen.has(P.pins.home)?start():video.pause()},{rootMargin:'-2px 0px'});Object.keys(P.pins).forEach(function(k){io.observe(P.pins[k])});
  document.addEventListener('visibilitychange',watch);addEventListener('scroll',watch,{passive:true});
  function paint(){$$('[data-motion]').forEach(function(b){b.textContent=P.on?W.stop:W.go});$$('.play').forEach(function(p){p.hidden=false});$$('[data-shove],[data-sound]').forEach(function(b){b.hidden=!live});$$('[data-sound]').forEach(function(b){b.textContent=W.s+(P.sound?W.on:W.off);b.setAttribute('aria-checked',P.sound?'true':'false')})}
  $$('[data-motion]').forEach(function(b){b.addEventListener('click',function(){P.on=!P.on;paint();if(P.on){roll();start();load()}else if(video)video.pause();play()})});
  $$('[data-shove]').forEach(function(b){b.addEventListener('click',function(){live&&live.shove()})});
  $$('[data-sound]').forEach(function(b){b.addEventListener('click',function(){P.sound=!P.sound;live&&live.sound(P.sound);paint()})});
  paint();
  // every clip loads only when it is near, plays while it is on screen, and stops with the same button as everything else
  var clips=$$('video[data-src]'),near=new Set(),soon=new Set(),thrift=(navigator.connection||{}).saveData,small=Math.min(innerWidth,innerHeight)<=600;
  function name(v){return small&&/films\/(?!superchain)|studio/.test(v.dataset.src)?v.dataset.src.replace('.mp4','-s.mp4'):v.dataset.src}
  function play(){FILMS.tidy();clips.forEach(function(v){if(near.has(v)&&P.on&&!document.hidden){FILMS.get(v,name(v),play);if(v.src&&v.paused){var p=v.play();if(p)p.catch(function(){})}}else if(!v.paused)v.pause()});
    // one screen ahead, one at a time, and only when nothing else is loading
    if(P.on&&!document.hidden&&!thrift&&!FILMS.busy())Array.from(soon).sort(function(a,b){return FILMS.far(a)-FILMS.far(b)}).some(function(v){return !v.src&&FILMS.get(v,name(v),play)})}
  var sio=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?soon.add(e.target):soon.delete(e.target)});play()},{rootMargin:'100% 0px'});
  var cio=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?near.add(e.target):near.delete(e.target)});play()},{rootMargin:'12% 0px'});clips.forEach(function(v){cio.observe(v);sio.observe(v)});document.addEventListener('visibilitychange',play);
  // these two begin with their clear picture when the visitor arrives, not in the dark part
  var fresh=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&e.target.readyState)e.target.currentTime=0})},{threshold:.6});$$('.door video,.light video').forEach(function(v){fresh.observe(v)});
  var strip=$('.strip',P.pins.home);
  function fade(){if(still)return;var p=P.progress('home'),o=Math.max(0,1-p/.09);P.pins.home.classList.toggle('dark',!!live&&p>.7);strip.style.opacity=o;strip.style.pointerEvents=o<.3?'none':''}
  // faded, not hidden: Shift+Tab and screen readers still find it, and focus brings the first view back
  strip.addEventListener('focusin',function(){if(!still&&P.progress('home')>.02)scrollTo({top:0,behavior:'instant'})});
  // the sets move with the scroll: 0 when a section comes in, 1 when it leaves; the tall ones count while they stand still
  var sets=$$('.w'),bend=$('#bend');
  function part(){if(still)return;if(P.pins.work)P.pins.work.style.setProperty('--p',P.progress('work').toFixed(4));if(!deep)return;
    sets.forEach(function(e){var r=e.getBoundingClientRect(),h=innerHeight;if(r.top>h||r.bottom<0)return;var d=r.height-h,p=e.classList.contains('long')?(d>0?-r.top/d:0):(h-r.top)/(h+r.height);p=Math.max(0,Math.min(1,p));e.style.setProperty('--p',p.toFixed(4));
      if(bend&&e.contains(bend)){var k=(p-.5)*2;bend.setAttribute('d','M30 '+(330+50*k)+'C420 '+(390-90*k)+' 860 '+(50-60*k)+' 1420 '+(230+60*k));$('#bend1').setAttribute('d','M6 '+(120-28*k)+'C110 '+(40+110*k)+' 240 '+(160-110*k)+' 384 '+(80+30*k));$('#bend2').setAttribute('d','M70 '+(250-28*k)+'C160 '+(175+105*k)+' 270 '+(290-105*k)+' 384 '+(205+30*k))}})}
  addEventListener('scroll',function(){fade();part()},{passive:true});fade();part();
  var lw=innerWidth,lh=innerHeight,parts=$$('main>section,.base'),at=null,hold=0,tick=0;
  // turning the phone changes every height on the page: remember the section and the moment in it, and return there
  function note(){if(hold||innerWidth!==lw||innerHeight!==lh&&!P.low)return;at=null;parts.forEach(function(e){var r=e.getBoundingClientRect(),d=Math.max(0,r.height-innerHeight);if(r.top<=1)at={e:e,p:d?Math.min(1,-r.top/d):0,past:Math.max(0,-r.top-d)/innerHeight}})}
  function back(){if(!at||scrollY<2&&at.e===parts[0]&&!at.p)return;var r=at.e.getBoundingClientRect(),d=Math.max(0,r.height-innerHeight);scrollTo({top:scrollY+r.top+d*at.p+at.past*innerHeight,behavior:'instant'})}
  // some browsers move the page once more just after a turn: keep the place until the page is quiet, or until the visitor scrolls
  function settle(){hold=1;back();clearInterval(tick);var n=0;tick=setInterval(function(){if(!hold)return clearInterval(tick);back();if(++n>7)free()},60)}
  function free(){if(!hold)return;hold=0;clearInterval(tick);note()}
  ['wheel','touchstart','keydown','pointerdown'].forEach(function(e){addEventListener(e,free,{passive:true,capture:true})});
  addEventListener('scroll',note,{passive:true});note();
  addEventListener('resize',function(){
    // same size as before: the browser went through another size without telling, and may have cut the scroll on the way. At the top there is nothing to bring back: at phone size this can come while the page loads, and holding the page there undid the first scroll and stopped its film
    if(innerWidth===lw&&innerHeight===lh){if(at&&(at.e!==parts[0]||at.p))settle();return}
    if(innerWidth===lw&&Math.abs(innerHeight-lh)<120&&P.low)return;var turned=innerWidth!==lw,small=lw<=820,was=F[lw/lh<.8?'tall':'wide'];lw=innerWidth;lh=innerHeight;if(small!==(lw<=820))$('.menu').open=lw>820;fit();if(turned)settle();else note();
    if(video&&!live&&was!==F[tall()?'tall':'wide']){FILMS.drop(video);start()}
    live&&live.resize()});
  if(lw<=820)$('.menu').open=false;
  if(P.on){roll();addEventListener('load',function(){(window.requestIdleCallback||setTimeout)(load)})}
})();
