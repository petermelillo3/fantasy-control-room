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
function stale(){if(typeof BUILT==='undefined')return '';var hrs=(Date.now()-new Date(BUILT).getTime())/36e5;if(!(hrs>3))return '';return '<div class="warn bad">These lines were pulled '+when(BUILT)+', about '+Math.round(hrs)+' hours ago. Lines move and some of these may be gone. Check the book before you bet anything here.</div>'}
function why(l){var b=[];
 if(l.stat==='ml'||l.stat==='spread'){b.push(esc(l.note||'')+' Model '+pc(l.model)+', market '+pc(l.mkt)+' (devigged).')}
 else if(l.stat==='TD'){b.push(esc(l.note||''))}
 else{var s='Model '+pc(l.model)+(l.mkt!=null?', market '+pc(l.mkt):'');if(l.proj!=null)s+='. Projects '+l.proj+(l.line!=null?' vs a line of '+l.line:'')+' (80% range '+l.lo+' to '+l.hi+')';if(l.lopen!=null&&l.line!=null&&l.lopen!==l.line)s+='. Line moved from '+l.lopen;b.push(s+'.');
  var m=[];if(l.dfac&&Math.abs(l.dfac-1)>=0.02&&l.da)m.push((l.opp||'Defense')+' allows '+l.da[0]+' to his position vs '+l.da[1]+' average');if(l.efac&&Math.abs(l.efac-1)>=0.02)m.push('game script '+(l.efac>1?'+':'')+Math.round((l.efac-1)*100)+'%');if(l.b2b)m.push('back-to-back');if(l.min)m.push(l.min+' min a game lately');if(l.h!=null&&l.n)m.push('hit '+l.h+' of last '+l.n);if(m.length)b.push(m.join(', ')+'.')}
 if(l.flag)b.push('<b>Check:</b> '+esc(l.flag));
 if(l.status==='check'&&l.why)b.push('<b>Check why:</b> '+esc(l.why));
 if(l.line!=null&&l.stat!=='ml'&&l.stat!=='spread'){var bk='DraftKings line '+l.line+(typeof BUILT!=='undefined'?' when pulled '+when(BUILT):'');if(l.playto!=null&&l.side)bk+='. On FanDuel it is still a pick at '+(l.side==='over'?'Over '+l.playto+' or lower':'Under '+l.playto+' or higher')+' (at about −110)';b.push(bk+'.')}
 if(l.kelly)b.push('Quarter-Kelly stake: '+(l.kelly*100).toFixed(1)+'% of bankroll. Take at '+od(l.take)+' or better; edge gone at '+od(l.fair)+'.');
 else if(l.take!=null)b.push('Take at '+od(l.take)+' or better; edge gone at '+od(l.fair)+'.');
 return b.join(' ')}
function table(legs,opt){opt=opt||{};if(!legs.length)return '';
 return '<div class="tw"><table class="pk"><thead><tr><th>Pick</th><th>Price</th><th>Chance</th><th>Edge</th></tr></thead><tbody>'+legs.map(function(l){
  var e=l.edge,ap='';if(opt.approve&&l.kelly){var key=l.p+'|'+l.m+'|'+(l.gid||''),on=SINGLES().some(function(s){return s.key===key});ap=' <button class="act mini'+(on?' on':'')+'" data-key="'+esc(key)+'" data-label="'+esc((l.stat==='ml'||l.stat==='spread'?'':l.p+' ')+l.m)+'" data-odds="'+l.odds+'" data-prob="'+l.prob+'" data-kelly="'+l.kelly+'">'+(on?'Approved':'Approve')+'</button>'}
  return '<tr><td>'+who(l)+vs(l)+(opt.time?'<span class="note"> · '+when(l.kick)+'</span>':'')+'</td><td>'+od(l.odds)+(l.est?'<span class="est">EST</span>':'')+(l.odds!=null?'<span class="est">DK</span>':'')+'</td><td>'+pc(l.prob)+'</td><td class="'+(e==null?'':(e>=0.02?'pos':(e<0?'neg':'')))+'">'+ed(e)+'</td></tr><tr class="why"><td colspan="4">'+why(l)+ap+'</td></tr>'}).join('')+'</tbody></table></div>'}
function SINGLES(){try{return JSON.parse(localStorage.getItem('pp-singles')||'[]')}catch(e){return []}}
function bindApprove(el,after){el.querySelectorAll('.act.mini').forEach(function(b){b.onclick=function(){var s=SINGLES(),k=b.dataset.key,i=s.findIndex(function(x){return x.key===k});if(i>=0)s.splice(i,1);else s.push({key:k,label:b.dataset.label,odds:+b.dataset.odds,prob:+b.dataset.prob,kelly:+b.dataset.kelly});try{localStorage.setItem('pp-singles',JSON.stringify(s))}catch(e){};after()}})}

// ---------------- the CEO's office
var P=PARLAYS.slice();
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var DEC=store.get('pp-dec',{});
var CSSC0={nfl:'#3f8f5f',nba:'#d9682b',ufc:'#8c8f96',cfb:'#b3262e'};
var DEPT={nfl:'NFL desk',nba:'NBA desk',ufc:'Fight desk',cfb:'College desk'};
var DCOL={nfl:'var(--turf)',nba:'var(--nba)',ufc:'var(--ufc)',cfb:'var(--cfb)'};
function staff(x){var t=x.title,s=x.sport||'nfl';
 if(s==='cfb'){if(/afternoon/.test(t))return ['DEAN-4','College afternoon analyst'];if(/noon/.test(t))return ['NOONAN-2','College noon analyst'];if(/Friday/.test(t))return ['FRANKIE-5','College Friday night analyst'];return ['DUSTY-6','College night analyst']}
 if(s==='nba')return x.kind==='game'?['SWISH-3','Single-game specialist']:['HOOPS-7','Head of NBA nights'];
 if(s==='ufc')return ['CAGE-1','Fight desk lead'];
 if(/Thursday/.test(t))return ['THAD-9','Thursday night analyst'];if(/Friday/.test(t))return ['FRED-2','Friday night analyst'];if(/Saturday/.test(t))return ['SADIE-4','Saturday analyst'];
 if(/Monday/.test(t))return ['MONTY-8','Monday night analyst'];if(/Sunday Night/.test(t))return ['NINA-3','Sunday night analyst'];if(/1 PM/.test(t))return ['EARLY-ED','Early-window analyst'];if(/4 PM/.test(t))return ['LOU-4','Late-window analyst'];return ['BOT','Analyst']}
