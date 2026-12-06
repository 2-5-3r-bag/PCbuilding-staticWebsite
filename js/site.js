(function(){
'use strict';
var doc=document, root=doc.documentElement;
root.classList.add('js');
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var $=function(s,c){return (c||doc).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||doc).querySelectorAll(s))};
var page=(location.pathname.split('/').pop()||'').replace('.html','');

/* ---------- helpers ---------- */
function toast(msg){
  var w=$('.toast-wrap');
  if(!w){w=doc.createElement('div');w.className='toast-wrap';w.setAttribute('role','status');w.setAttribute('aria-live','polite');doc.body.appendChild(w)}
  var t=doc.createElement('div');t.className='toast';t.textContent=msg;w.appendChild(t);
  setTimeout(function(){t.classList.add('out');setTimeout(function(){t.remove()},320)},2400);
}
function fmt(n){return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')}
function countUp(el,to,suffix,dur){
  if(reduce){el.textContent=fmt(to)+(suffix||'');return}
  var t0=null;dur=dur||900;
  (function step(ts){
    if(!t0)t0=ts;var p=Math.min((ts-t0)/dur,1),e=1-Math.pow(1-p,3);
    el.textContent=fmt(to*e)+(suffix||'');
    if(p<1)requestAnimationFrame(step);
  })(performance.now?performance.now():0);
}
function reveal(els){
  if(!('IntersectionObserver' in window)||reduce){els.forEach(function(e){e.classList.add('in')});return}
  var io=new IntersectionObserver(function(en){
    en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}});
  },{threshold:.08,rootMargin:'0px 0px -30px 0px'});
  els.forEach(function(e,i){e.classList.add('reveal');e.style.setProperty('--d',Math.min(i%6,5)*60+'ms');io.observe(e)});
}

/* ---------- shared: progress bar, back-to-top, ripple ---------- */
var bar=doc.createElement('div');bar.className='scroll-progress';bar.setAttribute('aria-hidden','true');doc.body.appendChild(bar);
var top=doc.createElement('button');top.className='to-top';top.type='button';top.setAttribute('aria-label','Дээш очих');top.textContent='↑';doc.body.appendChild(top);
top.addEventListener('click',function(){window.scrollTo({top:0,behavior:reduce?'auto':'smooth'})});
var ticking=false;
function onScroll(){
  if(ticking)return;ticking=true;
  requestAnimationFrame(function(){
    var h=root.scrollHeight-window.innerHeight;
    bar.style.transform='scaleX('+(h>0?window.scrollY/h:0)+')';
    top.classList.toggle('show',window.scrollY>500);
    ticking=false;
  });
}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
doc.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('.buy-link,.cta,.mini-btn,.shop');
  if(!b||reduce)return;
  var r=b.getBoundingClientRect(),s=Math.max(r.width,r.height),d=doc.createElement('span');
  d.className='ripple';d.style.cssText='width:'+s+'px;height:'+s+'px;left:'+(e.clientX-r.left-s/2)+'px;top:'+(e.clientY-r.top-s/2)+'px';
  b.appendChild(d);setTimeout(function(){d.remove()},650);
});

/* ---------- scrollspy for tier side-nav (compare + store) ---------- */
function scrollspy(){
  var links=$$('.side-nav a[data-tier]');if(!links.length||!('IntersectionObserver' in window))return;
  var map={};links.forEach(function(a){map[a.getAttribute('data-tier')]=a});
  function set(id){links.forEach(function(a){a.classList.toggle('is-active',a.getAttribute('data-tier')===id)})}
  var io=new IntersectionObserver(function(en){
    en.forEach(function(x){if(x.isIntersecting&&map[x.target.id])set(x.target.id)});
  },{rootMargin:'-20% 0px -65% 0px'});
  $$('.side-sec').forEach(function(s){io.observe(s)});
  links.forEach(function(a){a.addEventListener('click',function(){
    var s=doc.getElementById(a.getAttribute('data-tier'));
    if(s){s.classList.remove('flash');void s.offsetWidth;s.classList.add('flash')}
    if(!reduce&&s){setTimeout(function(){},0)}
  })});
}

