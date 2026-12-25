/* Menu that shows where you are. One solid mark, moves once on click, follows the scroll, none before the first section. */
(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-nav]').forEach(function(nav){
    var links=[].slice.call(nav.querySelectorAll('a[href^="#"]')),mark=nav.querySelector('.mark'),cur=-2,lock=0,label=document.querySelector('[data-nav-label]');
    var secs=links.map(function(a){return document.querySelector(a.getAttribute('href'))});
    function place(){var a=links[cur];if(!a){mark.style.opacity=0;return}
      if(mark.style.opacity!=='1'){mark.style.transition='none'}
      mark.style.transform='translate('+a.offsetLeft+'px,'+a.offsetTop+'px)';mark.style.width=a.offsetWidth+'px';mark.style.height=a.offsetHeight+'px';mark.style.opacity=1;mark.offsetWidth;mark.style.transition=''}
    function set(i){if(i===cur)return;cur=i;links.forEach(function(a,k){if(k===i)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});if(label)label.textContent=i<0?label.dataset.navLabel:links[i].textContent;place()}
    function find(){var y=innerHeight*.42,r=-1;secs.forEach(function(s,i){if(s.getBoundingClientRect().top<=y)r=i});if(scrollY+innerHeight>=document.documentElement.scrollHeight-4)r=secs.length-1;return r}
    var last=0;function onScroll(){last=Date.now();if(!lock)set(find())}
    addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',function(){onScroll();place()});
    ['wheel','touchstart','keydown'].forEach(function(e){addEventListener(e,function(ev){if(ev.type!=='keydown'||/Arrow|Page|Home|End| /.test(ev.key))lock=0},{passive:true})});
    links.forEach(function(a,i){a.addEventListener('click',function(e){e.preventDefault();var s=secs[i],box=nav.closest('details,[data-sheet]');lock=i+1;set(i);if(box&&box.tagName==='DETAILS'&&matchMedia('(max-width:820px)').matches)box.open=false;
      s.scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'start'});s.setAttribute('tabindex','-1');s.focus({preventScroll:true});history.replaceState(null,'',a.getAttribute('href'));last=Date.now();
      (function w(){if(!lock)return;var q=Date.now()-last,there=Math.abs(s.getBoundingClientRect().top)<90||scrollY+innerHeight>=document.documentElement.scrollHeight-4;if(q>(there?160:900)){lock=0;return}setTimeout(w,60)})()})});
    document.fonts.ready.then(function(){place();onScroll()});onScroll();
    new ResizeObserver(place).observe(nav);new ResizeObserver(onScroll).observe(document.body);
  });
})();