function sub(x){var m=x.title.match(/: (.+)$/);if(m&&x.kind==='game')return m[1];if(x.sport==='nba'&&x.kind==='game')return x.title.replace('NBA ','');if(x.sport==='ufc')return x.title.replace(/^UFC Fight Night: /,'').slice(0,28);return x.title.replace(/ \(.*\)/,'').replace('College ','')}
var PARDON=(function(){try{return JSON.parse(localStorage.getItem('pp-pardon')||'[]')}catch(e){return []}})();
var SH=(typeof SHAME!=='undefined'?SHAME:[]).filter(function(s){return PARDON.indexOf(s.id)<0});
SH.forEach(function(s){s._shame=true;s.legs.forEach(function(l){l.sport=s.sport})});
var SHAMED={};SH.forEach(function(s){SHAMED[staff(s)[0]]=1});
function fname(n){n=n.split('-')[0];return n.charAt(0)+n.slice(1).toLowerCase()}
var _staff=staff;staff=function(x){var s=_staff(x);if(!x._shame&&SHAMED[s[0]])return ['TEMP-'+(s[0].split('-')[1]||'0'),'Covering for '+fname(s[0])];return s};
function record(s){var r=s.legs.filter(function(l){return l.r===0||l.r===1});return r.filter(function(l){return l.r===1}).length+' for '+r.length}
function needed(l){var m=l.m.match(/^(Over|Under) ([\d.]+)/);if(m)return (m[1]==='Over'?'more than ':'under ')+m[2];var n=l.m.match(/^(\d+)\+/);if(n)return n[1]+' or more';return l.m}
function jeers(s){var nm=fname(staff(s)[0]),out=['Shame!','Shame, '+nm+'.',record(s)+'? Brutal.','Clean out your desk, '+nm+'.','The price is the pick, '+nm+'.'];
 s.legs.forEach(function(l){if(l.r===0&&l.v!=null){var last=l.p.split(' ').slice(-1)[0];out.push(last+' got '+(+l.v)+', '+nm+'.');out.push('You trusted '+last+'?')}});return out}
function postmortem(k){var s=SH[k];if(!s)return;var st=staff(s),nm=fname(st[0]);
 var h='<div class="meet"><div class="who">'+avatar(s)+'<div><b class="sgt" style="margin:0">'+st[0]+'</b><span class="note">'+st[1]+'</span><br><span class="mu tough">Hanging from the ceiling</span></div></div>';
 h+='<div class="say"><p class="quote">\u201cI\u2019m sorry, boss. I said this one hits '+pc(s.hit)+' of the time and it went '+record(s)+'. Please cut me down.\u201d</p><span class="note">'+esc(s.title)+' · '+when(s.kick)+'</span></div></div>';
 h+='<h3 class="bh">The post-mortem</h3><div class="tw"><table class="pk"><thead><tr><th>Leg</th><th>Needed</th><th>Got</th><th>Result</th></tr></thead><tbody>'+s.legs.map(function(l){return '<tr><td><b>'+esc(l.p)+'</b> '+esc(l.m)+'</td><td>'+esc(needed(l))+'</td><td>'+(l.v==null?'—':(+l.v))+'</td><td class="'+(l.r===1?'pos':(l.r===0?'neg':''))+'">'+(l.r===1?'Hit':(l.r===0?'Miss':(l.r===2?'Void':'Pending')))+'</td></tr>'}).join('')+'</tbody></table></div>';
 h+='<p class="note">Fair is fair: at '+pc(s.hit)+' to hit, a ticket like this loses about '+Math.round((1-s.hit)*10)+' times in 10, so one miss does not prove the read was wrong. The staff is not interested in that argument.</p>';
 h+='<div class="decide"><button class="act yes" id="cutdown">Cut '+nm+' down</button><span class="note">Otherwise '+nm+' hangs until the week is out.</span></div>';
 det.innerHTML=h;var c=document.getElementById('cutdown');if(c)c.onclick=function(){PARDON.push(s.id);try{localStorage.setItem('pp-pardon',JSON.stringify(PARDON))}catch(e){};if(VIEW&&VIEW.unhang)VIEW.unhang(k);det.innerHTML='<p class="note" style="padding:8px 0">'+nm+' is back on the floor. Nobody is making eye contact.</p>'}}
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

function svgOffice(root){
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
P.forEach(function(x,i){var n=document.getElementById('b'+i);
 ['mouseenter','focus'].forEach(function(e){n.addEventListener(e,function(){cap.innerHTML=msg(x)})});
 ['mouseleave','blur'].forEach(function(e){n.addEventListener(e,function(){cap.innerHTML=def})});
 n.addEventListener('click',function(){pick(i,true)});
 n.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(i)}})});
return {select:function(i){P.forEach(function(_,j){var b=document.getElementById('b'+j);if(b)b.setAttribute('aria-pressed',j===i)})},mark:stamp};
}

var root=document.getElementById('floorSvg'),VIEW=null,MAILN=0;
try{MAILN=(function(){var r={};try{r=JSON.parse(localStorage.getItem('pp-read')||'{}')}catch(e){};return mail().filter(function(m){return !r[m.id]}).length})()}catch(e){}
var cap=document.getElementById('floorcap'),det=document.getElementById('floorDetail'),def=cap?cap.innerHTML:'';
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
  h+=stale();
  if(x.est)h+='<div class="warn">EST means DraftKings shows the line but ESPN does not show the price, so −110 is assumed. Each leg lists the worst price still worth taking.</div>';
  h+='<div class="decide"><button class="act yes" data-d="yes"'+(d==='yes'?' aria-pressed="true"':'')+'>Approve</button><button class="act no" data-d="no"'+(d==='no'?' aria-pressed="true"':'')+'>Pass</button>'+(d?'<button class="act clr" data-d="">Undo</button>':'')+'<span class="note">'+(d==='yes'?'Approved. It’s on your books below at lottery-ticket size.':d==='no'?'Passed. '+st[0]+' will survive.':'Your call. Approved tickets go on the books below.')+'</span></div>'}
 else if(x.noprice){h+='<ul class="bbl1" style="margin-top:10px">'+x.legs.map(function(l){return '<li><b>'+esc(l.p)+'</b> '+esc(l.m)+' <span class="note">'+esc(l.tm)+(l.ha==='@'?' at ':' vs ')+esc(l.opp)+' · hit '+l.h+' of '+l.n+' · about '+pc(l.prob)+'</span></li>'}).join('')+'</ul>'}
 return h}
