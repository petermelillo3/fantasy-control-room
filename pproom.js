(function(){
if(typeof PARLAYS==='undefined'||typeof BOARD==='undefined')return;
function esc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function od(o){return o==null?'—':((o>0?'+':'')+o)}
function pc(x){return x==null?'—':Math.round(x*100)+'%'}
function ed(e){return e==null?'—':((e>=0?'+':'')+(e*100).toFixed(1))}
function when(k){try{return new Date(k).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET'}catch(e){return ''}}
function who(l){if(l.stat==='ml'||l.stat==='spread'||l.stat==='rounds')return esc(l.m);return '<b>'+esc(l.p)+'</b> '+esc(l.m)}
function vs(l){if(!l.opp)return '';return '<span class="note"> · '+esc(l.tm)+(l.ha==='@'?' at ':' vs ')+esc(l.opp)+'</span>'}
var SP={nfl:'NFL',nba:'NBA',ufc:'UFC',cfb:'College'};
function why(l){var b=[];
 if(l.stat==='ml'||l.stat==='spread'){b.push(esc(l.note||'')+' Model '+pc(l.model)+', market '+pc(l.mkt)+' (devigged).')}
 else if(l.stat==='TD'){b.push(esc(l.note||''))}
 else{var s='Model '+pc(l.model)+(l.mkt!=null?', market '+pc(l.mkt):'');if(l.proj!=null)s+='. Projects '+l.proj+(l.line!=null?' vs a line of '+l.line:'')+' (80% range '+l.lo+' to '+l.hi+')';if(l.lopen!=null&&l.line!=null&&l.lopen!==l.line)s+='. Line moved from '+l.lopen;b.push(s+'.');
  var m=[];if(l.dfac&&Math.abs(l.dfac-1)>=0.02&&l.da)m.push((l.opp||'Defense')+' allows '+l.da[0]+' to his position vs '+l.da[1]+' average');if(l.efac&&Math.abs(l.efac-1)>=0.02)m.push('game script '+(l.efac>1?'+':'')+Math.round((l.efac-1)*100)+'%');if(l.b2b)m.push('back-to-back');if(l.min)m.push(l.min+' min a game lately');if(l.h!=null&&l.n)m.push('hit '+l.h+' of last '+l.n);if(m.length)b.push(m.join(', ')+'.')}
 if(l.flag)b.push('<b>Check:</b> '+esc(l.flag));
 if(l.status==='check'&&l.why)b.push('<b>Check why:</b> '+esc(l.why));
 if(l.kelly)b.push('Quarter-Kelly stake: '+(l.kelly*100).toFixed(1)+'% of bankroll. Take at '+od(l.take)+' or better; edge gone at '+od(l.fair)+'.');
 else if(l.take!=null)b.push('Take at '+od(l.take)+' or better; edge gone at '+od(l.fair)+'.');
 return b.join(' ')}
function table(legs,opt){opt=opt||{};if(!legs.length)return '';
 return '<div class="tw"><table class="pk"><thead><tr><th>Pick</th><th>Price</th><th>Chance</th><th>Edge</th></tr></thead><tbody>'+legs.map(function(l){
  var e=l.edge,ap='';if(opt.approve&&l.kelly){var key=l.p+'|'+l.m+'|'+(l.gid||''),on=SINGLES().some(function(s){return s.key===key});ap=' <button class="act mini'+(on?' on':'')+'" data-key="'+esc(key)+'" data-label="'+esc((l.stat==='ml'||l.stat==='spread'?'':l.p+' ')+l.m)+'" data-odds="'+l.odds+'" data-prob="'+l.prob+'" data-kelly="'+l.kelly+'">'+(on?'Approved':'Approve')+'</button>'}
  return '<tr><td>'+who(l)+vs(l)+(opt.time?'<span class="note"> · '+when(l.kick)+'</span>':'')+'</td><td>'+od(l.odds)+(l.est?'<span class="est">EST</span>':'')+'</td><td>'+pc(l.prob)+'</td><td class="'+(e==null?'':(e>=0.02?'pos':(e<0?'neg':'')))+'">'+ed(e)+'</td></tr><tr class="why"><td colspan="4">'+why(l)+ap+'</td></tr>'}).join('')+'</tbody></table></div>'}
function SINGLES(){try{return JSON.parse(localStorage.getItem('pp-singles')||'[]')}catch(e){return []}}
function bindApprove(el,after){el.querySelectorAll('.act.mini').forEach(function(b){b.onclick=function(){var s=SINGLES(),k=b.dataset.key,i=s.findIndex(function(x){return x.key===k});if(i>=0)s.splice(i,1);else s.push({key:k,label:b.dataset.label,odds:+b.dataset.odds,prob:+b.dataset.prob,kelly:+b.dataset.kelly});try{localStorage.setItem('pp-singles',JSON.stringify(s))}catch(e){};after()}})}

// ---------------- the CEO's office
var P=PARLAYS.slice();
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var DEC=store.get('pp-dec',{});
var DEPT={nfl:'NFL desk',nba:'NBA desk',ufc:'Fight desk',cfb:'College desk'};
var DCOL={nfl:'var(--turf)',nba:'var(--nba)',ufc:'var(--ufc)',cfb:'var(--cfb)'};
function staff(x){var t=x.title,s=x.sport||'nfl';
 if(s==='cfb'){if(/afternoon/.test(t))return ['DEAN-4','College afternoon analyst'];if(/noon/.test(t))return ['NOONAN-2','College noon analyst'];if(/Friday/.test(t))return ['FRANKIE-5','College Friday night analyst'];return ['DUSTY-6','College night analyst']}
 if(s==='nba')return x.kind==='game'?['SWISH-3','Single-game specialist']:['HOOPS-7','Head of NBA nights'];
 if(s==='ufc')return ['CAGE-1','Fight desk lead'];
 if(/Thursday/.test(t))return ['THAD-9','Thursday night analyst'];if(/Friday/.test(t))return ['FRED-2','Friday night analyst'];if(/Saturday/.test(t))return ['SADIE-4','Saturday analyst'];
 if(/Monday/.test(t))return ['MONTY-8','Monday night analyst'];if(/Sunday Night/.test(t))return ['NINA-3','Sunday night analyst'];if(/1 PM/.test(t))return ['EARLY-ED','Early-window analyst'];if(/4 PM/.test(t))return ['LOU-4','Late-window analyst'];return ['BOT','Analyst']}
function sub(x){var m=x.title.match(/: (.+)$/);if(m&&x.kind==='game')return m[1];if(x.sport==='nba'&&x.kind==='game')return x.title.replace('NBA ','');if(x.sport==='ufc')return x.title.replace(/^UFC Fight Night: /,'').slice(0,28);return x.title.replace(/ \(.*\)/,'').replace('College ','')}
function deptReview(sp){var b=BOARD[sp]||{},p=b.pbt;if(!p||!p.all)return null;return p.all.roi}
function verdict(roi){if(roi==null)return ['New hire','mid'];if(roi>=0.02)return ['Earning its keep','soft'];if(roi>-0.02)return ['Break-even, watch closely','mid'];return ['On probation','tough']}
var live=P.filter(function(x){return x.legs.length&&!x.noprice});
var good=live.filter(function(x){return x.ev>0});

// header: greeting + KPIs
(function(){var g=document.getElementById('greet');if(g){var h=+new Date().toLocaleString('en-US',{hour:'numeric',hour12:false,timeZone:'America/New_York'});g.textContent=(h<12?'Good morning':h<17?'Good afternoon':'Good evening')+', boss'}
 var k=document.getElementById('kpis');if(!k)return;
 var appr=P.filter(function(x){return DEC[x.id]==='yes'}).length;
 var best=null;['nfl','nba','ufc'].forEach(function(s){var r=deptReview(s);if(r!=null&&(best==null||r>best[1]))best=[s,r]});
 k.innerHTML='<div><div class="n">'+P.length+'</div><div class="l">pitches waiting outside your door</div></div>'+
  '<div><div class="n g">'+good.length+'</div><div class="l">come in with a positive expected return</div></div>'+
  '<div><div class="n">'+appr+'</div><div class="l">approved by you so far</div></div>'+
  (best?'<div><div class="n">'+(best[1]>=0?'+':'')+(best[1]*100).toFixed(1)+'%</div><div class="l">'+DEPT[best[0]]+' in back-testing, your best department</div></div>':'')})();

var root=document.getElementById('floorSvg');
if(root){
if(!P.length){root.innerHTML='<p class="note" style="padding:16px">Nobody is waiting yet. Your staff comes in once the schedules load.</p>'}
else{
var per=5,rn=0,order=['nfl','nba','ufc','cfb'],rowDept=[];
order.forEach(function(sp){var g=P.filter(function(x){return (x.sport||'nfl')===sp});for(var i=0;i<g.length;i+=per){g.slice(i,i+per).forEach(function(x,k){x._r=rn;x._k=k;x._n=Math.min(per,g.length-i)});rowDept[rn]=i===0?sp:null;rn++}});
P.sort(function(a,b){return a._r-b._r||a._k-b._k});
var TOP=250,ROW=262,DESK=300,H=TOP+ROW*rn+DESK;
var o='<svg viewBox="0 0 960 '+H+'" role="group" aria-label="Your office, with one analyst waiting per pitch">';
o+='<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2b4a"/><stop offset="1" stop-color="#e7a35c"/></linearGradient>';
o+='<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a22"/><stop offset="1" stop-color="#3a2414"/></linearGradient></defs>';
// walls and carpet
o+='<rect width="960" height="'+H+'" fill="var(--wall)"/>';
o+='<rect y="'+(TOP-20)+'" width="960" height="'+(H-TOP+20)+'" fill="var(--carpet)"/>';
for(var i=0;i<16;i++)o+='<path d="M'+(i*70-200)+' '+H+' L'+(i*70+40)+' '+(TOP-20)+'" stroke="var(--carpet2)" stroke-width="2" opacity=".5"/>';
o+='<rect y="'+(TOP-30)+'" width="960" height="12" fill="var(--trim)"/>';
// window with sunset skyline
o+='<rect x="24" y="22" width="270" height="170" fill="url(#sky)" stroke="var(--trim)" stroke-width="6"/>';
[[34,120,30,72],[70,96,34,96],[110,132,24,60],[140,84,40,108],[186,110,30,82],[222,128,26,64],[254,100,30,92]].forEach(function(b){o+='<rect x="'+b[0]+'" y="'+b[1]+'" width="'+b[2]+'" height="'+b[3]+'" fill="#18223a" opacity=".92"/>';for(var y=b[1]+8;y<b[1]+b[3]-6;y+=14)o+='<rect x="'+(b[0]+6)+'" y="'+y+'" width="5" height="5" fill="#f4d58a" opacity=".55"/>'});
o+='<path d="M114 22V192M204 22V192" stroke="var(--trim)" stroke-width="5"/>';
// company plaque
o+='<rect x="330" y="30" width="300" height="74" rx="4" fill="url(#wood)" stroke="var(--gold)" stroke-width="3"/>';
o+='<text x="480" y="72" text-anchor="middle" font-family="var(--display)" font-size="34" fill="var(--gold)" style="letter-spacing:.14em">PARLAY PAL INC.</text>';
o+='<text x="480" y="93" text-anchor="middle" font-family="var(--body)" font-size="11" fill="#e9d9b8" style="letter-spacing:.3em">OFFICE OF THE CEO</text>';
// stock ticker of edges
var items=[];['nfl','nba','ufc'].forEach(function(sp){(BOARD[sp]&&BOARD[sp].picks||[]).slice(0,4).forEach(function(l){items.push((l.stat==='ml'||l.stat==='spread'?l.m:l.p+' '+l.m)+' '+od(l.odds)+'  ▲ EDGE '+ed(l.edge))})});
if(!items.length)items=['No edges of +2 or more on the board right now','NFL props post Thursday and Friday, NBA the morning of'];
var tk=items.join('      ');if(tk.length<90)tk=(tk+'      ').repeat(3);
o+='<rect x="330" y="118" width="300" height="34" rx="3" fill="var(--screen)" stroke="var(--trim)" stroke-width="3"/><clipPath id="tkc"><rect x="336" y="120" width="288" height="30"/></clipPath>';
o+='<g clip-path="url(#tkc)"><g class="tick"><text x="340" y="141" font-family="var(--body)" font-size="13" fill="#9fe0b4" xml:space="preserve">'+esc(tk)+'      '+esc(tk)+'</text></g></g>';
// employee of the month frame
var best=null;['nfl','nba','ufc'].forEach(function(s){var r=deptReview(s);if(r!=null&&(best==null||r>best[1]))best=[s,r]});
o+='<rect x="668" y="26" width="128" height="150" fill="#f3ead6" stroke="url(#wood)" stroke-width="8"/>';
o+='<text x="732" y="48" text-anchor="middle" font-family="var(--body)" font-size="9" fill="#5a3a22" style="letter-spacing:.12em">EMPLOYEE OF</text><text x="732" y="60" text-anchor="middle" font-family="var(--body)" font-size="9" fill="#5a3a22" style="letter-spacing:.12em">THE MONTH</text>';
if(best){var ec=DCOL[best[0]];o+='<rect x="712" y="72" width="40" height="32" rx="9" fill="'+ec+'"/><circle cx="724" cy="88" r="4" fill="#0a0f0d"/><circle cx="740" cy="88" r="4" fill="#0a0f0d"/><path d="M722 97q10 6 20 0" stroke="#0a0f0d" stroke-width="2" fill="none"/><rect x="716" y="108" width="32" height="40" rx="6" fill="'+ec+'" opacity=".85"/><path d="M732 110l-4 8 4 18 4-18z" fill="var(--gold)"/>';
 o+='<text x="732" y="166" text-anchor="middle" font-family="var(--display)" font-size="15" fill="#3a2414">'+DEPT[best[0]].toUpperCase()+'</text>'}
// plant and clock
o+='<circle cx="880" cy="70" r="34" fill="#f3ead6" stroke="var(--trim)" stroke-width="5"/><path d="M880 70V46M880 70l16 10" stroke="#3a2414" stroke-width="3" stroke-linecap="round"/>';
o+='<rect x="846" y="150" width="56" height="44" rx="4" fill="#8a5a3a"/><path d="M874 150c-20-30-34-20-40-46M874 150c4-34 20-46 32-60M874 150c-4-28-2-40 0-70" stroke="#3f7d4f" stroke-width="7" fill="none" stroke-linecap="round"/>';
// department signs + robots
var lastR=-1;
P.forEach(function(x,i){var r=x._r,n=x._n,k=x._k,w=(960-90)/n,cx=90+w*k+w/2,base=TOP+ROW*r+205,sp=x.sport||'nfl',c=DCOL[sp],sleep=!x.legs.length,st=staff(x),d=DEC[x.id];
 if(rowDept[r]){o+='<g><rect x="10" y="'+(base-118)+'" width="68" height="44" rx="3" fill="var(--panel)" stroke="'+c+'" stroke-width="3"/><text x="44" y="'+(base-100)+'" text-anchor="middle" font-family="var(--display)" font-size="16" fill="var(--ink)">'+SP[rowDept[r]]+'</text><text x="44" y="'+(base-84)+'" text-anchor="middle" font-family="var(--body)" font-size="9" fill="var(--ink3)" style="letter-spacing:.12em">DESK</text><rect x="42" y="'+(base-74)+'" width="4" height="74" fill="var(--trim)"/></g>'}
 o+='<g class="bot" id="b'+i+'" role="button" tabindex="0" aria-pressed="false" aria-label="'+esc(st[0]+', '+st[1]+': '+x.title)+'"><g class="lift">';
 o+='<ellipse cx="'+cx+'" cy="'+(base+4)+'" rx="44" ry="7" fill="#000" opacity=".22"/>';
 // legs
 o+='<rect x="'+(cx-15)+'" y="'+(base-34)+'" width="11" height="34" rx="3" fill="var(--ink3)"/><rect x="'+(cx+4)+'" y="'+(base-34)+'" width="11" height="34" rx="3" fill="var(--ink3)"/>';
 // body + tie
 o+='<rect x="'+(cx-22)+'" y="'+(base-96)+'" width="44" height="64" rx="9" fill="'+c+'" opacity="'+(sleep?.5:1)+'"/>';
 o+='<path d="M'+(cx)+' '+(base-94)+'l-5 7 5 26 5-26z" fill="var(--gold)"/><rect x="'+(cx-6)+'" y="'+(base-96)+'" width="12" height="5" fill="#f3ead6"/>';
 // arms holding folder
 o+='<rect x="'+(cx-32)+'" y="'+(base-90)+'" width="10" height="38" rx="5" fill="'+c+'" opacity=".85"/><rect x="'+(cx+22)+'" y="'+(base-90)+'" width="10" height="38" rx="5" fill="'+c+'" opacity=".85"/>';
 if(!sleep)o+='<rect x="'+(cx-30)+'" y="'+(base-62)+'" width="38" height="28" rx="2" fill="#e8c77a" stroke="#a9853a" stroke-width="1.5" transform="rotate(-8 '+(cx-11)+' '+(base-48)+')"/><path d="M'+(cx-26)+' '+(base-52)+'h24M'+(cx-26)+' '+(base-46)+'h18" stroke="#7a5a1a" stroke-width="1.5" transform="rotate(-8 '+(cx-11)+' '+(base-48)+')"/>';
 // head
 o+='<line x1="'+cx+'" y1="'+(base-140)+'" x2="'+cx+'" y2="'+(base-152)+'" stroke="var(--ink3)" stroke-width="3"/><circle class="bulb" cx="'+cx+'" cy="'+(base-155)+'" r="5" fill="'+(sleep?'var(--ink3)':c)+'"/>';
 o+='<rect x="'+(cx-24)+'" y="'+(base-140)+'" width="48" height="40" rx="11" fill="'+c+'" opacity="'+(sleep?.5:1)+'"/>';
 if(sp==='cfb')o+='<path d="M'+(cx-30)+' '+(base-140)+'L'+cx+' '+(base-152)+'L'+(cx+30)+' '+(base-140)+'L'+cx+' '+(base-130)+'Z" fill="var(--ink)"/>';
 if(sp==='nba')o+='<rect x="'+(cx-25)+'" y="'+(base-136)+'" width="50" height="6" fill="var(--screen)" opacity=".85"/>';
 if(sp==='ufc')o+='<circle cx="'+(cx-34)+'" cy="'+(base-54)+'" r="9" fill="var(--bad)"/><circle cx="'+(cx+34)+'" cy="'+(base-54)+'" r="9" fill="var(--bad)"/>';
 if(sleep){o+='<path d="M'+(cx-14)+' '+(base-120)+'h9M'+(cx+5)+' '+(base-120)+'h9" stroke="var(--screen)" stroke-width="3" stroke-linecap="round"/>'}
 else{o+='<circle class="eye" cx="'+(cx-9)+'" cy="'+(base-122)+'" r="4.5" fill="var(--screen)"/><circle class="eye" cx="'+(cx+9)+'" cy="'+(base-122)+'" r="4.5" fill="var(--screen)"/><path d="M'+(cx-9)+' '+(base-111)+'q9 6 18 0" stroke="var(--screen)" stroke-width="2.5" fill="none" stroke-linecap="round"/>'}
 // speech bubble
 var bt=sleep?'Nothing today':(x.noprice?x.legs.length+' leads':'Hits '+pc(x.hit));var bs=sleep?'':(x.noprice?'no prices':(x.ev>=0?'+':'')+Math.round(x.ev*100)+'% EV');
 var bw=104,bx=cx-52,by=base-214;
 o+='<g><rect x="'+bx+'" y="'+by+'" width="'+bw+'" height="42" rx="8" fill="var(--bubble)" stroke="var(--line)" stroke-width="1.5"/>';
 o+='<text x="'+(bx+bw/2)+'" y="'+(by+18)+'" text-anchor="middle" font-family="var(--display)" font-size="17" fill="var(--ink)">'+bt+'</text>';
 if(bs)o+='<text x="'+(bx+bw/2)+'" y="'+(by+33)+'" text-anchor="middle" font-family="var(--body)" font-size="10.5" font-weight="700" fill="'+(x.ev>0?'var(--turf)':'var(--ink3)')+'">'+bs+'</text>';
 o+='</g>';
 // decision stamp
 o+='<g class="stamp" id="s'+i+'"></g>';
 o+='</g><text class="tx" x="'+cx+'" y="'+(base+24)+'" text-anchor="middle" font-size="18">'+st[0]+'</text><text class="tx2" x="'+cx+'" y="'+(base+39)+'" text-anchor="middle">'+esc(sub(x))+'</text>';
 o+='<rect class="ring" x="'+(cx-60)+'" y="'+(base-220)+'" width="120" height="266"/></g>'});
// the CEO's desk in the foreground
var dy=H-DESK+10;
o+='<path d="M0 '+(dy+30)+'L120 '+dy+'H840L960 '+(dy+30)+'V'+H+'H0Z" fill="url(#wood)"/><path d="M120 '+dy+'H840" stroke="var(--gold)" stroke-width="3" opacity=".6"/>';
o+='<rect x="400" y="'+(dy-70)+'" width="160" height="80" rx="5" fill="#20262b" stroke="#0e1114" stroke-width="3"/><rect x="408" y="'+(dy-62)+'" width="144" height="62" fill="#152b22"/>';
o+='<text x="480" y="'+(dy-36)+'" text-anchor="middle" font-family="var(--display)" font-size="16" fill="#9fe0b4">'+good.length+' WORTH A YES</text><text x="480" y="'+(dy-18)+'" text-anchor="middle" font-family="var(--body)" font-size="10" fill="#9fe0b4">'+P.length+' pitches today</text>';
o+='<path d="M380 '+(dy+10)+'H580L596 '+(dy+22)+'H364Z" fill="#2c3338"/>';
o+='<rect x="210" y="'+(dy+30)+'" width="150" height="30" rx="3" fill="#1a1208" stroke="var(--gold)" stroke-width="2"/><text x="285" y="'+(dy+51)+'" text-anchor="middle" font-family="var(--display)" font-size="18" fill="var(--gold)" style="letter-spacing:.2em">THE BOSS</text>';
o+='<rect x="660" y="'+(dy-26)+'" width="30" height="34" rx="4" fill="#f3ead6"/><path d="M690 '+(dy-18)+'q14 2 0 16" stroke="#f3ead6" stroke-width="4" fill="none"/><path d="M668 '+(dy-34)+'q4-8 0-14M680 '+(dy-34)+'q4-8 0-14" stroke="var(--ink3)" stroke-width="2" fill="none" opacity=".6"/>';
o+='<rect x="730" y="'+(dy+26)+'" width="90" height="12" rx="2" fill="#e8c77a" transform="rotate(-4 775 '+(dy+32)+')"/><rect x="736" y="'+(dy+18)+'" width="90" height="12" rx="2" fill="#f0d79a" transform="rotate(3 781 '+(dy+24)+')"/>';
o+='</svg>';root.innerHTML=o;

function stamp(i){var x=P[i],g=document.getElementById('s'+i);if(!g)return;var d=DEC[x.id],r=x._r,n=x._n,k=x._k,w=(960-90)/n,cx=90+w*k+w/2,base=TOP+ROW*r+205;
 g.innerHTML=d?'<g transform="rotate(-12 '+(cx)+' '+(base-60)+')"><rect x="'+(cx-34)+'" y="'+(base-74)+'" width="68" height="24" rx="3" fill="none" stroke="'+(d==='yes'?'var(--turf)':'var(--bad)')+'" stroke-width="3"/><text x="'+cx+'" y="'+(base-56)+'" text-anchor="middle" font-family="var(--display)" font-size="17" fill="'+(d==='yes'?'var(--turf)':'var(--bad)')+'" style="letter-spacing:.12em">'+(d==='yes'?'APPROVED':'PASSED')+'</text></g>':''}
P.forEach(function(_,i){stamp(i)});

var cap=document.getElementById('floorcap'),det=document.getElementById('floorDetail'),def=cap.innerHTML;
function avatar(x){var c=DCOL[x.sport||'nfl'];return '<svg viewBox="0 0 80 96" width="80" height="96" aria-hidden="true"><rect x="16" y="10" width="48" height="40" rx="11" fill="'+c+'"/><circle cx="31" cy="28" r="4.5" fill="#0a0f0d"/><circle cx="49" cy="28" r="4.5" fill="#0a0f0d"/><path d="M31 39q9 6 18 0" stroke="#0a0f0d" stroke-width="2.5" fill="none"/><rect x="18" y="54" width="44" height="40" rx="9" fill="'+c+'" opacity=".85"/><path d="M40 56l-5 7 5 26 5-26z" fill="var(--gold)"/></svg>'}
function pitch(x){var st=staff(x),sp=x.sport||'nfl',roi=deptReview(sp),v=verdict(roi);
 if(!x.legs.length)return 'Nothing worth your time today, boss. '+esc(x.why||'Nothing clears the +2 edge bar.')+' I’d rather bring you nothing than a bad bet.';
 if(x.noprice)return 'I’ve got '+x.legs.length+' college players who clear their numbers almost every week, but there are no prices posted, so I can’t tell you if any of it is worth money. Treat these as leads, not bets.';
 var s='Boss, I’ve got a '+x.legs.length+'-leg ticket on '+esc(sub(x))+'. Our numbers say it hits '+pc(x.hit)+' of the time, about 1 in '+x.one_in+'. Fair price is '+od(x.fair)+' and the book pays about '+od(x.book_am)+', so every $10 we put in is worth about $'+(10*(1+x.ev)).toFixed(2)+' on average ('+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'% EV).';
 if(x.ev<0)s+=' Honestly, that’s a losing price. I’d pass.';
 else if(x.hit<0.15)s+=' It’s a long shot, so keep it lottery-ticket small.';
 if(roi!=null&&roi<0)s+=' Full disclosure: my desk lost '+Math.abs(roi*100).toFixed(1)+'% when we replayed these rules on past games. Size this small.';
 if(x.est)s+=' A few prices are estimated, so check them first.';
 return s}
function meeting(i){var x=P[i],st=staff(x),sp=x.sport||'nfl',v=verdict(deptReview(sp)),d=DEC[x.id];
 var h='<div class="meet"><div class="who">'+avatar(x)+'<div><b class="sgt" style="margin:0">'+st[0]+'</b><span class="note">'+st[1]+'</span><br><span class="mu '+v[1]+'">'+DEPT[sp]+': '+v[0]+'</span></div></div>';
 h+='<div class="say"><p class="quote">“'+pitch(x)+'”</p><span class="note">'+esc(x.title)+' · '+when(x.kick)+'</span></div></div>';
 if(x.legs.length&&!x.noprice){h+='<h3 class="bh">The memo</h3>'+table(x.legs);
  h+='<div class="sum"><span><b>'+pc(x.hit)+'</b>to hit</span><span><b>1 in '+(x.one_in||'—')+'</b></span><span><b>'+od(x.fair)+'</b>fair</span><span><b>'+od(x.book_am)+'</b>'+(x.sgp?'est. book (SGP)':'book')+'</span><span><b>$'+x.ret10+'</b>back on $10</span><span><b class="'+(x.ev>0?'pos':'neg')+'">'+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'%</b>EV</span></div>';
  (x.corr||[]).forEach(function(c){h+='<div class="warn">Correlation: '+esc(c)+'</div>'});
  if(x.sgp)h+='<div class="warn">Same-game parlay: books trim these. The book number above is the multiplied price cut 20%. Check the real quote.</div>';
  (x.shared||[]).forEach(function(c){h+='<div class="warn bad">Shared leg: '+esc(c)+'</div>'});
  if(x.est)h+='<div class="warn">EST means DraftKings shows the line but ESPN does not show the price, so −110 is assumed. Each leg lists the worst price still worth taking.</div>';
  h+='<div class="decide"><button class="act yes" data-d="yes"'+(d==='yes'?' aria-pressed="true"':'')+'>Approve</button><button class="act no" data-d="no"'+(d==='no'?' aria-pressed="true"':'')+'>Pass</button>'+(d?'<button class="act clr" data-d="">Undo</button>':'')+'<span class="note">'+(d==='yes'?'Approved. It’s on your books below at lottery-ticket size.':d==='no'?'Passed. '+st[0]+' will survive.':'Your call. Approved tickets go on the books below.')+'</span></div>'}
 else if(x.noprice){h+='<ul class="bbl1" style="margin-top:10px">'+x.legs.map(function(l){return '<li><b>'+esc(l.p)+'</b> '+esc(l.m)+' <span class="note">'+esc(l.tm)+(l.ha==='@'?' at ':' vs ')+esc(l.opp)+' · hit '+l.h+' of '+l.n+' · about '+pc(l.prob)+'</span></li>'}).join('')+'</ul>'}
 return h}
function pick(i){P.forEach(function(_,j){document.getElementById('b'+j).setAttribute('aria-pressed',j===i)});det.innerHTML=meeting(i);
 det.querySelectorAll('.act').forEach(function(b){b.onclick=function(){var v=b.dataset.d;if(v)DEC[P[i].id]=v;else delete DEC[P[i].id];store.set('pp-dec',DEC);stamp(i);pick(i);drawBooks();kpiRefresh()}})}
function msg(x){var st=staff(x);return '<b>'+st[0]+'</b>, '+st[1]+': '+(x.legs.length?(x.noprice?x.legs.length+' unpriced college leads.':x.legs.length+'-leg ticket on '+esc(sub(x))+', hits '+pc(x.hit)+', '+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'% EV.')+' Click to take the meeting.':'nothing to pitch today.')}
P.forEach(function(x,i){var n=document.getElementById('b'+i);
 ['mouseenter','focus'].forEach(function(e){n.addEventListener(e,function(){cap.innerHTML=msg(x)})});
 ['mouseleave','blur'].forEach(function(e){n.addEventListener(e,function(){cap.innerHTML=def})});
 n.addEventListener('click',function(){pick(i);try{det.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'})}catch(e){}});
 n.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(i)}})});
var first=P.findIndex(function(x){return x.legs.length&&!x.noprice&&x.ev>0});if(first<0)first=P.findIndex(function(x){return x.legs.length});pick(first<0?0:first);
}}
function kpiRefresh(){var k=document.getElementById('kpis');if(!k)return;var n=k.children[2];if(n)n.querySelector('.n').textContent=P.filter(function(x){return DEC[x.id]==='yes'}).length}

// ---------------- the books (approved bets)
var BK=store.get('pp-bank',1000);
function drawBooks(){var el=document.getElementById('books');if(!el)return;
 var appr=P.filter(function(x){return DEC[x.id]==='yes'&&x.legs.length&&!x.noprice});
 var singles=store.get('pp-singles',[]);
 var h='<div class="bank"><label for="bankin">Company bankroll $</label><input id="bankin" type="number" min="0" step="50" value="'+BK+'"><span class="note">Parlays get 0.5% each (lottery-ticket size). Singles get quarter-Kelly. Stored in this browser only.</span></div>';
 if(!appr.length&&!singles.length){el.innerHTML=h+'<p class="note">Nothing approved yet. Take a meeting above, or approve a single on the desk reports below.</p>';bindBank();return}
 var rows=[],risk=0,exp=0;
 appr.forEach(function(x){var st=Math.max(1,Math.round(BK*0.005));risk+=st;exp+=st*x.ev;rows.push('<tr><td><b>'+esc(staff(x)[0])+'</b> '+esc(x.title)+'<span class="note"> · '+x.legs.length+' legs · '+when(x.kick)+'</span></td><td>$'+st+'</td><td>'+od(x.book_am)+'</td><td>$'+(st*x.book).toFixed(0)+'</td><td class="'+(x.ev>=0?'pos':'neg')+'">'+(x.ev>=0?'+':'')+'$'+(st*x.ev).toFixed(2)+'</td></tr>')});
 singles.forEach(function(s){var st=Math.max(1,Math.round(BK*(s.kelly||0)));risk+=st;var e=s.prob*(1+payout(s.odds))-1;exp+=st*e;rows.push('<tr><td>'+esc(s.label)+'<span class="note"> · single</span></td><td>$'+st+'</td><td>'+od(s.odds)+'</td><td>$'+(st*(1+payout(s.odds))).toFixed(0)+'</td><td class="'+(e>=0?'pos':'neg')+'">'+(e>=0?'+':'')+'$'+(st*e).toFixed(2)+'</td></tr>')});
 h+='<div class="tw"><table class="pk"><thead><tr><th>Bet</th><th>Stake</th><th>Price</th><th>Pays</th><th>Exp. profit</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
 h+='<div class="sum"><span><b>$'+risk+'</b>at risk</span><span><b class="'+(exp>=0?'pos':'neg')+'">'+(exp>=0?'+':'')+'$'+exp.toFixed(2)+'</b>expected profit</span><span><b>'+(BK?(risk/BK*100).toFixed(1):'0')+'%</b>of bankroll</span></div>';
 h+='<p class="note">Expected profit is the long-run average if the chances are right, not a forecast for today. After a big win, keep stakes flat and bank some of it.</p><button class="act clr" id="clearbooks">Clear the books</button>';
 el.innerHTML=h;bindBank();
 var cb=document.getElementById('clearbooks');if(cb)cb.onclick=function(){P.forEach(function(x){if(DEC[x.id]==='yes')delete DEC[x.id]});store.set('pp-dec',DEC);store.set('pp-singles',[]);P.forEach(function(_,i){try{stamp(i)}catch(e){}});drawBooks();kpiRefresh();if(typeof drawBoard==='function')drawBoard()}}
function bindBank(){var b=document.getElementById('bankin');if(b)b.onchange=function(){BK=Math.max(0,+b.value||0);store.set('pp-bank',BK);drawBooks()}}
function payout(a){a=+a;return a>0?a/100:100/-a}
drawBooks();

// ---------------- board
var bar=document.getElementById('boardbar'),body=document.getElementById('boardbody'),meta=document.getElementById('boardmeta');
var cur='nfl';try{var sv=localStorage.getItem('pp-sport');if(sv&&BOARD[sv])cur=sv}catch(e){}
function gtable(gl){if(!gl.length)return '';return table(gl,{time:true})}
function ufcCard(b){if(!b.card||!b.card.length)return '';
 return '<div class="tw"><table class="pk"><thead><tr><th>Fight</th><th>Elo</th><th>Age</th><th>Reach</th><th>Model</th><th>DK</th><th>Distance</th></tr></thead><tbody>'+b.card.map(function(c){
  var mk=(c.ama!=null&&c.bma!=null)?od(c.ama)+' / '+od(c.bma):'—';
  return '<tr><td><b>'+esc(c.a)+'</b> ('+esc(c.arec||'')+')<br><b>'+esc(c.b)+'</b> ('+esc(c.brec||'')+')<br><span class="note">'+esc(c.wc)+(c.sched===5?' · 5 rounds':'')+'</span></td><td>'+c.aelo+'<br>'+c.belo+'</td><td>'+(c.aage||'—')+'<br>'+(c.bage||'—')+'</td><td>'+(c.areach||'—')+'<br>'+(c.breach||'—')+'</td><td>'+pc(c.pa)+'<br>'+pc(1-c.pa)+'</td><td>'+mk+'</td><td>'+(c.dist!=null?pc(c.dist):'—')+(c.ou!=null?'<br><span class="note">O/U '+c.ou+'</span>':'')+'</td></tr>'}).join('')+'</tbody></table></div><p class="note">Distance is the model’s chance the fight goes to the judges. Rounds are shown for reference only: that part of the model has not been tested, so it never makes a pick.</p>'}
function drawBoard(){var b=BOARD[cur]||{};var h='';
 bar.innerHTML=['nfl','nba','ufc'].map(function(s){return '<button class="pill" data-s="'+s+'" aria-pressed="'+(s===cur)+'">'+SP[s]+'</button>'}).join('');
 bar.querySelectorAll('button').forEach(function(x){x.onclick=function(){cur=x.dataset.s;try{localStorage.setItem('pp-sport',cur)}catch(e){};drawBoard()}});
 var picks=(b.picks||[]),chk=(b.check||[]),ps=(b.pass||[]);
 if(cur==='nfl'){var ln=b.lines||[];var posted=ln.filter(function(g){return g.nprops}).length;meta.textContent='Week '+(b.week||'')+' · props posted for '+posted+' of '+ln.length+' games';
  if(posted<ln.length)h+='<div class="warn">DraftKings props are up for '+posted+' of '+ln.length+' games. The Sunday board usually fills in Thursday and Friday; this page refreshes before each slate.</div>'}
 if(cur==='nba'){meta.textContent=(b.slate&&b.slate.length)?b.slate.length+' games '+(b.day||''):'No games found';
  var np=(b.slate||[]).filter(function(g){return g.nprops}).length;if(b.slate&&np<b.slate.length)h+='<div class="warn">Props are posted for '+np+' of '+b.slate.length+' games. NBA props usually go up the morning of the game.</div>'}
 if(cur==='ufc'){meta.textContent=b.event?b.event+' · '+when(b.date):'No card found';
  if(b.mbt&&b.mbt.model_brier!=null&&b.mbt.mkt_brier!=null&&b.mbt.model_brier>b.mbt.mkt_brier)h+='<div class="warn bad">Out of sample in 2026, the UFC model was less accurate than the closing line (Brier '+b.mbt.model_brier+' vs '+b.mbt.mkt_brier+'). UFC picks here are small-stake ideas, not strong edges.</div>'}
 var rp=b.pbt;if(cur!=='ufc'&&rp&&rp.all&&rp.all.roi<0)h+='<div class="warn bad">Blunt version: replaying these rules on '+rp.all.n+' past '+SP[cur]+' prop bets at DraftKings closing prices won '+pc(rp.all.rate)+' and lost '+Math.abs(rp.all.roi*100).toFixed(1)+'%. The model has not shown it beats this market yet. Treat these as small or pass.</div>';
 h+='<h3 class="bh">Singles worth a yes</h3>'+(picks.length?table(picks,{approve:true}):'<p class="note">Nothing on this desk clears +2 against the price right now.</p>');
 if(chk.length)h+='<h3 class="bh">Check why</h3><p class="note" style="margin:0 0 6px">Big edges usually mean the model is missing something. Shrunk, flagged, size smaller or skip.</p>'+table(chk);
 if(cur==='ufc')h+='<h3 class="bh">The card</h3>'+ufcCard(b);
 else if(b.games&&b.games.length)h+='<h3 class="bh">Game lines</h3>'+table(b.games,{time:true,approve:true});
 if(ps.length)h+='<h3 class="bh">Pass</h3><ul class="plain">'+ps.map(function(l){return '<li>'+who(l)+' '+od(l.odds)+': '+esc(l.why||'')+'</li>'}).join('')+'</ul>';
 if(b.alts&&b.alts.length)h+='<details class="how" style="margin-top:12px"><summary>High-probability alts (70%+)</summary><p class="note">Deep alternate lines are usually priced worse than fair and work best as parlay legs. Only take them at the listed price or better.</p><ul class="plain">'+b.alts.map(function(l){return '<li>'+who(l)+vs(l)+': '+pc(l.prob)+', take at '+od(l.take)+' or better</li>'}).join('')+'</ul></details>';
 body.innerHTML=h;bindApprove(body,function(){drawBoard();if(typeof drawBooks==='function')drawBooks()})}
if(bar&&body)drawBoard();

// ---------------- model check
var mc=document.getElementById('modelcheck');
function calib(c){if(!c||!c.length)return '';return '<div class="tw"><table class="pk"><thead><tr><th>Predicted</th><th>Legs</th><th>Said</th><th>Hit</th></tr></thead><tbody>'+c.map(function(r){return '<tr><td>'+Math.round(r.lo*100)+'–'+Math.round(r.hi*100)+'%</td><td>'+r.n+'</td><td>'+pc(r.pred)+'</td><td>'+pc(r.hit)+'</td></tr>'}).join('')+'</tbody></table></div><p class="note" style="margin:0 0 6px">The calibration curve was fitted on these same predictions, so this table shows how well it fits, not a fresh test. The replays below are the out-of-sample check.</p>'}
function replay(p,price){if(!p||!p.all)return '<p class="note">Not enough past lines yet.</p>';var h='<p style="margin:0 0 6px">Replaying the rules on '+p.n+' past lines'+(price?'':' (−110 assumed)')+': <b>'+p.all.n+' bets, '+pc(p.all.rate)+' won, '+(p.all.roi>=0?'+':'')+(p.all.roi*100).toFixed(1)+'% ROI</b>.</p>';
 var bk=p.buckets||{};h+='<ul class="plain">'+['2-5','5-8','8+'].filter(function(k){return bk[k]}).map(function(k){var x=bk[k];return '<li>Edge +'+k+': '+x.n+' bets, '+pc(x.rate)+', '+(x.roi>=0?'+':'')+(x.roi*100).toFixed(1)+'% ROI</li>'}).join('')+'</ul>';
 if(p.w_fit!=null)h+='<p class="note">Fitted to these lines alone, the best weight on the model would be '+p.w_fit+' (the house rule uses 0.6).</p>';return h}
function review(sp){var p=(BOARD[sp]||{}).pbt,roi=p&&p.all?p.all.roi:null,v=roi==null?['New hire','mid']:(roi>=0.02?['Earning its keep','soft']:(roi>-0.02?['Break-even, watch closely','mid']:['On probation','tough']));return ' <span class="mu '+v[1]+'">'+v[0]+'</span>'}
if(mc){var h='';var n=BOARD.nfl||{},a=BOARD.nba||{},u=BOARD.ufc||{};
 if(n.bt){h+='<h3 class="bh">NFL desk'+review('nfl')+'</h3><p style="margin:0 0 6px">'+n.bt.n.toLocaleString()+' milestone predictions, weeks 5 to now. Brier score '+n.bt.brier+' vs '+n.bt.base+' for plain hit rates (lower is better). Settings the test picked: '+(n.bt.H?'recent games weighted with a '+n.bt.H+'-game half-life':'all games weighted equally')+', defense adjustment '+(n.bt.k?'on':'off')+', game script '+(n.bt.env?'on':'off')+'.</p>'+calib(n.bt.calib);
  h+=n.pbt&&n.pbt.n?'<p class="note" style="margin:6px 0">Against DraftKings main lines, weeks '+(n.pbt.weeks||[]).join(', ')+':</p>'+replay(n.pbt,false):''}
 if(a.bt){h+='<h3 class="bh">NBA desk'+review('nba')+'</h3><p style="margin:0 0 6px">'+a.bt.n.toLocaleString()+' predictions over '+(a.games||'')+' games. Brier '+a.bt.brier+' vs '+a.bt.base+' for hit rates. The test kept: '+(a.bt.H?a.bt.H+'-game half-life':'equal weights')+', defense adjustment '+(a.bt.k?'on':'off (it did not help)')+', pace and script '+(a.bt.env?'on':'off')+'.</p>'+calib(a.bt.calib);
  h+=a.pbt&&a.pbt.n?'<p class="note" style="margin:6px 0">Against DraftKings closing prices, last '+a.pbt.weeks+' days:</p>'+replay(a.pbt,true):''}
 if(u.bt){var f=u.bt;h+='<h3 class="bh">Fight desk'+review('ufc')+'</h3><p style="margin:0 0 6px">'+(u.nfights||'')+' fights since 2021. Elo K '+f.K+', finish bonus ×'+f.fin+'. Trained on '+f.train+' fights from 2023 to 2025, tested on '+f.test+' from 2026: accuracy '+pc(f.test_acc)+', Brier '+f.test_brier+'.</p>';
  if(u.pbt&&u.pbt.mkt_brier!=null)h+='<p style="margin:0 0 6px">On '+u.pbt.n+' of those fights with closing lines: model Brier '+u.pbt.model_brier+', market '+u.pbt.mkt_brier+', 60/40 blend '+u.pbt.blend_brier+'.</p>'+replay(u.pbt,true)}
 if(typeof RECORD!=='undefined'&&RECORD.n){h+='<h3 class="bh">Company record</h3><p style="margin:0">'+RECORD.hit+' of '+RECORD.n+' graded picks won (the model expected '+RECORD.exp+'), '+(RECORD.units>=0?'+':'')+RECORD.units+' units at 1 unit each. '+RECORD.pending+' waiting on games.</p>'}
 else if(typeof RECORD!=='undefined'){h+='<h3 class="bh">Company record</h3><p class="note" style="margin:0">Every pick is saved and graded against the box score after the game. '+(RECORD.pending||0)+' waiting on games.</p>'}
 if(typeof RECORD!=='undefined'&&RECORD.old&&RECORD.old.n)h+='<p class="note" style="margin:6px 0 0">For comparison, the old hit-rate legs (before this engine) went '+RECORD.old.hit+' for '+RECORD.old.n+' when they expected about '+RECORD.old.exp+'. Hit rates alone were overconfident, which is why chances are now calibrated and checked against the price.</p>';
 h+='<p class="note" style="margin:10px 0 0">Past results on a few weeks of lines are noisy. A few hundred bets can swing several points of ROI on luck alone.</p>';
 mc.innerHTML=h}
})();
