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
/* 보안: 데이터에서 온 주소는 http/https만 링크로 쓴다(javascript: 등 차단). innerHTML에 들어가는 문자열은 모두 esc()를 거치거나 코드에 박힌 고정 문자열이다. */
function safeUrl(u){return (typeof u==='string'&&/^https?:\/\//i.test(u.trim())&&!/[\x00-\x1f<>"\`\\]/.test(u))?u.trim():''}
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
var UNK_LABEL={who:'신청 형태 확인 필요',genre:'장르 확인 필요',ben:'혜택 확인 필요',fee:'출품료 확인 필요',age:'나이 확인 필요',career:'경력 확인 필요'};
function card(it,unk){
  var ex=isExpired(it), b='<span class="badge type">'+esc(typeLabel(it.ty))+'</span>';
  if(it.st==='draft')b+='<span class="badge draft">검증 전</span>';
  if(it.st==='closed')b+='<span class="badge closed">마감</span>';
  else if(ex)b+='<span class="badge closed">마감</span>';
  if(!it.rg.length&&!it.rn)b+='<span class="badge need">지역 확인 필요</span>';
  else if(!it.rg.length&&it.rn)b+='<span class="badge ok">지역 제한 없음</span>';
  if(it.dl==null&&!ex){if(it.rl)b+='<span class="badge ok">상시 모집</span>';else b+='<span class="badge need">마감일 확인 필요</span>'}
  if(it.stale&&it.st!=='closed')b+='<span class="badge need">수집 확인 필요</span>';
  (Array.isArray(unk)?unk:[]).forEach(function(k){if(UNK_LABEL[k])b+='<span class="badge need">'+UNK_LABEL[k]+'</span>'});
  var meta='';
  if(it.rg.length)meta+='<span><i>지역</i>'+esc(it.rg.map(function(k){return L.region[k]}).join(', '))+'</span>';
  else if(it.rn)meta+='<span><i>지역</i>제한 없음</span>';
  var fd=it.fd.filter(function(k){return k!=='mixed'});
  if(fd.length)meta+='<span><i>장르</i>'+esc(fd.slice(0,3).map(function(k){return L.field[k]}).join(', ')+(fd.length>3?' 외 '+(fd.length-3):''))+'</span>';
  else if(it.fd.indexOf('mixed')>-1)meta+='<span><i>장르</i>복합·장르 무관</span>';
  if(it.fe)meta+='<span><i>출품료</i>'+esc((L.fee||{})[it.fe]||'')+'</span>';
  var dt=it.dl?it.dl+' 마감':(it.rl?'상시 모집':'마감일 확인 필요');
  return '<article class="card'+(ex?' expired':'')+'"><a class="card-hit" href="'+BASE+'item/'+esc(it.id)+'.html"><div class="card-main"><div class="badges">'+b+'</div><h3>'+esc(it.t)+'</h3>'+
    (it.o?'<p class="org">'+esc(it.o)+'</p>':'')+(meta?'<p class="meta">'+meta+'</p>':'')+'</div>'+
    '<div class="card-dl"><div class="dday '+ddayCls(it)+'">'+esc(ddayText(it))+'</div><div class="date">'+esc(dt)+'</div></div></a>'+
    '<div class="card-src">'+(safeUrl(it.u)?'<a class="src-link" href="'+esc(safeUrl(it.u))+'" target="_blank" rel="noopener noreferrer">원문 공고 보기 ↗</a>':'')+'</div></article>';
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
  document.getElementById('soon').innerHTML=soon.map(function(i){return card(i)}).join('')||'<div class="empty">곧 마감되는 공고가 없어요.</div>';
  opt(document.getElementById('q-region'),regionPairs);opt(document.getElementById('q-genre'),fieldPairs);
}

/* ---------- search ---------- */
/* 만 나이 범위: age_min/age_max, 그리고 born_after/born_before를 나이 기준일(없으면 오늘 KST) 기준 만 나이로 바꿔 합친다 */
function yearsAt(born,basis){var b=born.split('-').map(Number),a=basis.split('-').map(Number);var y=a[0]-b[0];if(a[1]<b[1]||(a[1]===b[1]&&a[2]<b[2]))y--;return y}
function ageRange(it){
  var basis=it.abd||TODAY,lo=it.amin==null?null:it.amin,hi=it.amax==null?null:it.amax;
  if(it.ba){var h=yearsAt(it.ba,basis);hi=hi==null?h:Math.min(hi,h)}   // 이 날 이후 출생 → 나이 상한
  if(it.bb){var l=yearsAt(it.bb,basis);lo=lo==null?l:Math.max(lo,l)}   // 이 날 이전 출생 → 나이 하한
  return [lo,hi];
}
function search(){
  var $=function(id){return document.getElementById(id)};
  var F=(M.future||{});
  var on=function(k){return !!(F[k]&&F[k].on)};
  var ben=L.benefit||{};
  var DL=[['','전체'],['week','이번 주'],['2w','2주 내'],['month','한 달 내'],['custom','직접 입력']];
  var DLDAYS={week:7,'2w':14,month:30};
  var GROUPS={ /* key → [값, 라벨] 목록 */
    type:typeOrder.map(function(k){return [k,typeLabel(k)]}),
    who:Object.keys(L.applicant).map(function(k){return [k,L.applicant[k]]}),
    genre:fieldPairs, region:regionPairs,
    ben:Object.keys(ben).map(function(k){return [k,ben[k]]}),
    career:Object.keys(L.career||{}).map(function(k){return [k,L.career[k]]})
  };
  var MULTI=['type','who','genre','region','ben','career'];
  function known(k,v){return GROUPS[k].some(function(p){return p[0]===v})}
  var blank=function(){return {q:'',type:[],dl:'',from:'',to:'',who:[],genre:[],region:[],ben:[],fee:false,age:'',career:[],unk:true,past:false,n:30}};
  var st=blank();
  /* URL → state */
  var qs=new URLSearchParams(location.search);
  if(!qs.get('who')&&qs.get('applicant'))qs.set('who',qs.get('applicant')); // 예전 링크
  st.q=(qs.get('q')||'').trim();
  MULTI.forEach(function(k){var v=qs.get(k);if(v)st[k]=v.split(',').filter(function(x,i,a){return known(k,x)&&a.indexOf(x)===i})});
  var dd=qs.get('dl')||'';
  function okDate(x){return /^\d{4}-\d\d-\d\d$/.test(x||'')}
  st.from=okDate(qs.get('from'))?qs.get('from'):'';st.to=okDate(qs.get('to'))?qs.get('to'):'';
  st.dl=(DLDAYS[dd]||dd==='custom')?dd:((st.from||st.to)?'custom':'');
  if(st.dl!=='custom'){st.from='';st.to=''}
  st.fee=qs.get('fee')==='free';
  var ag=parseInt(qs.get('age'),10);st.age=(ag>0&&ag<120)?String(ag):'';
  st.unk=qs.get('unk')!=='0';st.past=qs.get('past')==='1';

  /* 칩 만들기 */
  function mkOpts(box,k,pairs,single){
    box.innerHTML=pairs.map(function(p){var id='o-'+esc(k)+'-'+esc(p[0]);
      return '<label class="opt"><input type="'+(single?'radio':'checkbox')+'" name="'+k+'" value="'+esc(p[0])+'" id="'+id+'"><span>'+esc(p[1])+'</span></label>'}).join('');
  }
  document.querySelectorAll('#filters .opts').forEach(function(box){
    var k=box.getAttribute('data-k');
    if(k==='dl')mkOpts(box,k,DL,true);else if(GROUPS[k])mkOpts(box,k,GROUPS[k],false);
  });
  if(Object.keys(ben).length)$('g-ben').hidden=false;
  /* 숨김 필터(데이터 칸이 충분히 채워졌을 때만 빌드가 켠다) */
  var fut='';
  if(on('fee'))fut+='<label class="check big"><input type="checkbox" id="f-fee"><span>출품료 없는 공고만</span></label>';
  if(on('age'))fut+='<label class="fld"><span>내 나이(만)</span><input type="number" inputmode="numeric" id="f-age" min="1" max="119" placeholder="예: 29"></label>';
  if(on('career'))fut+='<fieldset class="fg" id="g-career"><legend>경력 단계</legend><div class="opts" data-k="career"></div></fieldset>';
  $('g-future').innerHTML=fut;
  if(on('career'))mkOpts(document.querySelector('#g-career .opts'),'career',GROUPS.career,false);
  if(!on('fee'))st.fee=false;if(!on('age'))st.age='';if(!on('career'))st.career=[];

  function sync(){
    $('f-q').value=st.q;
    MULTI.forEach(function(k){var box=document.querySelector('.opts[data-k='+k+']');if(!box)return;
      box.querySelectorAll('input').forEach(function(i){i.checked=st[k].indexOf(i.value)>-1})});
    document.querySelectorAll('.opts[data-k=dl] input').forEach(function(i){i.checked=(i.value===st.dl)});
    $('dl-custom').hidden=st.dl!=='custom';$('f-from').value=st.from;$('f-to').value=st.to;
    $('f-unk').checked=st.unk;$('f-past').checked=st.past;
    if($('f-fee'))$('f-fee').checked=st.fee;if($('f-age'))$('f-age').value=st.age;
    ['genre','region'].forEach(function(k){var c=st[k].length;document.querySelector('#g-'+k+' .cnt').textContent=c?c+'개 선택':''});
  }
  function toUrl(){
    var p=new URLSearchParams();
    if(st.q)p.set('q',st.q);
    MULTI.forEach(function(k){if(st[k].length)p.set(k,st[k].join(','))});
    if(st.dl){p.set('dl',st.dl);if(st.dl==='custom'){if(st.from)p.set('from',st.from);if(st.to)p.set('to',st.to)}}
    if(st.fee)p.set('fee','free');if(st.age)p.set('age',st.age);
    if(!st.unk)p.set('unk','0');if(st.past)p.set('past','1');
    var s=p.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:''));
  }
  var range=function(){
    if(st.dl==='custom')return [st.from?dn(st.from):-1e9, st.to?dn(st.to):1e9];
    if(DLDAYS[st.dl])return [T,T+DLDAYS[st.dl]];
    return null;
  };
  /* 한 공고를 평가: null이면 제외, 아니면 값이 비어 '확인 필요'인 필터 목록 */
  function evalItem(it){
    var unk=[];
    if(!st.past&&isExpired(it))return null;
    if(st.q){var hay=(it.t+' '+(it.o||'')+' '+(it.sm||'')+' '+typeLabel(it.ty)+' '+it.rg.map(function(k){return L.region[k]}).join(' ')).toLowerCase();
      var toks=st.q.toLowerCase().split(/\s+/).filter(Boolean);
      for(var i=0;i<toks.length;i++)if(hay.indexOf(toks[i])<0)return null}
    if(st.type.length&&st.type.indexOf(it.ty)<0)return null;
    if(st.region.length){
      if(it.rn){}                                  // 지역 제한 없음으로 적힌 공고
      else if(!it.rg.length)unk.push('region');    // 비어 있으면 전국이 아니라 확인 필요
      else if(!it.rg.some(function(r){return st.region.indexOf(r)>-1}))return null}
    if(st.genre.length){
      if(!it.fd.length)unk.push('genre');
      else if(it.fd.indexOf('mixed')>-1){}         // 복합·장르 무관은 어떤 장르에도 맞음
      else if(!it.fd.some(function(g){return st.genre.indexOf(g)>-1}))return null}
    if(st.who.length){
      if(!it.ap.length)unk.push('who');
      else if(!it.ap.some(function(a){return st.who.indexOf(a)>-1}))return null}
    if(st.ben.length){
      if(!(it.bt||[]).length)unk.push('ben');
      else if(!it.bt.some(function(a){return st.ben.indexOf(a)>-1}))return null}
    var r=range();
    if(r){
      if(it.dl==null){if(!it.rl)unk.push('dl')}    // 상시는 포함, 마감일도 상시도 아니면 확인 필요
      else{var d=dn(it.dl);if(d<r[0]||d>r[1])return null}}
    if(st.fee){if(it.fe==null)unk.push('fee');else if(it.fe!=='free')return null}
    if(st.age){var a=+st.age,ar=ageRange(it);
      if(ar[0]==null&&ar[1]==null)unk.push('age');
      else if((ar[0]!=null&&a<ar[0])||(ar[1]!=null&&a>ar[1]))return null}
    if(st.career.length){
      if(!it.cr.length)unk.push('career');
      else if(!it.cr.some(function(c){return st.career.indexOf(c)>-1}))return null}
    if(unk.length&&!st.unk)return null;
    return unk;
  }
  function chipList(){
    var ch=[];
    if(st.q)ch.push(['q','','“'+st.q+'”']);
    var lab={type:typeLabel,who:function(v){return L.applicant[v]},genre:function(v){return L.field[v]},region:function(v){return L.region[v]},ben:function(v){return ben[v]},career:function(v){return (L.career||{})[v]}};
    MULTI.forEach(function(k){st[k].forEach(function(v){ch.push([k,v,lab[k](v)])})});
    if(st.dl){var t=DL.filter(function(x){return x[0]===st.dl})[0][1];
      if(st.dl==='custom')t=(st.from||'…')+' ~ '+(st.to||'…')+' 마감';else t=t+' 마감';ch.push(['dl','',t])}
    if(st.fee)ch.push(['fee','','출품료 없음']);
    if(st.age)ch.push(['age','','만 '+st.age+'세']);
    return ch;
  }
  function render(){
    var rows=[];
    ITEMS.forEach(function(it){var u=evalItem(it);if(u!==null)rows.push({it:it,u:u,x:isExpired(it)?1:0})});
    rows.sort(function(a,b){
      if(a.x!==b.x)return a.x-b.x;
      if(a.x&&b.x)return byDeadline(b.it,a.it);
      if(!!a.u.length!==!!b.u.length)return a.u.length?1:-1;
      return byDeadline(a.it,b.it)});
    var live=rows.filter(function(r){return !r.x});
    var liveUnk=live.filter(function(r){return r.u.length}).length;
    var chips=chipList();
    var sub='<strong>'+live.length+'건</strong>';
    if(chips.length&&st.unk&&liveUnk)sub+=' <span>(확인 필요 '+liveUnk+'건 포함)</span>';
    if(st.past&&rows.length>live.length)sub+=' + 마감 '+(rows.length-live.length)+'건';
    $('result-sub').innerHTML=sub+' · 마감 임박순 · 기준일 '+esc(TODAY);
    $('f-apply').textContent='결과 '+live.length+'건 보기';
    var html='',last='';
    rows.slice(0,st.n).forEach(function(r){
      var g=r.x?'past':(r.u.length?'chk':'ok');
      if(g!==last){
        if(g==='chk')html+='<div class="group-h">원문 확인이 필요한 공고 <small>고른 조건의 값이 비어 있어 맞는지 알 수 없는 공고예요. 원문에서 확인해 주세요.</small></div>';
        if(g==='past')html+='<div class="group-h past">마감된 공고</div>';
        last=g}
      html+=card(r.it,r.u)});
    $('list').innerHTML=html||'<div class="empty">조건에 맞는 공고가 없어요.<br>조건을 줄이거나 ‘확인 필요 공고도 포함’·‘마감된 공고 포함’을 켜 보세요.</div>';
    $('more').hidden=rows.length<=st.n;
    $('more').textContent='더 보기 ('+(rows.length-st.n)+'건 남음)';
    $('active').innerHTML=chips.map(function(c){return '<span class="achip">'+esc(c[2])+'<button type="button" data-k="'+c[0]+'" data-v="'+esc(c[1])+'" aria-label="'+esc(c[2])+' 해제">×</button></span>'}).join('');
    var open=$('filters').classList.contains('open');
    $('f-toggle').textContent=(open?'필터 닫기':'필터 열기')+(chips.length?' ('+chips.length+')':'');
    ['genre','region'].forEach(function(k){var c=st[k].length;document.querySelector('#g-'+k+' .cnt').textContent=c?c+'개 선택':''});
    toUrl();
  }
  function change(fn){fn();st.n=30;render()}
  $('f').addEventListener('submit',function(e){e.preventDefault()});   // CSP: 인라인 onsubmit 대신
  sync();render();
  /* 모바일: 값이 골라진 접이식 그룹은 펼쳐 둔다. PC(≥980)는 모두 펼침 */
  var wide=window.matchMedia&&window.matchMedia('(min-width:980px)').matches;
  ['genre','region'].forEach(function(k){var d=$('g-'+k);d.open=wide||st[k].length>0});
  /* 이벤트 */
  $('f-q').addEventListener('input',function(){change(function(){st.q=$('f-q').value.trim()})});
  $('filters').addEventListener('change',function(e){
    var t=e.target;if(!t||t.tagName!=='INPUT')return;
    var k=t.name;
    if(t.id==='f-unk')return change(function(){st.unk=t.checked});
    if(t.id==='f-past')return change(function(){st.past=t.checked});
    if(t.id==='f-fee')return change(function(){st.fee=t.checked});
    if(t.id==='f-age')return change(function(){var v=parseInt(t.value,10);st.age=(v>0&&v<120)?String(v):''});
    if(t.id==='f-from')return change(function(){st.from=okDate(t.value)?t.value:''});
    if(t.id==='f-to')return change(function(){st.to=okDate(t.value)?t.value:''});
    if(k==='dl')return change(function(){st.dl=t.value;if(st.dl!=='custom'){st.from='';st.to=''}$('dl-custom').hidden=st.dl!=='custom'});
    if(MULTI.indexOf(k)>-1)change(function(){var i=st[k].indexOf(t.value);if(t.checked&&i<0)st[k].push(t.value);if(!t.checked&&i>-1)st[k].splice(i,1)});
  });
  $('f-age')&&$('f-age').addEventListener('input',function(){change(function(){var v=parseInt($('f-age').value,10);st.age=(v>0&&v<120)?String(v):''})});
  $('f-reset').addEventListener('click',function(){st=blank();if(!on('fee'))st.fee=false;sync();st.n=30;render()});
  $('f-copy').addEventListener('click',function(){
    var b=this,u=location.href,ok=function(){b.textContent='복사했어요';setTimeout(function(){b.textContent='링크 복사'},1600)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(ok,function(){window.prompt('링크를 복사하세요',u)});else window.prompt('링크를 복사하세요',u);
  });
  $('f-apply').addEventListener('click',function(){$('filters').classList.remove('open');$('f-toggle').setAttribute('aria-expanded','false');render();window.scrollTo(0,0)});
  $('more').addEventListener('click',function(){st.n+=30;render()});
  $('active').addEventListener('click',function(e){
    var k=e.target.getAttribute&&e.target.getAttribute('data-k');if(!k)return;var v=e.target.getAttribute('data-v');
    change(function(){
      if(k==='q')st.q='';else if(k==='dl'){st.dl='';st.from='';st.to=''}
      else if(k==='fee')st.fee=false;else if(k==='age')st.age='';
      else if(MULTI.indexOf(k)>-1){var i=st[k].indexOf(v);if(i>-1)st[k].splice(i,1)}
      sync()})});
  $('f-toggle').addEventListener('click',function(){var o=$('filters').classList.toggle('open');this.setAttribute('aria-expanded',o);render()});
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