function pick(i,scroll){if(VIEW)VIEW.select(i);det.innerHTML=meeting(i);
 det.querySelectorAll('.act').forEach(function(b){b.onclick=function(){var v=b.dataset.d;if(v)DEC[P[i].id]=v;else delete DEC[P[i].id];store.set('pp-dec',DEC);if(VIEW)VIEW.mark(i);pick(i);drawBooks();kpiRefresh()}});
 if(scroll){try{det.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'})}catch(e){}}}
function msg(x){var st=staff(x);return '<b>'+st[0]+'</b>, '+st[1]+': '+(x.legs.length?(x.noprice?x.legs.length+' unpriced college leads.':x.legs.length+'-leg ticket on '+esc(sub(x))+', hits '+pc(x.hit)+', '+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'% EV.')+' Click to take the meeting.':'nothing to pitch today.')}
function threeOffice(root){
 var T=THREE,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 root.innerHTML='';
 var wrap=document.createElement('div');wrap.className='o3d';root.appendChild(wrap);
 var renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputEncoding=T.sRGBEncoding;
 renderer.domElement.setAttribute('aria-hidden','true');
 wrap.appendChild(renderer.domElement);
 var tags=document.createElement('div');tags.className='o3tags';wrap.appendChild(tags);
 var hint=document.createElement('div');hint.className='o3hint';hint.textContent=(root.clientWidth<560?'Drag to look · tap an analyst':'Drag to look around · click an analyst to take the meeting');wrap.appendChild(hint);
 var list=document.createElement('div');list.className='staff';list.setAttribute('role','group');list.setAttribute('aria-label','Your staff');root.appendChild(list);

 var scene=new T.Scene();scene.background=new T.Color(0x1d2230);
 var cam=new T.PerspectiveCamera(40,1.6,0.1,200);
 var LOOK=new T.Vector3(0,1.8,-2.8),yaw=0,pitch0=0.5,dist=23;
 function placeCam(){cam.position.set(LOOK.x+Math.sin(yaw)*dist*Math.cos(pitch0),LOOK.y+Math.sin(pitch0)*dist,LOOK.z+Math.cos(yaw)*dist*Math.cos(pitch0));cam.lookAt(LOOK)}
 scene.add(new T.HemisphereLight(0xfff1dc,0x40364a,0.8));
 var sun=new T.DirectionalLight(0xffe2b8,0.85);sun.position.set(-9,17,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 var sc=sun.shadow.camera;sc.left=-17;sc.right=17;sc.top=14;sc.bottom=-14;sc.near=1;sc.far=60;sun.shadow.bias=-0.0005;scene.add(sun);
 var lamp=new T.PointLight(0xffc77a,0.45,30);lamp.position.set(0,7,4);scene.add(lamp);

 function M(c,o){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:.78,metalness:.04},o||{}))}
 function mesh(g,m,x,y,z,p){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;(p||scene).add(o);return o}
 function box(w,h,d,m,x,y,z,p){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p)}
 var redraws=[];
 function tex(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;
  function r(){var g=c.getContext('2d');g.clearRect(0,0,w,h);draw(g,w,h);t.needsUpdate=true}r();redraws.push(r);return t}
 function panel(w,h,t,x,y,z,ry,p){var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.6}));m.position.set(x,y,z);if(ry)m.rotation.y=ry;(p||scene).add(m);return m}
 var DISP="'Teko','Arial Narrow',sans-serif",BODY="'Work Sans',system-ui,sans-serif";
 var HEX={nfl:0x3f8f5f,nba:0xd9682b,ufc:0x8c8f96,cfb:0xb3262e},CSSC={nfl:'#3f8f5f',nba:'#d9682b',ufc:'#8c8f96',cfb:'#b3262e'};

 // ---- room
 var floor=mesh(new T.PlaneGeometry(30,22),M(0x6f6079,{roughness:.95}),0,0,-1);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
 for(var s=-14;s<=14;s+=2){var st=mesh(new T.PlaneGeometry(.06,22),M(0x7d6e87),s,.005,-1);st.rotation.x=-Math.PI/2;st.castShadow=false}
 box(30,8.5,.3,M(0xe9e2d3),0,4.25,-12.15);
 box(.3,8.5,22,M(0xddd5c4),-15.15,4.25,-1);
 box(30,.45,.36,M(0x6b4a2e),0,.22,-11.98);box(.36,.45,22,M(0x6b4a2e),-14.98,.22,-1);
 box(30,.3,.4,M(0x6b4a2e),0,8.35,-11.98);
 // window with sunset skyline
 var sky=tex(1024,512,function(g,w,h){var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1d2b4a');gr.addColorStop(.65,'#c9785a');gr.addColorStop(1,'#f0b26a');g.fillStyle=gr;g.fillRect(0,0,w,h);
  var bs=[[20,220,110,292],[140,140,120,372],[270,260,90,252],[370,110,150,402],[530,200,110,312],[650,250,100,262],[760,150,130,362],[900,230,110,282]];
  bs.forEach(function(b){g.fillStyle='#18223a';g.fillRect(b[0],b[1],b[2],b[3]);g.fillStyle='rgba(244,213,138,.6)';for(var yy=b[1]+18;yy<h-20;yy+=34)for(var xx=b[0]+14;xx<b[0]+b[2]-14;xx+=28)if(((xx*7+yy*3)%5)>1)g.fillRect(xx,yy,10,12)})});
 panel(10,5,sky,-8.2,4.8,-11.97);
 var fr=M(0x5a3a22);box(10.4,.3,.3,fr,-8.2,7.4,-11.9);box(10.4,.3,.3,fr,-8.2,2.2,-11.9);box(.3,5.5,.3,fr,-13.25,4.8,-11.9);box(.3,5.5,.3,fr,-3.15,4.8,-11.9);box(.18,5.2,.2,fr,-9.9,4.8,-11.88);box(.18,5.2,.2,fr,-6.5,4.8,-11.88);
 // plaque + ticker
 var plaque=tex(1024,256,function(g,w,h){var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5a3a22');gr.addColorStop(1,'#3a2414');g.fillStyle=gr;g.fillRect(0,0,w,h);g.strokeStyle='#e3b23c';g.lineWidth=10;g.strokeRect(8,8,w-16,h-16);
  g.fillStyle='#e3b23c';g.textAlign='center';g.font='600 120px '+DISP;g.fillText('PARLAY PAL INC.',w/2,150);g.fillStyle='#e9d9b8';g.font='500 30px '+BODY;g.fillText('O F F I C E   O F   T H E   C E O',w/2,212)});
 var pq=box(6.4,1.6,.2,new T.MeshStandardMaterial({map:plaque,roughness:.5,metalness:.1}),2.6,6.2,-11.9);
 var items=[];['nfl','nba','ufc'].forEach(function(sp){(BOARD[sp]&&BOARD[sp].picks||[]).slice(0,4).forEach(function(l){items.push((l.stat==='ml'||l.stat==='spread'?l.m:l.p+' '+l.m)+'  '+od(l.odds)+'  ▲ EDGE '+ed(l.edge))})});
 if(!items.length)items=['No edges of +2 or more right now','NFL props post Thursday and Friday','NBA props post the morning of'];
 var tkTxt=items.join('       •       ')+'       •       ';
 var tick=tex(2048,96,function(g,w,h){g.fillStyle='#0b120e';g.fillRect(0,0,w,h);g.fillStyle='#9fe0b4';g.font='500 44px '+BODY;g.textBaseline='middle';var x=10;while(x<w){g.fillText(tkTxt,x,h/2);x+=g.measureText(tkTxt).width}});
 tick.wrapS=T.RepeatWrapping;tick.repeat.set(.45,1);
 box(6.4,.62,.14,M(0x3a2414),2.6,4.85,-11.95);panel(6.2,.5,tick,2.6,4.85,-11.86);
 // employee of the month
 var best=null;['nfl','nba','ufc'].forEach(function(s2){var r=deptReview(s2);if(r!=null&&(best==null||r>best[1]))best=[s2,r]});
 var eom=tex(320,420,function(g,w,h){g.fillStyle='#f3ead6';g.fillRect(0,0,w,h);g.fillStyle='#5a3a22';g.textAlign='center';g.font='600 30px '+BODY;g.fillText('EMPLOYEE OF',w/2,52);g.fillText('THE MONTH',w/2,88);
  if(best){var c=CSSC[best[0]];g.fillStyle=c;g.beginPath();g.roundRect?g.roundRect(105,120,110,90,22):g.rect(105,120,110,90);g.fill();g.fillStyle='#111';g.beginPath();g.arc(140,162,11,0,7);g.arc(180,162,11,0,7);g.fill();g.fillStyle=c;g.fillRect(112,222,96,110);g.fillStyle='#e3b23c';g.beginPath();g.moveTo(160,226);g.lineTo(150,246);g.lineTo(160,300);g.lineTo(170,246);g.fill();
   g.fillStyle='#3a2414';g.font='600 46px '+DISP;g.fillText(DEPT[best[0]].toUpperCase(),w/2,386)}});
 box(2.5,3.2,.16,M(0x4a2e1a),8.3,5,-11.94);panel(2.2,2.9,eom,8.3,5,-11.85);
 // clock
 var clk=tex(256,256,function(g,w,h){g.fillStyle='#f3ead6';g.beginPath();g.arc(128,128,120,0,7);g.fill();g.lineWidth=12;g.strokeStyle='#6b4a2e';g.stroke();
  var d=new Date(),et=d.toLocaleString('en-US',{hour:'numeric',minute:'numeric',hour12:false,timeZone:'America/New_York'}).split(':'),hh=(+et[0])%12,mm=+et[1];
  g.strokeStyle='#2a1a0e';g.lineCap='round';g.lineWidth=10;var a=(hh+mm/60)/12*Math.PI*2;g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.sin(a)*55,128-Math.cos(a)*55);g.stroke();
  g.lineWidth=6;a=mm/60*Math.PI*2;g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.sin(a)*85,128-Math.cos(a)*85);g.stroke()});
 var cm=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshStandardMaterial({map:clk}));cm.position.set(12.2,6.3,-11.9);scene.add(cm);
 var clockDraw=redraws[redraws.length-1];setInterval(clockDraw,30000);
 // department P&L screen on the left wall
 var pnl=tex(640,400,function(g,w,h){g.fillStyle='#0b120e';g.fillRect(0,0,w,h);g.fillStyle='#e3b23c';g.font='600 48px '+DISP;g.fillText('DESK P&L · BACK-TESTED',28,62);
  var rows=[['nfl','NFL desk'],['nba','NBA desk'],['ufc','Fight desk']],y=120;rows.forEach(function(r){var p=deptReview(r[0]);g.fillStyle='#c9d6ce';g.font='500 30px '+BODY;g.fillText(r[1],28,y+30);
   if(p!=null){var bw=Math.min(260,Math.abs(p)*2600);g.fillStyle=p>=0?'#4c9e6c':'#e0705c';g.fillRect(p>=0?400:400-bw,y+6,bw,34);g.fillStyle='#fff';g.font='600 30px '+BODY;g.fillText((p>=0?'+':'')+(p*100).toFixed(1)+'%',p>=0?400+bw+10:400-bw-110,y+33)}else{g.fillStyle='#8d9b92';g.fillText('no record yet',400,y+30)}
   y+=86});g.fillStyle='#3a4a40';g.fillRect(398,104,3,260)});
 box(.16,3.4,5.6,M(0x22282c),-14.9,4.6,-3);var ps=panel(5.3,3.1,pnl,-14.8,4.6,-3,Math.PI/2);
 // plant
 mesh(new T.CylinderGeometry(.55,.42,1,16),M(0x8a5a3a),12.6,.5,-10.2);
 [[0,1.9,0,.5,1.8],[.3,1.6,.25,.4,1.4],[-.3,1.5,-.2,.42,1.3]].forEach(function(c){mesh(new T.ConeGeometry(c[3],c[4],8),M(0x3f7d4f),12.6+c[0],c[1],-10.2+c[2])});

 // ---- department zones
 var ZONE={nfl:{x:-6.2,z:-7.4,w:10.5,d:5.6},nba:{x:6.2,z:-7.4,w:10,d:5.6},ufc:{x:-6.2,z:-1,w:10.5,d:4.4},cfb:{x:6.2,z:-1,w:10,d:4.4}};
 var used={};P.forEach(function(x){used[x.sport||'nfl']=1});
 Object.keys(ZONE).forEach(function(k){if(!used[k])return;var z=ZONE[k],c=HEX[k];
  var rug=mesh(new T.PlaneGeometry(z.w,z.d),M(new T.Color(c).multiplyScalar(.55),{roughness:1}),z.x,.01,z.z);rug.rotation.x=-Math.PI/2;rug.castShadow=false;
  // two work desks with glowing monitors at the back of the zone
  [-z.w/4,z.w/4].forEach(function(dx){box(2.4,.12,1.1,M(0x8a6f52),z.x+dx,.95,z.z-z.d/2+.8);box(.12,.9,.12,M(0x5a4634),z.x+dx-1.05,.45,z.z-z.d/2+.4);box(.12,.9,.12,M(0x5a4634),z.x+dx+1.05,.45,z.z-z.d/2+.4);box(.12,.9,.12,M(0x5a4634),z.x+dx-1.05,.45,z.z-z.d/2+1.2);box(.12,.9,.12,M(0x5a4634),z.x+dx+1.05,.45,z.z-z.d/2+1.2);
   box(1,.62,.06,M(0x1a1f22),z.x+dx,1.4,z.z-z.d/2+.6);var scr=box(.9,.52,.02,new T.MeshStandardMaterial({color:0x123a24,emissive:new T.Color(c),emissiveIntensity:.55}),z.x+dx,1.4,z.z-z.d/2+.64);scr.castShadow=false});
  var sign=tex(256,128,function(g,w,h){g.fillStyle='#f7f2e6';g.fillRect(0,0,w,h);g.fillStyle=CSSC[k];g.fillRect(0,0,w,14);g.fillStyle='#1b1f1c';g.textAlign='center';g.font='600 64px '+DISP;g.fillText(SP[k].toUpperCase(),w/2,82);g.font='600 20px '+BODY;g.fillStyle='#5a6460';g.fillText('D E S K',w/2,112)});
  mesh(new T.CylinderGeometry(.06,.06,2.2,8),M(0x6b4a2e),z.x-z.w/2+.5,1.1,z.z+z.d/2-.4);
  var sg=new T.Mesh(new T.BoxGeometry(1.5,.75,.06),[M(0xf7f2e6),M(0xf7f2e6),M(0xf7f2e6),M(0xf7f2e6),new T.MeshStandardMaterial({map:sign}),new T.MeshStandardMaterial({map:sign})]);sg.position.set(z.x-z.w/2+.5,2.35,z.z+z.d/2-.4);sg.castShadow=true;scene.add(sg)});

 // ---- the CEO desk (foreground)
 var wood=M(0x4a2e1a,{roughness:.55});
 box(10,.25,2.6,wood,0,1.12,6.4);box(.4,1,2.4,wood,-4.6,.5,6.4);box(.4,1,2.4,wood,4.6,.5,6.4);box(9.2,.9,.12,wood,0,.6,7.5);
 var lap=tex(512,320,function(g,w,h){g.fillStyle='#0f2a1c';g.fillRect(0,0,w,h);g.fillStyle='#9fe0b4';g.textAlign='center';g.font='600 80px '+DISP;g.fillText(good.length+' WORTH A YES',w/2,120);g.font='500 30px '+BODY;g.fillText(P.length+' pitches today',w/2,170);
  var n=(typeof MAILN==='number'?MAILN:0);g.fillStyle=n?'#e3b23c':'#5f7a6b';g.fillRect(150,205,212,70);g.fillStyle='#0f2a1c';g.font='600 46px '+DISP;g.fillText(n?('\u2709 '+n+' NEW'):'INBOX 0',w/2,256)});
 box(2.2,.06,1.4,M(0x2c3338),0,1.28,6.2);var lid=new T.Group();lid.position.set(0,1.3,5.55);lid.rotation.x=-.28;scene.add(lid);box(2.2,1.4,.06,M(0x20262b),0,.7,0,lid);var ls=new T.Mesh(new T.PlaneGeometry(2.05,1.25),new T.MeshBasicMaterial({map:lap}));ls.position.set(0,.7,.035);lid.add(ls);
 var np=tex(512,128,function(g,w,h){g.fillStyle='#1a1208';g.fillRect(0,0,w,h);g.strokeStyle='#e3b23c';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#e3b23c';g.textAlign='center';g.font='600 78px '+DISP;g.fillText('T H E   B O S S',w/2,92)});
 var npm=box(2.4,.5,.3,M(0x1a1208),-3,1.5,5.8);var npp=panel(2.3,.45,np,-3,1.5,5.96);npp.rotation.x=0;
 mesh(new T.CylinderGeometry(.22,.2,.45,16),M(0xf3ead6),3.2,1.47,6);
 box(1.4,.08,1,M(0xe8c77a),2.4,1.28,6.8);box(1.4,.08,1,M(0xf0d79a),2.5,1.36,6.7);

 // ---- robots
 var PITCH=new T.Vector3(0,0,4.1);
 var bots=[],clickables=[];
 function bot(x,i){var sp=x.sport||'nfl',c=HEX[sp],sleep=!x.legs.length,g=new T.Group();
  var body=M(c,{roughness:.45,metalness:.25}),dark=M(0x3a3f44,{roughness:.6}),glow=new T.MeshStandardMaterial({color:c,emissive:new T.Color(c),emissiveIntensity:sleep?.1:.9});
  function part(geo,mat,px,py,pz,par){var m=new T.Mesh(geo,mat);m.position.set(px,py,pz);m.castShadow=true;m.userData.bot=i;(par||g).add(m);clickables.push(m);return m}
  var hipL=new T.Group(),hipR=new T.Group();hipL.position.set(-.2,.75,0);hipR.position.set(.2,.75,0);g.add(hipL);g.add(hipR);
  part(new T.BoxGeometry(.24,.75,.26),dark,0,-.37,0,hipL);part(new T.BoxGeometry(.24,.75,.26),dark,0,-.37,0,hipR);
  part(new T.BoxGeometry(.32,.12,.42),dark,0,-.74,.06,hipL);part(new T.BoxGeometry(.32,.12,.42),dark,0,-.74,.06,hipR);
  var torso=new T.Group();torso.position.y=.75;g.add(torso);
  part(new T.BoxGeometry(.9,1,.6),body,0,.5,0,torso);
  part(new T.BoxGeometry(.3,.1,.02),M(0xf3ead6),0,.95,.31,torso);
  part(new T.ConeGeometry(.09,.55,4),M(0xe3b23c,{metalness:.3}),0,.62,.32,torso).rotation.x=Math.PI;
  var shL=new T.Group(),shR=new T.Group();shL.position.set(-.56,.9,0);shR.position.set(.56,.9,0);torso.add(shL);torso.add(shR);
  part(new T.BoxGeometry(.2,.75,.22),body,0,-.35,0,shL);part(new T.BoxGeometry(.2,.75,.22),body,0,-.35,0,shR);
  if(sp==='ufc'){part(new T.SphereGeometry(.17,12,10),M(0xc0392b),0,-.78,0,shL);part(new T.SphereGeometry(.17,12,10),M(0xc0392b),0,-.78,0,shR)}
  var folder=null;if(!sleep){folder=part(new T.BoxGeometry(.55,.4,.05),M(0xe8c77a),0,-.62,.22,shR);folder.rotation.set(-.3,0,.15)}
  var head=new T.Group();head.position.y=1.05;torso.add(head);
  part(new T.BoxGeometry(.78,.62,.62),body,0,.31,0,head);
  if(sleep){part(new T.BoxGeometry(.18,.04,.02),M(0x111111),-.17,.34,.32,head);part(new T.BoxGeometry(.18,.04,.02),M(0x111111),.17,.34,.32,head)}
  else{var eye=new T.MeshStandardMaterial({color:0x101410,emissive:0x0a0a0a});part(new T.SphereGeometry(.075,10,8),eye,-.17,.36,.31,head);part(new T.SphereGeometry(.075,10,8),eye,.17,.36,.31,head);
   var sm=part(new T.TorusGeometry(.12,.025,6,12,Math.PI),M(0x101410),0,.2,.315,head);sm.rotation.z=Math.PI}
  part(new T.CylinderGeometry(.025,.025,.3,6),dark,0,.77,0,head);var bulb=part(new T.SphereGeometry(.08,12,10),glow,0,.95,0,head);
  if(sp==='nba')part(new T.BoxGeometry(.8,.09,.64),M(0x1b1f1c),0,.5,0,head);
  if(sp==='cfb'){part(new T.BoxGeometry(.95,.05,.95),M(0x1b1f1c),0,.68,0,head);part(new T.BoxGeometry(.45,.12,.45),M(0x1b1f1c),0,.6,0,head)}
  var ring=new T.Mesh(new T.TorusGeometry(.75,.05,8,40),new T.MeshBasicMaterial({color:0xe3b23c}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;ring.visible=false;g.add(ring);
  scene.add(g);
  var zn=ZONE[sp],home=new T.Vector3(zn.x+(Math.random()-.5)*(zn.w-3),0,zn.z+(Math.random()-.5)*(zn.d-2.5));
  if(sleep){home.set(zn.x+(i%2?1:-1)*zn.w/4,0,zn.z-zn.d/2+1.9)}
  g.position.copy(home);g.rotation.y=Math.random()*6;
  var b={x:x,i:i,g:g,torso:torso,head:head,hipL:hipL,hipR:hipR,shL:shL,shR:shR,bulb:bulb,ring:ring,sleep:sleep,zone:zn,target:home.clone(),state:'idle',timer:Math.random()*2,phase:Math.random()*6,speed:1.05+Math.random()*.35,seed:Math.random()*10,mats:[body]};
  // label
  var el=document.createElement('div');el.className='o3tag'+(sleep?' zz':'');tags.appendChild(el);b.el=el;
  bots.push(b);return b}
 function tagHtml(b){var x=b.x,st=staff(x),d=DEC[x.id];
  var l2=b.sleep?'Nothing today · zz':(x.noprice?x.legs.length+' leads · no prices':'Hits '+pc(x.hit)+' · <span class="'+(x.ev>0?'pos':'neg')+'">'+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'% EV</span>');
  return '<b>'+st[0]+'</b><span>'+l2+'</span>'+(d?'<em class="'+(d==='yes'?'yes':'no')+'">'+(d==='yes'?'APPROVED':'PASSED')+'</em>':'')}
 P.forEach(function(x,i){var b=bot(x,i);b.el.innerHTML=tagHtml(b)});
 // ---- the shamed: hung upside down by one ankle from a ceiling beam
 var hung=[];
 if(SH.length){box(18,.35,.45,M(0x3a3f44,{metalness:.5,roughness:.4}),0,8.6,-3.6);[-8.6,8.6].forEach(function(x){box(.3,8.6,.3,M(0x3a3f44,{metalness:.5,roughness:.4}),x,4.3,-3.6)})}
 SH.forEach(function(s,k){var b=bot(s,1000+k),hx=k===0?-3.2:3.2,piv=new T.Group();piv.position.set(hx,8.42,-3.6);scene.add(piv);
  bots.pop();b.hung=k;scene.remove(b.g);b.g.position.set(.2,-1.5,0);b.g.rotation.set(0,0,Math.PI);piv.add(b.g);
  var rope=mesh(new T.CylinderGeometry(.035,.035,1.5,6),M(0xb08d57),0,-.75,0,piv);rope.castShadow=false;
  var sign=tex(256,160,function(g,w,h){g.fillStyle='#f7f2e6';g.fillRect(0,0,w,h);g.strokeStyle='#b03a28';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8);g.fillStyle='#b03a28';g.textAlign='center';g.font='600 64px '+DISP;g.fillText(record(s).toUpperCase(),w/2,78);g.font='600 26px '+BODY;g.fillStyle='#1b1f1c';g.fillText('I LOST US MONEY',w/2,124)});
  var sg=new T.Mesh(new T.PlaneGeometry(1.3,.8),new T.MeshStandardMaterial({map:sign,side:T.DoubleSide}));sg.position.set(0,1.05,.34);sg.rotation.z=Math.PI;b.torso.add(sg);
  b.el.className='o3tag shame';b.el.innerHTML='<b>'+staff(s)[0]+'</b><span>went '+record(s)+' · hanging in shame</span>';
  b.piv=piv;b.k=k;b.s=s;b.lines=jeers(s);hung.push(b)});


 // accessible staff list
 list.innerHTML=P.map(function(x,i){var st=staff(x);return '<button class="pill sbtn" data-i="'+i+'" aria-pressed="false" style="--c:'+CSSC[x.sport||'nfl']+'">'+st[0]+' <span class="note">'+esc(sub(x))+'</span></button>'}).join('');
 if(SH.length){var l2=SH.map(function(s,k){return '<button class="pill sbtn shamed" data-k="'+k+'" style="--c:#b03a28">'+staff(s)[0]+' <span class="note">hanging · '+record(s)+'</span></button>'}).join('');list.insertAdjacentHTML('afterbegin',l2)}
 list.querySelectorAll('button').forEach(function(btn){if(btn.dataset.k!=null){var k=+btn.dataset.k;btn.onclick=function(){postmortem(k)};return}var i=+btn.dataset.i;btn.onclick=function(){pick(i,true)};btn.onmouseenter=btn.onfocus=function(){cap.innerHTML=msg(P[i])};btn.onmouseleave=btn.onblur=function(){cap.innerHTML=def}});

 var selected=-1;
 function newTarget(b){var z=b.zone;
  if(b.i===selected){b.target.copy(PITCH);return}
  b.jeerK=null;
  if(!b.sleep&&hung.length&&Math.random()<.6){var hb=hung[Math.floor(Math.random()*hung.length)],side=Math.random()<.5?-1:1;b.jeerK=hb.k;b.target.set(hb.piv.position.x+side*(.9+Math.random()*1.3),0,hb.piv.position.z+1.2+Math.random()*1.6);return}
  if(!b.sleep&&Math.random()<.28){b.target.set((Math.random()-.5)*8,0,2+Math.random()*.9);return}
  if(b.sleep){b.target.set(b.g.position.x+(Math.random()-.5)*.6,0,b.g.position.z+(Math.random()-.5)*.4);return}
  b.target.set(z.x+(Math.random()-.5)*(z.w-2.5),0,z.z+(Math.random()-.5)*(z.d-2.2))}
 function angTo(a,b2){var d=b2-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d}

 // ---- picking and camera drag
 var ray=new T.Raycaster(),ptr=new T.Vector2(),down=null,hover=-1,cv=renderer.domElement;
 function hit(ev){var r=cv.getBoundingClientRect();ptr.x=((ev.clientX-r.left)/r.width)*2-1;ptr.y=-((ev.clientY-r.top)/r.height)*2+1;ray.setFromCamera(ptr,cam);var h=ray.intersectObjects(clickables,false).filter(function(x){var o=x.object;while(o){if(o.visible===false)return false;o=o.parent}return true});return h.length?h[0].object.userData.bot:-1}
 cv.addEventListener('pointerdown',function(e){down={x:e.clientX,y:e.clientY,yaw:yaw,moved:false}});
 window.addEventListener('pointerup',function(e){if(down&&!down.moved&&e.target===cv){var i=hit(e);if(i>=1000)postmortem(i-1000);else if(i>=0)pick(i,true)}down=null});
 cv.addEventListener('pointermove',function(e){if(down){var dx=e.clientX-down.x;if(Math.abs(dx)>5)down.moved=true;if(down.moved){yaw=Math.max(-.6,Math.min(.6,down.yaw-dx*.004));placeCam()}return}
  var i=hit(e);if(i!==hover){hover=i;cv.style.cursor=i>=0?'pointer':'grab';cap.innerHTML=i>=1000?'<b>'+staff(SH[i-1000])[0]+'</b> went '+record(SH[i-1000])+' and is hanging from the ceiling. Click for the post-mortem.':(i>=0?msg(P[i]):def);bots.concat(hung).forEach(function(b){b.mats[0].emissive=new T.Color(b.i===i?0x333333:0x000000)})}});
 cv.addEventListener('pointerleave',function(){if(hover>=0){hover=-1;cap.innerHTML=def;bots.forEach(function(b){b.mats[0].emissive=new T.Color(0)})}});

 // ---- size
 var W=0,H=0;
 function size(){var w=wrap.clientWidth||root.clientWidth||900;if(w===W)return;W=w;H=Math.round(Math.max(380,Math.min(660,w*.62)));renderer.setSize(W,H);cam.aspect=W/H;cam.fov=W<560?56:(W<820?46:40);dist=W<560?19:23;cam.updateProjectionMatrix();placeCam()}
 size();if(window.ResizeObserver)new ResizeObserver(size).observe(wrap);else window.addEventListener('resize',size);
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){redraws.forEach(function(r){r()})});

 // ---- loop
 var visible=true,last=performance.now(),tmp=new T.Vector3();
 if(window.IntersectionObserver)new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible)requestAnimationFrame(frame)}).observe(wrap);
 document.addEventListener('visibilitychange',function(){if(!document.hidden)requestAnimationFrame(frame)});
 var running=false;
 function frame(now){if(running)return;running=true;requestAnimationFrame(function(t){running=false;step(t)})}
 function step(now){var dt=Math.min(.05,(now-last)/1000);last=now;var t=now/1000;
  tick.offset.x=(tick.offset.x+dt*.035)%1;
  hung.forEach(function(h){if(!h.piv.visible)return;var sw=reduce?0:Math.sin(t*1.2+h.k)*.09;h.piv.rotation.z=sw;h.piv.rotation.y=reduce?0:Math.sin(t*.45+h.k)*.5;
   if(!reduce){h.shL.rotation.x=Math.PI+Math.sin(t*6+h.k)*.5;h.shR.rotation.x=Math.PI-Math.sin(t*6+h.k)*.5;h.hipR.rotation.x=.5+Math.sin(t*4)*.25}
   h.bulb.material.emissiveIntensity=.2+.2*Math.abs(Math.sin(t*8))});
  bots.forEach(function(b){var g=b.g;
   b.bulb.material.emissiveIntensity=b.sleep?.1:.55+.45*Math.sin(t*3+b.seed);
   if(reduce){if(b.i===selected&&g.position.distanceTo(PITCH)>.1){g.position.copy(PITCH);g.rotation.y=0}return}
   var to=tmp.copy(b.target).sub(g.position);to.y=0;var dd=to.length();
   if(b.state==='walk'){if(dd<.15){b.state='idle';b.timer=(b.i===selected?999:1+Math.random()*(b.sleep?6:2.5));
     if(b.jeerK!=null&&b.i!==selected){var hb=hung.filter(function(h){return h.k===b.jeerK})[0];if(hb){b.jeering=hb;b.timer=3.2+Math.random()*1.5;b.el.innerHTML='<b>'+staff(b.x)[0]+'</b><span class="jeer">\u201c'+esc(hb.lines[Math.floor(Math.random()*hb.lines.length)])+'\u201d</span>';b.el.classList.add('jeering')}}}
    else{var sp2=(b.i===selected?1.8:b.speed)*(b.sleep?.4:1);to.normalize();g.position.addScaledVector(to,Math.min(dd,sp2*dt));var want=Math.atan2(to.x,to.z);g.rotation.y+=angTo(g.rotation.y,want)*Math.min(1,dt*8);b.phase+=dt*sp2*5.5}}
   else{b.timer-=dt;if(b.i===selected){g.rotation.y+=angTo(g.rotation.y,0)*Math.min(1,dt*5)}
    if(b.jeering){var hp=b.jeering.piv.position;g.rotation.y+=angTo(g.rotation.y,Math.atan2(hp.x-g.position.x,hp.z-g.position.z))*Math.min(1,dt*6)}
    if(b.timer<=0){if(b.jeering){b.jeering=null;b.el.innerHTML=tagHtml(b);b.el.classList.remove('jeering')}newTarget(b);b.state='walk'}}
   // separation
   bots.forEach(function(o){if(o===b)return;var dx=g.position.x-o.g.position.x,dz=g.position.z-o.g.position.z,d2=dx*dx+dz*dz;if(d2<1.1&&d2>1e-4){var d=Math.sqrt(d2),push=(1.05-d)*dt*2;g.position.x+=dx/d*push;g.position.z+=dz/d*push}});
   var walking=b.state==='walk',sw=walking?Math.sin(b.phase):0;
   b.hipL.rotation.x=sw*.55;b.hipR.rotation.x=-sw*.55;b.shL.rotation.x=-sw*.45;b.shR.rotation.x=walking?sw*.2-.35:-.35+Math.sin(t*1.3+b.seed)*.05;
   if(b.jeering&&!walking){b.shR.rotation.x=-1.45+Math.sin(t*9+b.seed)*.12;b.shL.rotation.x=Math.sin(t*5)*.1}
   b.torso.position.y=.75+(walking?Math.abs(Math.sin(b.phase))*.06:Math.sin(t*1.6+b.seed)*.012);
   b.head.rotation.y=walking?0:Math.sin(t*.7+b.seed)*.35;b.torso.rotation.z=b.sleep?Math.sin(t*.6+b.seed)*.05:0;
   b.ring.visible=b.i===selected;if(b.ring.visible)b.ring.scale.setScalar(1+Math.sin(t*4)*.06)});
  renderer.render(scene,cam);
  // labels follow heads
  bots.forEach(function(b){tmp.set(0,0,0);b.head.localToWorld(tmp);tmp.y+=1.25;tmp.project(cam);var on=tmp.z<1&&tmp.x>-1.1&&tmp.x<1.1&&tmp.y>-1.1&&tmp.y<1.1;
   b.el.style.display=on?'':'none';if(on){b.el.style.transform='translate(-50%,-100%) translate('+((tmp.x+1)/2*W).toFixed(1)+'px,'+((1-tmp.y)/2*H).toFixed(1)+'px)';b.el.style.zIndex=b.jeering?'1100':String(1000-Math.round(tmp.z*900))}
   b.el.classList.toggle('sel',b.i===selected)});
  hung.forEach(function(h){if(!h.piv.visible){h.el.style.display='none';return}tmp.set(0,0,0);h.head.localToWorld(tmp);tmp.y-=.7;tmp.project(cam);var on=tmp.z<1&&Math.abs(tmp.x)<1.1&&Math.abs(tmp.y)<1.1;h.el.style.display=on?'':'none';if(on){h.el.style.transform='translate(-50%,0) translate('+((tmp.x+1)/2*W).toFixed(1)+'px,'+((1-tmp.y)/2*H).toFixed(1)+'px)';h.el.style.zIndex='999'}});
  if(visible&&!document.hidden)frame()}
 frame();
 return {mail:function(n){MAILN=n;redraws.forEach(function(r){r()})},unhang:function(k){hung.forEach(function(h){if(h.k===k){h.piv.visible=false;h.el.style.display='none'}});var bt=list.querySelector('[data-k="'+k+'"]');if(bt)bt.remove();if(!hung.some(function(h){return h.piv.visible}))bots.forEach(function(b){b.jeering=null;b.jeerK=null})},
  select:function(i){var prev=selected;selected=i;
   bots.forEach(function(b){if(b.i===i){b.target.copy(PITCH);b.state='walk'}else if(b.i===prev){newTarget(b);b.state='walk'}});
   list.querySelectorAll('button').forEach(function(btn){btn.setAttribute('aria-pressed',+btn.dataset.i===i)})},
  mark:function(i){var b=bots[i];if(b)b.el.innerHTML=tagHtml(b)}};
}