/* ---------- COMPARE ---------- */
function initCompare(){
  reveal($$('.side-intro,.tier-head,.sub-h,.winner,.cmp-table'));
  // animate bars from 0 when table is visible
  var bars=$$('.cmp-bar i');
  bars.forEach(function(i){i._w=i.style.width;if(!reduce)i.style.width='0%'});
  if('IntersectionObserver' in window&&!reduce){
    var io=new IntersectionObserver(function(en){
      en.forEach(function(x){if(x.isIntersecting){
        $$('.cmp-bar i',x.target).forEach(function(i,k){setTimeout(function(){i.style.width=i._w},k*25)});
        io.unobserve(x.target);
      }});
    },{threshold:.15});
    $$('.cmp-table').forEach(function(t){io.observe(t)});
  }else bars.forEach(function(i){i.style.width=i._w});
  // column highlight on hover / tap
  $$('.cmp-table').forEach(function(t){
    function hl(idx,on){$$('tr',t).forEach(function(r){var c=r.children[idx];if(c)c.classList.toggle('col-hl',on)})}
    t.addEventListener('mouseover',function(e){var c=e.target.closest('td,th');if(c&&c.cellIndex>0)hl(c.cellIndex,true)});
    t.addEventListener('mouseout',function(e){var c=e.target.closest('td,th');if(c&&c.cellIndex>0)hl(c.cellIndex,false)});
  });
  scrollspy();
}

/* ---------- STORE ---------- */
function initStore(){
  reveal($$('.panel.build,.side-sec>.tier-head,#pc-base'));
  scrollspy();
  // live per-build total, counted up
  $$('.panel.build').forEach(function(b){
    var sum=0;$$('.store-price',b).forEach(function(p){sum+=parseInt(p.firstChild.textContent.replace(/[^\d]/g,''),10)||0});
    var meta=$('.build-meta',b);
    if(meta&&sum){var s=doc.createElement('b');s.style.marginLeft='8px';meta.appendChild(doc.createTextNode(' Нийт: '));meta.appendChild(s);b._total=sum;s.textContent='0 ₮';b._tot=s}
  });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting&&x.target._tot){countUp(x.target._tot,x.target._total,' ₮',1000);io.unobserve(x.target)}})},{threshold:.3});
    $$('.panel.build').forEach(function(b){io.observe(b)});
  }else $$('.panel.build').forEach(function(b){if(b._tot)b._tot.textContent=fmt(b._total)+' ₮'});
  // search + shop filter toolbar
  var main=$('.side-main');if(!main)return;
  var bar=doc.createElement('div');bar.className='tools-bar';
  bar.innerHTML='<input class="input" type="search" placeholder="Эд анги хайх (жишээ: Ryzen, RTX, SSD)…" aria-label="Эд анги хайх"><span class="count" aria-live="polite"></span>';
  var shops=['all','amazon','newegg','aliexpress'],labels={all:'Бүх дэлгүүр',amazon:'Amazon',newegg:'Newegg',aliexpress:'AliExpress'};
  shops.forEach(function(s,i){var c=doc.createElement('button');c.type='button';c.className='ghost-btn fchip';c.dataset.shop=s;c.textContent=labels[s];c.setAttribute('aria-pressed',i===0?'true':'false');bar.appendChild(c)});
  main.insertBefore(bar,main.firstChild);
  var input=$('input',bar),count=$('.count',bar),shop='all',rows=$$('.store-row'),builds=$$('.panel.build');
  function apply(){
    var q=input.value.trim().toLowerCase(),n=0;
    rows.forEach(function(r){var ok=!q||r.textContent.toLowerCase().indexOf(q)>-1;r.style.display=ok?'':'none';if(ok)n++});
    builds.forEach(function(b){var vis=$$('.store-row',b).some(function(r){return r.style.display!=='none'});b.style.display=vis?'':'none'});
    $$('.shop').forEach(function(a){a.style.display=(shop==='all'||a.dataset.shop===shop)?'':'none'});
    count.textContent=n+' эд анги';
  }
  var tmr;input.addEventListener('input',function(){clearTimeout(tmr);tmr=setTimeout(apply,120)});
  $$('.fchip',bar).forEach(function(c){c.addEventListener('click',function(){
    shop=c.dataset.shop;$$('.fchip',bar).forEach(function(x){x.setAttribute('aria-pressed',x===c?'true':'false');x.style.borderColor=x===c?'var(--accent)':''});apply();
  })});
  apply();
  // copy build link
  builds.forEach(function(b){
    var h=$('.build-head',b),btn=doc.createElement('button');btn.type='button';btn.className='ghost-btn';btn.textContent='🔗';btn.title='Холбоос хуулах';btn.setAttribute('aria-label','Холбоос хуулах');
    btn.addEventListener('click',function(){
      var url=location.href.split('#')[0]+'#'+b.id;
      (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(function(){toast('Холбоос хуулагдлаа ✓')},function(){toast(url)});
    });
    h&&h.insertBefore(btn,$('.pill',h));
  });
  if(location.hash){var t=doc.getElementById(location.hash.slice(1));if(t&&t.classList.contains('build')){t.classList.remove('reveal');t.classList.add('in');t.classList.add('flash')}}
}

