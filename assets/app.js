(function(){
'use strict';
var M=window.GM_META, L=M.labels;
var inItem=location.pathname.indexOf('/item/')>-1;
var BASE=inItem?'../':'';
function kstToday(){var d=new Date(Date.now()+9*3600*1000);return d.toISOString().slice(0,10)}
var TODAY=M.today||kstToday();
function dn(s){var p=s.split('-');return Math.round(Date.UTC(+p[0],+p[1]-1,+p[2])/86400000)}
var T=dn(TODAY);
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function diff(dl){return dn(dl)-T}
function isExpired(it){return it.st==='closed'||(it.dl!=null&&diff(it.dl)<0)}
function ddayText(it){
  if(it.dl==null)return it.rl?'상시':'—';
  var d=diff(it.dl); return d===0?'D-day':d>0?'D-'+d:'D+'+(-d)+' 마감';
}
function ddayCls(it){
  if(it.dl==null||isExpired(it))return 'muted';
  var d=diff(it.dl); return d<=7?'hot':d<=21?'soon':'';
}
function typeLabel(k){return L.type[k]||k}
function opt(sel,pairs){pairs.forEach(function(p){var o=document.createElement('option');o.value=p[0];o.textContent=p[1];sel.appendChild(o)})}
var regionPairs=Object.keys(L.region).map(function(k){return [k,L.region[k]]});
var fieldPairs=Object.keys(L.field).filter(function(k){return k!=='mixed'}).map(function(k){return [k,L.field[k]]});
var typeOrder=['contest','residency','grant','rental','exhibition','education','other'];

/* ---------- card ---------- */
function card(it){
  var ex=isExpired(it), b='<span class="badge type">'+esc(typeLabel(it.ty))+'</span>';
  if(it.st==='draft')b+='<span class="badge draft">검증 전</span>';
  if(it.st==='closed')b+='<span class="badge closed">마감</span>';
  else if(ex)b+='<span class="badge closed">마감</span>';
  if(!it.rg.length)b+='<span class="badge need">지역 확인 필요</span>';
  if(it.dl==null&&!ex)b+='<span class="badge need">마감일 확인 필요</span>';
  if(it.stale&&it.st!=='closed')b+='<span class="badge need">수집 확인 필요</span>';
  var meta='';
  if(it.rg.length)meta+='<span><i>지역</i>'+esc(it.rg.map(function(k){return L.region[k]}).join(', '))+'</span>';
  var fd=it.fd.filter(function(k){return k!=='mixed'});
  if(fd.length)meta+='<span><i>장르</i>'+esc(fd.slice(0,3).map(function(k){return L.field[k]}).join(', ')+(fd.length>3?' 외 '+(fd.length-3):''))+'</span>';
  else if(it.fd.indexOf('mixed')>-1)meta+='<span><i>장르</i>복합·장르 무관</span>';
  var dt=it.dl?it.dl+' 마감':(it.rl?'상시 모집 · 마감일 확인 필요':'마감일 확인 필요');
  return '<article class="card'+(ex?' expired':'')+'"><a class="card-hit" href="'+BASE+'item/'+it.id+'.html"><div class="card-main"><div class="badges">'+b+'</div><h3>'+esc(it.t)+'</h3>'+
    (it.o?'<p class="org">'+esc(it.o)+'</p>':'')+(meta?'<p class="meta">'+meta+'</p>':'')+'</div>'+
    '<div class="card-dl"><div class="dday '+ddayCls(it)+'">'+esc(ddayText(it))+'</div><div class="date">'+esc(dt)+'</div></div></a>'+
    '<div class="card-src">'+(it.u?'<a class="src-link" href="'+esc(it.u)+'" target="_blank" rel="noopener noreferrer">원문 공고 보기 ↗</a>':'')+'</div></article>';
}
function byDeadline(a,b){
  var x=a.dl||'9999-99-99',y=b.dl||'9999-99-99';
  return x<y?-1:x>y?1:a.t.localeCompare(b.t,'ko');
}
var ITEMS=window.GM_ITEMS||[];

/* ---------- home ---------- */
function home(){
  var live=ITEMS.filter(function(i){return !isExpired(i)});
  var week=live.filter(function(i){return i.dl&&diff(i.dl)<=7});
  var orgs={};live.forEach(function(i){if(i.o)orgs[i.o]=1});
  var drafts=live.filter(function(i){return i.st==='draft'}).length;
  var need=live.filter(function(i){return i.stale}).length;
  document.getElementById('stats').innerHTML=
   '<div class="stat"><div class="n">'+live.length+'<small>건</small></div><div class="l">지금 지원할 수 있는 공고'+(M.showDrafts?'<span class="s">검증 전 '+drafts+'건 포함</span>':'')+'</div></div>'+
   '<div class="stat hot"><div class="n">'+week.length+'<small>건</small></div><div class="l">이번 주(7일 안) 마감<span class="s">기준일 '+esc(TODAY)+'</span></div></div>'+
   '<div class="stat"><div class="n">'+Object.keys(orgs).length+'<small>곳</small></div><div class="l">공고를 낸 기관'+(need?'<span class="s">수집 확인 필요 '+need+'건</span>':'')+'</div></div>';
  var cnt={};live.forEach(function(i){cnt[i.ty]=(cnt[i.ty]||0)+1});
  document.getElementById('type-chips').innerHTML=typeOrder.filter(function(k){return cnt[k]}).map(function(k){
    return '<a class="chip" href="search.html?type='+k+'">'+esc(typeLabel(k))+' <b>'+cnt[k]+'</b></a>'}).join('');
  var soon=live.filter(function(i){return i.dl}).sort(byDeadline).slice(0,6);
  document.getElementById('soon').innerHTML=soon.map(card).join('')||'<div class="empty">곧 마감되는 공고가 없어요.</div>';
  opt(document.getElementById('q-region'),regionPairs);opt(document.getElementById('q-genre'),fieldPairs);
}

/* ---------- search ---------- */
function search(){
  var els={q:'f-q',region:'f-region',genre:'f-genre',type:'f-type',applicant:'f-applicant'};
  var $=function(id){return document.getElementById(id)};
  opt($('f-region'),regionPairs);opt($('f-genre'),fieldPairs);
  opt($('f-type'),typeOrder.map(function(k){return [k,typeLabel(k)]}));
  opt($('f-applicant'),Object.keys(L.applicant).map(function(k){return [k,L.applicant[k]]}));
  var st={q:'',region:'',genre:'',type:'',applicant:'',dl:'',past:false,n:30};
  var qs=new URLSearchParams(location.search);
  ['q','region','genre','type','applicant','dl'].forEach(function(k){if(qs.get(k))st[k]=qs.get(k)});
  if(qs.get('past')==='1')st.past=true;
  function sync(){
    Object.keys(els).forEach(function(k){$(els[k]).value=st[k]});
    document.querySelectorAll('input[name=dl]').forEach(function(r){r.checked=(r.value===st.dl)});
    $('f-past').checked=st.past;
  }
  function url(){var p=new URLSearchParams();['q','region','genre','type','applicant','dl'].forEach(function(k){if(st[k])p.set(k,st[k])});if(st.past)p.set('past','1');var s=p.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:''))}
  var now=new Date(T*86400000), monthEnd=Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,0)/86400000;
  function tierOf(it){
    var tier=0;
    if(!st.past&&isExpired(it))return -1;
    if(st.q){var hay=(it.t+' '+(it.o||'')+' '+(it.sm||'')+' '+typeLabel(it.ty)+' '+it.rg.map(function(k){return L.region[k]}).join(' ')).toLowerCase();
      var toks=st.q.toLowerCase().split(/\s+/).filter(Boolean);
      for(var i=0;i<toks.length;i++)if(hay.indexOf(toks[i])<0)return -1}
    if(st.type&&it.ty!==st.type)return -1;
    if(st.region){if(!it.rg.length)tier=Math.max(tier,2);else if(it.rg.indexOf(st.region)<0)return -1}
    if(st.genre){
      if(!it.fd.length)tier=Math.max(tier,2);
      else if(it.fd.indexOf(st.genre)>-1);
      else if(it.fd.indexOf('mixed')>-1)tier=Math.max(tier,1);
      else return -1}
    if(st.applicant){if(!it.ap.length)tier=Math.max(tier,2);else if(it.ap.indexOf(st.applicant)<0)return -1}
    if(st.dl){
      if(it.dl==null)tier=Math.max(tier,2);
      else{var d=diff(it.dl);if(d<0)return -1;if(st.dl==='week'&&d>7)return -1;if(st.dl==='month'&&dn(it.dl)>monthEnd)return -1}}
    return tier;
  }
  function render(){
    var rows=[];ITEMS.forEach(function(it){var t=tierOf(it);if(t>=0)rows.push({it:it,t:t,x:isExpired(it)?1:0})});
    rows.sort(function(a,b){
      if(a.x!==b.x)return a.x-b.x;
      if(a.x&&b.x){return byDeadline(b.it,a.it)}
      if(a.t!==b.t)return a.t-b.t;
      return byDeadline(a.it,b.it)});
    var active=st.q||st.region||st.genre||st.type||st.applicant||st.dl;
    var liveN=rows.filter(function(r){return !r.x}).length;
    $('result-sub').textContent=liveN+'건'+(st.past&&rows.length>liveN?' + 마감 '+(rows.length-liveN)+'건':'')+' · 마감 임박순 · 기준일 '+TODAY;
    var html='',last='';
    rows.slice(0,st.n).forEach(function(r){
      var g=r.x?'past':(r.t>0&&active?'chk':'ok');
      if(g!==last){
        if(g==='chk')html+='<div class="group-h">원문 확인이 필요한 공고 <small>이 조건의 값이 비어 있거나 ‘장르 무관’으로만 표기돼 있어요</small></div>';
        if(g==='past')html+='<div class="group-h past">마감된 공고</div>';
        last=g}
      html+=card(r.it)});
    $('list').innerHTML=html||'<div class="empty">조건에 맞는 공고가 없어요.<br>조건을 줄이거나 ‘마감된 공고 포함’을 켜 보세요.</div>';
    $('more').hidden=rows.length<=st.n;
    $('more').textContent='더 보기 ('+(rows.length-st.n)+'건 남음)';
    // chips
    var ch=[];
    if(st.q)ch.push(['q','“'+st.q+'”']);
    if(st.region)ch.push(['region',L.region[st.region]]);
    if(st.genre)ch.push(['genre',L.field[st.genre]]);
    if(st.type)ch.push(['type',typeLabel(st.type)]);
    if(st.applicant)ch.push(['applicant',L.applicant[st.applicant]]);
    if(st.dl)ch.push(['dl',st.dl==='week'?'이번 주 마감':'이번 달 마감']);
    $('active').innerHTML=ch.map(function(c){return '<span class="achip">'+esc(c[1])+'<button type="button" data-k="'+c[0]+'" aria-label="필터 해제">×</button></span>'}).join('');
    $('f-toggle').textContent=(document.getElementById('filters').classList.contains('open')?'필터 닫기':'필터 열기')+(ch.length?' ('+ch.length+')':'');
    url();
  }
  sync();render();
  Object.keys(els).forEach(function(k){var e=$(els[k]);e.addEventListener(k==='q'?'input':'change',function(){st[k]=e.value.trim();st.n=30;render()})});
  document.querySelectorAll('input[name=dl]').forEach(function(r){r.addEventListener('change',function(){if(r.checked){st.dl=r.value;st.n=30;render()}})});
  $('f-past').addEventListener('change',function(){st.past=this.checked;st.n=30;render()});
  $('f-reset').addEventListener('click',function(){st={q:'',region:'',genre:'',type:'',applicant:'',dl:'',past:false,n:30};sync();render()});
  $('more').addEventListener('click',function(){st.n+=30;render()});
  $('active').addEventListener('click',function(e){var k=e.target.getAttribute&&e.target.getAttribute('data-k');if(k){st[k]='';sync();render()}});
  $('f-toggle').addEventListener('click',function(){var f=$('filters');var o=f.classList.toggle('open');this.setAttribute('aria-expanded',o);render()});
}

/* ---------- detail ---------- */
function detail(){
  var a=document.querySelector('.detail');if(!a)return;
  var dl=a.getAttribute('data-dl'),stt=a.getAttribute('data-st'),rl=a.getAttribute('data-rl')==='1';
  var it={dl:dl||null,st:stt,rl:rl};
  var el=document.getElementById('dday');
  if(isExpired(it)&&stt!=='closed'){
    var bd=document.getElementById('d-badges');
    if(bd&&!bd.querySelector('.badge.closed')){var sp=document.createElement('span');sp.className='badge closed';sp.textContent='마감';bd.appendChild(sp)}
    a.classList.add('is-closed');
  }
  el.textContent=ddayText(it);el.className='dday-big '+(ddayCls(it)==='hot'?'hot':'');
  var b=document.getElementById('back');
  b.addEventListener('click',function(e){if(document.referrer&&document.referrer.indexOf('search.html')>-1){e.preventDefault();history.back()}});
}
var page=document.body.querySelector('#stats')?'home':document.getElementById('filters')?'search':'detail';
if(page==='home')home();else if(page==='search')search();else detail();
})();