if(root){
 if(!P.length){root.innerHTML='<p class="note" style="padding:16px">Nobody is waiting yet. Your staff comes in once the schedules load.</p>'}
 else{
  try{if(window.THREE&&webglOK())VIEW=threeOffice(root)}catch(e){VIEW=null;try{console.warn('3D office failed',e)}catch(_){}}
  if(!VIEW){root.innerHTML='';VIEW=svgOffice(root)}
  var first=P.findIndex(function(x){return x.legs.length&&!x.noprice&&x.ev>0});if(first<0)first=P.findIndex(function(x){return x.legs.length});pick(first<0?0:first);
 }
}
function webglOK(){try{var c=document.createElement('canvas');return !!(window.WebGLRenderingContext&&(c.getContext('webgl')||c.getContext('experimental-webgl')))}catch(e){return false}}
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

// ---------------- the inbox: the staff writes to the boss
function mail(){var out=[],t0=(typeof BUILT!=='undefined'?BUILT:new Date().toISOString());
 SH.forEach(function(s,k){var st=staff(s),nm=fname(st[0]),miss=s.legs.filter(function(l){return l.r===0});
  out.push({id:'sorry-'+s.id,from:st[0],role:st[1],sp:s.sport,subj:'I’m sorry',kind:'shame',k:k,
   body:'Boss,\n\nI went '+record(s)+' on '+s.title.replace(/ \(.*\)/,'')+'. '+miss.map(function(l){return l.p+' needed '+needed(l)+' and got '+(+l.v)}).join('. ')+'.\n\nI said it would hit '+pc(s.hit)+' of the time, so it was always more likely to lose than win, but I know that is not what you want to hear from up here. I will do better next week. Please consider cutting me down.\n\n'+nm+'\n\nP.S. It is very drafty near the ceiling.'});
  var jeerer=P.filter(function(x){return x.legs.length&&!x.noprice})[k]||P[0];if(jeerer){var js=staff(jeerer),mz=miss[0];
   out.push({id:'re-'+s.id,from:js[0],role:js[1],sp:jeerer.sport||'nfl',subj:'Re: '+nm,kind:'gossip',
    body:'Boss,\n\nQuick one. '+(mz?mz.p.split(' ').slice(-1)[0]+' got '+(+mz.v)+'. ':'')+'I’m not saying '+nm+' should stay up there, but I’m not not saying it either. My ticket is on your desk whenever you’re ready.\n\n'+fname(js[0])})}});
 P.forEach(function(x,i){var st=staff(x);
  if(x.legs.length&&!x.noprice)out.push({id:'pitch-'+x.id,from:st[0],role:st[1],sp:x.sport||'nfl',i:i,kind:'pitch',subj:(x.ev>0?'Pitch: ':'Long shot: ')+x.legs.length+'-leg ticket, '+sub(x),
   body:pitch(x).replace(/^Boss, /,'Boss,\n\n')+'\n\nThe legs:\n'+x.legs.map(function(l){return '• '+(l.stat==='ml'||l.stat==='spread'?'':l.p+' ')+l.m+' at '+od(l.odds)+(l.est?' (est.)':'')+', '+pc(l.prob)+' to hit, edge '+ed(l.edge)}).join('\n')+'\n\nKickoff '+when(x.kick)+'.\n\n'+fname(st[0])});
  else if(!x.legs.length)out.push({id:'nothing-'+x.id,from:st[0],role:st[1],sp:x.sport||'nfl',i:i,kind:'quiet',subj:'Nothing from me today',body:'Boss,\n\n'+(x.why||'Nothing clears the +2 edge bar.')+' I’d rather send you nothing than a bad bet.\n\n'+fname(st[0])})});
 ['nba','nfl','ufc'].forEach(function(sp){var r=deptReview(sp);if(r!=null&&r<0){var lead=sp==='nba'?['HOOPS-7','Head of NBA nights']:(sp==='ufc'?['CAGE-1','Fight desk lead']:['NINA-3','Sunday night analyst']);
  out.push({id:'review-'+sp+'-'+Math.round(r*1000),from:lead[0],role:lead[1],sp:sp,kind:'review',subj:'About our numbers',body:'Boss,\n\nStraight talk. When we replayed our rules on '+((BOARD[sp].pbt.all||{}).n||'past')+' old '+SP[sp]+' bets at the real closing prices, we lost '+Math.abs(r*100).toFixed(1)+'%. Until that turns around, treat anything from the '+DEPT[sp]+' as small money or a pass.\n\n'+fname(lead[0])})}});
 out.forEach(function(m){m.t=t0});return out}