/* ---------- BUDGET ---------- */
function initBudget(){
  var saved={};try{saved=JSON.parse(localStorage.getItem('pc-fav')||'{}')}catch(e){}
  function persist(){try{localStorage.setItem('pc-fav',JSON.stringify(saved))}catch(e){}}
  // totals count-up + reveal when a panel becomes visible
  $$('.bud-total b').forEach(function(b){b._v=parseInt(b.textContent.replace(/[^\d]/g,''),10)||0});
  function play(){
    $$('.tab-panel').forEach(function(p){
      if(p.offsetParent===null)return;
      if(p.querySelector('.tab-panel')&&p.querySelector('.tabs'))return;
      p.classList.remove('pop');void p.offsetWidth;p.classList.add('pop');
      $$('.bud-total b',p).forEach(function(b){countUp(b,b._v,' ₮',800)});
    });
  }
  $$('.tabs>input[type=radio]').forEach(function(r){r.addEventListener('change',function(){requestAnimationFrame(play)})});
  $$('.budget-side-nav label').forEach(function(l){l.addEventListener('click',function(){setTimeout(play,30)})});
  play();
  // favourite hearts
  $$('.bud-card').forEach(function(c){
    var h=$('h4',c);if(!h)return;var id=h.textContent+'|'+($('.bud-total b',c)||{}).textContent;
    var btn=doc.createElement('button');btn.type='button';btn.className='fav-btn';btn.textContent='♥';btn.setAttribute('aria-label','Хадгалах');
    btn.setAttribute('aria-pressed',saved[id]?'true':'false');
    btn.addEventListener('click',function(){
      var on=btn.getAttribute('aria-pressed')!=='true';btn.setAttribute('aria-pressed',on);
      if(on)saved[id]=1;else delete saved[id];persist();updateBadge();
      toast(on?'Хадгаллаа: '+h.textContent:'Хадгалснаас хаслаа');
    });
    c.appendChild(btn);
  });
  // live badge
  var badge=doc.createElement('div');badge.className='tools-bar';badge.innerHTML='<span class="count"></span><button type="button" class="ghost-btn">Хадгалсан угсралтыг цэвэрлэх</button>';
  var main=$('.budget-main');main&&main.insertBefore(badge,main.firstChild);
  function updateBadge(){var n=Object.keys(saved).length;$('.count',badge).textContent='♥ Хадгалсан: '+n;$('button',badge).style.display=n?'':'none'}
  $('button',badge).addEventListener('click',function(){saved={};persist();$$('.fav-btn').forEach(function(b){b.setAttribute('aria-pressed','false')});updateBadge();toast('Цэвэрлэгдлээ')});
  updateBadge();
  // reveal + highlight cards when scrolled
  reveal($$('.tool-head'));
}

/* ---------- boot ---------- */
function boot(){
  ({compare:initCompare,store:initStore,budget:initBudget}[page]||function(){})();
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot);else boot();
})();