var MAIL=mail(),READ=store.get('pp-read',{});
function unread(){return MAIL.filter(function(m){return !READ[m.id]}).length}
function drawInbox(){var el=document.getElementById('inbox');if(!el)return;var cnt=document.getElementById('inboxmeta');if(cnt)cnt.textContent=unread()?unread()+' unread':'All caught up';
 var order={shame:0,gossip:1,pitch:2,review:3,quiet:4};var ms=MAIL.slice().sort(function(a,b){return (order[a.kind]-order[b.kind])});
 el.innerHTML=ms.length?'<div class="mail">'+ms.map(function(m){var u=!READ[m.id];return '<details class="msg'+(u?' unread':'')+' k-'+m.kind+'" data-id="'+esc(m.id)+'"><summary><span class="dot" style="background:'+(m.kind==='shame'?'#b03a28':CSSC0[m.sp])+'"></span><span class="from"><b>'+esc(m.from)+'</b><span class="note">'+esc(m.role)+'</span></span><span class="subj">'+esc(m.subj)+'<span class="note"> · '+esc(m.body.replace(/^Boss,\s*/,'').slice(0,90))+'…</span></span></summary><div class="mbody">'+esc(m.body).replace(/\n/g,'<br>')+(m.kind==='pitch'||m.kind==='quiet'?'<p><button class="act clr" data-open="'+m.i+'">Take the meeting</button></p>':'')+(m.kind==='shame'?'<p><button class="act clr" data-pm="'+m.k+'">See the post-mortem</button></p>':'')+'</div></details>'}).join('')+'</div><p><button class="act clr" id="readall">Mark all read</button></p>':'<p class="note">No mail.</p>';
 el.querySelectorAll('details.msg').forEach(function(d){d.addEventListener('toggle',function(){if(d.open&&!READ[d.dataset.id]){READ[d.dataset.id]=1;store.set('pp-read',READ);d.classList.remove('unread');var c=document.getElementById('inboxmeta');if(c)c.textContent=unread()?unread()+' unread':'All caught up';if(VIEW&&VIEW.mail)VIEW.mail(unread())}})});
 el.querySelectorAll('[data-open]').forEach(function(b){b.onclick=function(){pick(+b.dataset.open,true)}});
 el.querySelectorAll('[data-pm]').forEach(function(b){b.onclick=function(){postmortem(+b.dataset.pm);try{det.scrollIntoView({block:'nearest'})}catch(e){}}});
 var ra=document.getElementById('readall');if(ra)ra.onclick=function(){MAIL.forEach(function(m){READ[m.id]=1});store.set('pp-read',READ);drawInbox();if(VIEW&&VIEW.mail)VIEW.mail(0)}}
drawInbox();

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
 h=stale()+h;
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
