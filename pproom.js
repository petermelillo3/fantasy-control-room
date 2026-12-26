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
function scout(l){var x=l.mx,o=[];
 if(x){if(x.l10&&x.l10[1])o.push('cleared it '+x.l10[0]+' of last '+x.l10[1]+(x.l5?' ('+x.l5[0]+' of '+x.l5[1]+' in the last 5)':''));if(x.avg10!=null&&l.line!=null)o.push('averaging '+x.avg10+' vs the '+l.line+' line');if(x.vs&&x.vs[1])o.push(x.vs[0]+' of '+x.vs[1]+' against '+esc(l.opp||'this team'))}
 if(l.drk&&l.dn)o.push(esc(l.opp||'Defense')+' rank '+l.drk+' of '+l.dn+' at stopping this stat');
 if(l.mxadj)o.push('Matrix moved the model '+(l.mxadj>0?'+':'')+(l.mxadj*100).toFixed(1)+' pts');
 var s=o.length?'<b>Scouting:</b> '+o.join(', ')+'.':'';
 if(l.inj)s+=' <b>Injury report:</b> '+esc(l.inj)+'.';
 if(l.tmo&&l.tmo.length)s+=' Teammates out: '+l.tmo.map(esc).join(', ')+'.';
 if(l.news&&l.news.h)s+=' <b>News:</b> '+esc(l.news.h)+(l.news.risk?' (held out of parlays until it clears)':'')+'.';
 return s.trim()}
function why(l){var b=[];
 if(l.stat==='ml'||l.stat==='spread'){b.push(esc(l.note||'')+' Model '+pc(l.model)+', market '+pc(l.mkt)+' (devigged).')}
 else if(l.stat==='TD'){b.push(esc(l.note||''))}
 else{var s='Model '+pc(l.model)+(l.mkt!=null?', market '+pc(l.mkt):'');if(l.proj!=null)s+='. Projects '+l.proj+(l.line!=null?' vs a line of '+l.line:'')+' (80% range '+l.lo+' to '+l.hi+')';if(l.lopen!=null&&l.line!=null&&l.lopen!==l.line)s+='. Line moved from '+l.lopen;b.push(s+'.');
  var m=[];if(l.dfac&&Math.abs(l.dfac-1)>=0.02&&l.da)m.push((l.opp||'Defense')+' allows '+l.da[0]+' to his position vs '+l.da[1]+' average');if(l.efac&&Math.abs(l.efac-1)>=0.02)m.push('game script '+(l.efac>1?'+':'')+Math.round((l.efac-1)*100)+'%');if(l.b2b)m.push('back-to-back');if(l.min)m.push(l.min+' min a game lately');if(l.h!=null&&l.n)m.push('hit '+l.h+' of last '+l.n);if(m.length)b.push(m.join(', ')+'.')}
 var sc=scout(l);if(sc)b.push(sc);
 if(l.flag)b.push('<b>Check:</b> '+esc(l.flag));
 if(l.status==='check'&&l.why)b.push('<b>Check why:</b> '+esc(l.why));
 if(l.line!=null&&l.stat!=='ml'&&l.stat!=='spread'){var bk='DraftKings line '+l.line+(typeof BUILT!=='undefined'?' when pulled '+when(BUILT):'');if(l.playto!=null&&l.side)bk+='. On FanDuel it is still a pick at '+(l.side==='over'?'Over '+l.playto+' or lower':'Under '+l.playto+' or higher')+' (at about −110)';b.push(bk+'.')}
 if(l.kelly)b.push('Quarter-Kelly stake: '+(l.kelly*100).toFixed(1)+'% of bankroll. Take at '+od(l.take)+' or better; edge gone at '+od(l.fair)+'.');
 else if(l.take!=null)b.push('Take at '+od(l.take)+' or better; edge gone at '+od(l.fair)+'.');
 return b.join(' ')}
function table(legs,opt){opt=opt||{};if(!legs.length)return '';
 return '<div class="tw"><table class="pk"><thead><tr><th>Pick</th><th>Price</th><th>Chance</th><th>Edge</th></tr></thead><tbody>'+legs.map(function(l){
  var e=l.edge,ap='';if(opt.approve&&l.kelly){var sp0=opt.sport||l.sport||'nfl',key=sp0+'|'+l.p+'|'+l.m+'|'+(l.gid||''),w=BOOKS.w[wid('single-'+key)];ap=w?' <span class="lockd">Booked '+money(w.stake)+' at '+od(w.odds)+' \u00b7 locked</span>':' <button class="act mini" data-key="'+esc(key)+'" data-sport="'+sp0+'" data-label="'+esc((l.stat==='ml'||l.stat==='spread'?'':l.p+' ')+l.m)+'" data-odds="'+l.odds+'" data-prob="'+l.prob+'" data-kelly="'+l.kelly+'" data-kick="'+esc(l.kick||'')+'">I bet this</button>'}
  return '<tr><td>'+who(l)+vs(l)+(l.r===1?' <b class="pos">Hit</b>':l.r===0?' <b class="neg">Miss</b>':l.r===2?' <span class="note">Void</span>':'')+(opt.time?'<span class="note"> · '+when(l.kick)+'</span>':'')+'</td><td>'+od(l.odds)+(l.est?'<span class="est">EST</span>':'')+(l.odds!=null?'<span class="est">DK</span>':'')+'</td><td>'+pc(l.prob)+'</td><td class="'+(e==null?'':(e>=0.02?'pos':(e<0?'neg':'')))+'">'+ed(e)+'</td></tr><tr class="why"><td colspan="4">'+why(l)+ap+'</td></tr>'}).join('')+'</tbody></table></div>'}
function bindApprove(el,after){el.querySelectorAll('.act.mini').forEach(function(b){b.onclick=function(){var k=b.dataset.key,id=wid('single-'+k);
 if(BOOKS.w[id])return;
 farbAsk({kind:'single',ref:k,sport:b.dataset.sport,title:b.dataset.label,analyst:DEPT[b.dataset.sport]||'Desk report',legs:[b.dataset.label],odds:+b.dataset.odds,
  suggest:Math.max(1,Math.round(BOOKS.bank*(+b.dataset.kelly||0))),why:'Quarter-Kelly says $'+Math.max(1,Math.round(BOOKS.bank*(+b.dataset.kelly||0)))+' on a $'+BOOKS.bank.toLocaleString()+' bankroll.',kick:b.dataset.kick||null,done:after});
 try{det.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}}})}

// ---------------- Farb's books: wagers live in the artifact's own store when it is available, this browser otherwise
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var BOOKS={w:{},bank:1000,db:null,src:'browser',hooks:[]};
(function(){var c=store.get('pp-books-cache',null);if(c){BOOKS.w=c.w||{};BOOKS.bank=c.bank||1000}})();
function payout(a){a=+a;return a>0?a/100:100/-a}
function wid(s){return String(s).replace(/[^A-Za-z0-9_\-.~:@+]/g,'_').slice(0,180)}
function syncDec(){Object.keys(DEC).forEach(function(k){if(DEC[k]==='yes'&&!BOOKS.w[wid('ticket-'+k)])delete DEC[k]});Object.keys(BOOKS.w).forEach(function(k){var w=BOOKS.w[k];if(w.kind==='ticket')DEC[w.ref]='yes'});store.set('pp-dec',DEC)}
// ---------------- tabs: one section on screen at a time
var TABS=['picks','metrics','office','more'],TALIAS={books:'metrics',bets:'metrics',leaderboard:'metrics',reviews:'metrics',inbox:'office',desks:'more'};
function showTab(n,push){n=TALIAS[n]||n;if(TABS.indexOf(n)<0)n='picks';document.querySelectorAll('[data-tab]').forEach(function(el){if(el.tagName==='BUTTON')el.classList.toggle('on',el.dataset.tab===n);else el.classList.toggle('off',el.dataset.tab!==n)});
 if(push!==false){try{if(location.hash!=='#'+n)history.replaceState(null,'','#'+n)}catch(e){}}}
(function(){var bar=document.getElementById('tabs');if(!bar)return;bar.querySelectorAll('button').forEach(function(b){b.onclick=function(){showTab(b.dataset.tab);try{window.scrollTo({top:0,behavior:'auto'})}catch(e){}}});
 showTab((location.hash||'').slice(1)||'picks',false);window.addEventListener('hashchange',function(){showTab((location.hash||'').slice(1),false)})})();
// ---------------- leaderboard
function deptOf(n){n=String(n).replace(/^TEMP-/,'');return /HOOPS|SWISH|VERA/.test(n)?'nba':/CAGE|VIC-/.test(n)?'ufc':/NOONAN|DEAN|FRANKIE|DUSTY/.test(n)?'cfb':'nfl'}
function leaders(){var rows={};function R(n){return rows[n]||(rows[n]={name:n,n:0,won:0,lost:0,legs:0,hit:0,exp:0,flat:0,mine:0,bets:0,open:0,td:0})}
 if(typeof BOTHIST!=='undefined')Object.keys(BOTHIST).forEach(function(n){BOTHIST[n].forEach(function(x){if((x.d||'')<'2026-12-22'||(x.r!=='won'&&x.r!=='lost'))return;var r=R(n);if(x.k==='value'){r.sg=1;x.legs.forEach(function(l){if(l.r===1||l.r===0){r.legs++;r.hit+=l.r;r.exp+=l.pr||0;r.flat+=l.r?10*payout(l.o||-110):-10}});return}r.n++;if(x.r==='won')r.won++;else r.lost++;r.exp+=x.h||0;if(x.am)r.flat+=x.r==='won'?10*payout(x.am):-10;x.legs.forEach(function(l){if(l.r===1||l.r===0){r.legs++;r.hit+=l.r}})})});
 if(typeof BOOKS!=='undefined')Object.keys(BOOKS.w).forEach(function(id){var w=BOOKS.w[id];if(!w.analyst)return;var r=R(w.analyst),st=wStatus(w);if(st==='pending')r.open++;else{r.mine+=wPL(w);r.bets++}});
 if(typeof P!=='undefined')P.forEach(function(x){if(x.legs.length)R(keyOf(x))});
 return Object.keys(rows).map(function(k){return rows[k]}).sort(function(a,b){return (b.mine-a.mine)||(b.flat-a.flat)||((b.hit-b.exp)-(a.hit-a.exp))||(b.won-a.won)})}
function money0(v){return (v<0?'-$':'+$')+Math.abs(v).toFixed(2)}
// ---- each analyst's parlay history: every ticket they pitched, how it went, and what you had on it
function histOf(n){return (typeof BOTHIST!=='undefined'&&BOTHIST[n])||[]}
function hDay(k){try{return new Date(k).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'America/New_York'})}catch(e){return ''}}
function histHTML(n,open){var H=histOf(n);if(!H.length)return '<details class="hist"'+(open?' open':'')+'><summary>Parlay history</summary><p class="note">No tickets on file yet. History starts with the first ticket graded after Dec 13.</p></details>';
 var mine=Object.keys(BOOKS.w).map(function(k){return BOOKS.w[k]}),g=H.filter(function(x){return x.r==='won'||x.r==='lost'}),won=g.filter(function(x){return x.r==='won'}).length,lh=0,ln=0,le=0,flat=0,you=0,yb=0;
 g.forEach(function(x){x.legs.forEach(function(l){if(l.r===0||l.r===1){ln++;lh+=l.r;le+=l.pr||0}});if(x.am&&x.k!=='value')flat+=x.r==='won'?10*dec(x.am)-10:-10});
 var rows=H.map(function(x){var ws=mine.filter(function(w){return w.ref===x.id||(w.ref&&w.ref.indexOf(x.id+'~')===0)}),st=x.r||(Date.parse(x.d)<Date.now()?'live':'pending'),
   chip='<span class="hc '+st+'">'+({won:'Won',lost:'Lost',void:'Void',live:'Live',pending:'Upcoming'})[st]+'</span>',hit=x.legs.filter(function(l){return l.r===1}).length,done=x.legs.filter(function(l){return l.r===0||l.r===1}).length;
  var yours=ws.map(function(w){var s2=wStatus(w),p=s2==='won'?w.stake*(dec(w.odds)-1):s2==='lost'?-w.stake:null;if(p!=null){you+=p;yb++}return '<span class="yb">You: '+money(w.stake)+' at '+od(w.odds)+(p!=null?' <b class="'+(p>=0?'pos':'neg')+'">'+money0(p)+'</b>':'')+'</span>'}).join(' ');
  var cur=x.legs.map(function(l){return l.p+' '+l.m}),diff=ws.filter(function(w){var bl=bookedLegs(w);return bl.length!==cur.length||bl.some(function(t){return cur.indexOf(t)<0})});
  var yl=diff.map(function(w){var r=(typeof RESULTS!=='undefined'&&RESULTS[w.ref])||null;return '<p class="note" style="margin:6px 12px 2px">Your bet had different legs than his final ticket:</p><ul class="hlegs">'+bookedLegs(w).map(function(t){var g=legRes(r,t),rr=g&&g.r!=null?g.r:null;return '<li><b class="'+(rr===1?'pos':rr===0?'neg':'note')+'">'+(rr===1?'\u2713':rr===0?'\u2717':'\u2022')+'</b> '+esc(t)+(g&&g.v!=null?' <span class="note">(went '+(+g.v)+')</span>':'')+'</li>'}).join('')+'</ul>'}).join('');
  return '<details class="hrow"><summary><span class="hday">'+hDay(x.d)+'</span><span class="htit">'+esc(x.t)+(yours?'<br>'+yours:'')+'</span><span class="hpr">'+(x.k==='value'?x.legs.length+' singles':od(x.am))+'<br><span class="note">'+(x.h?pc(x.h):'')+'</span></span><span class="hres">'+chip+(done?'<br><span class="note">'+hit+' of '+x.legs.length+' legs</span>':'')+'</span></summary>'+
   '<ul class="hlegs">'+x.legs.map(function(l){return '<li><b class="'+(l.r===1?'pos':l.r===0?'neg':'note')+'">'+(l.r===1?'\u2713':l.r===0?'\u2717':'\u2022')+'</b> '+(l.st==='ml'||l.st==='spread'?'':esc(l.p)+' ')+esc(l.m)+(l.v!=null?' <span class="note">(went '+(+l.v)+')</span>':'')+' <span class="note">'+od(l.o)+' \u00b7 '+pc(l.pr)+'</span></li>'}).join('')+'</ul>'+yl+'</details>'}).join('');
 var sum=g.length?won+'-'+(g.length-won)+' on parlays'+(ln?' \u00b7 '+lh+' of '+ln+' legs hit (expected '+le.toFixed(1)+')':'')+(flat?' \u00b7 flat $10 every ticket: <b class="'+(flat>=0?'pos':'neg')+'">'+money0(flat)+'</b>':'')+(yb?' \u00b7 your money: <b class="'+(you>=0?'pos':'neg')+'">'+money0(you)+'</b>':''):'Nothing graded yet.';
 return '<details class="hist"'+(open?' open':'')+'><summary>Parlay history <span class="note">('+H.length+' ticket'+(H.length===1?'':'s')+')</span></summary><p class="hsum">'+sum+'</p><div class="hlist">'+rows+'</div></details>'}
function openHist(n){var k=-1;P.forEach(function(x,j){if(k<0&&keyOf(x)===n)k=j});if(k>=0){pick(k);var d=det.querySelector('details.hist');if(d){d.open=true;try{d.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}}return}
 if(VIEW&&VIEW.select)VIEW.select(-1);det.innerHTML='<h3 class="bh">'+esc(shown(n))+'</h3><p class="note">No ticket on the floor right now.</p>'+histHTML(n,true);try{det.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}}
function drawLeader(){var el=document.getElementById('leader');if(!el)return;var L=leaders(),meta=document.getElementById('lbmeta');
 if(meta)meta.textContent='Ranked by the money you made on their bets, then flat $10 results';
 if(!L.length){el.innerHTML='<p class="note">Nobody has a graded ticket yet.</p>';return}
 var h='<div class="podium">'+[1,0,2].map(function(k){var r=L[k];if(!r)return '<div></div>';return '<div class="pod p'+(k+1)+'"><div class="rk">'+(k+1)+'</div><div class="nm">'+esc(shown(r.name))+'</div><div class="sub2">'+DEPT[deptOf(r.name)]+'</div><div class="big '+(r.bets?(r.mine>=0?'pos':'neg'):'')+'">'+(r.bets?money0(r.mine):'\u2014')+'</div><div class="sub2">'+(r.td?r.hit+' TDs of '+r.legs:r.sg?r.hit+'-'+(r.legs-r.hit)+' singles':r.won+'-'+r.lost+' parlays')+'</div></div>'}).join('')+'</div>';
 h+='<div class="tw"><table class="pk lb"><thead><tr><th>#</th><th>Analyst</th><th>Parlays hit</th><th>Legs hit</th><th>Flat $10</th><th>Your money</th></tr></thead><tbody>'+L.map(function(r,k){
  return '<tr><td>'+(k+1)+'</td><td><button class="lnk hbtn" data-n="'+esc(r.name)+'">'+esc(shown(r.name))+'</button> <span class="note">'+DEPT[deptOf(r.name)]+'</span></td><td>'+(r.td||r.sg?'\u2014':(r.n?r.won+' of '+r.n:'\u2014'))+'</td><td>'+(r.legs?r.hit+' of '+r.legs+' <span class="note">(exp '+r.exp.toFixed(1)+')</span>':'\u2014')+'</td><td class="'+(r.n&&!r.td?(r.flat>=0?'pos':'neg'):'')+'">'+(r.n&&!r.td?money0(r.flat):'\u2014')+'</td><td class="'+(r.bets?(r.mine>=0?'pos':'neg'):'')+'">'+(r.bets?money0(r.mine):'\u2014')+(r.open?' <span class="note">'+r.open+' open</span>':'')+'</td></tr>'}).join('')+'</tbody></table></div>';
 h+='<p class="note" style="margin:10px 0 0">Parlays hit counts each analyst\u2019s graded tickets. Flat $10 is what you\u2019d have if you bet $10 on every ticket they pitched. Your money comes from the bets you booked with Farb. Tap a name to see every ticket they\u2019ve pitched.</p>';
 el.innerHTML=h;el.querySelectorAll('.hbtn').forEach(function(b){b.onclick=function(){openHist(b.dataset.n)}})}
function booksChanged(){store.set('pp-books-cache',{w:BOOKS.w,bank:BOOKS.bank});syncDec();BOOKS.hooks.forEach(function(f){try{f()}catch(e){}})}
function dbSet(path,v){if(BOOKS.db)BOOKS.db.doc(path).set(v).catch(function(){})}
function putWager(w){w.local=!BOOKS.db;BOOKS.w[w.id]=w;booksChanged();if(BOOKS.db){var c=JSON.parse(JSON.stringify(w));delete c.local;dbSet('wagers/'+w.id,c)}}
function patchWager(id,patch){var w=BOOKS.w[id];if(!w)return;for(var k in patch){if(patch[k]==null)delete w[k];else w[k]=patch[k]}booksChanged();if(BOOKS.db){var c=JSON.parse(JSON.stringify(w));delete c.local;dbSet('wagers/'+id,c)}}
function dropWager(id){/* a logged bet you didn't really place: keep a copy under wagers_removed, then take it off the books */var w=BOOKS.w[id];if(!w)return;
 if(BOOKS.db){var c=JSON.parse(JSON.stringify(w));delete c.local;c.removed=new Date().toISOString();c.why='removed by you';BOOKS.db.doc('wagers_removed/'+id).set(c).then(function(){return BOOKS.db.doc('wagers/'+id).delete()}).catch(function(){})}
 delete BOOKS.w[id];booksChanged()}
function setBank(v){BOOKS.bank=v;booksChanged();dbSet('books/settings',{bank:v})}
function wStatus(w){if(w.manual)return w.manual;if(w.shadow)return gradeShadow(w);if(w.kind==='ticket'){var r=(typeof RESULTS!=='undefined'&&RESULTS[w.ref])||null;return gradeBooked(w,r)}if(w.vt){var vr=(typeof RESULTS!=='undefined'&&RESULTS[w.vt])||null,vg=legRes(vr,w.legs[0]);return vg&&vg.r===1?'won':vg&&vg.r===0?'lost':vg&&vg.r===2?'void':'pending'}
 if(w.td){var tr=(typeof RESULTS!=='undefined'&&RESULTS[w.td])||null,lg=tr&&tr.legs.filter(function(l){return l.p===w.player})[0];return lg&&lg.r===1?'won':lg&&lg.r===0?'lost':lg&&lg.r===2?'void':'pending'}
 var s=(typeof SINGLES_RES!=='undefined')?SINGLES_RES[w.ref]:undefined;return s===1?'won':s===0?'lost':s===2?'void':'pending'}
function bookedLegs(w){return (w.legs||[]).filter(function(s){return !/ \(yours\)$/.test(s)})}
function legRes(r,s){if(!r)return null;var all=(r.legs||[]).concat(r.alt||[]);for(var k=0;k<all.length;k++){var l=all[k];if(l.p+' '+l.m===s||l.m===s)return l}return null}
function gradeBooked(w,r){if(!r)return 'pending';var rs=bookedLegs(w).map(function(s){var g=legRes(r,s);return g&&g.r!=null?g.r:null});
 if(!rs.length)return r.res||'pending';if(rs.some(function(x){return x===0}))return 'lost';if(rs.some(function(x){return x==null}))return 'pending';if(w.custom)return 'pending';if(rs.every(function(x){return x===2}))return 'void';return 'won'}
// ---------------- UFC shadow: the fight bots follow the boss's own picks
function nameKey(n){return String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.'\u2019\-]/g,' ').split(/\s+/).filter(function(p){return p&&['jr','sr','ii','iii','iv','v'].indexOf(p)<0}).join(' ')}
function fighterOf(leg){var t=String(leg).trim();if(/\b(by|over|under|rounds?|ko|tko|sub|submission|decision|inside|distance|draw)\b/i.test(t.replace(/\b(to win|ml|moneyline|wins?)\b/ig,'')))return null;
 var n=t.replace(/\s*\((yours|[+-]\d+)\)\s*$/i,'').replace(/\b(to win|moneyline|ml|wins?)\b\.?/ig,'').replace(/[+-]\d{3,4}\s*$/,'').trim();return n?nameKey(n):null}
function gradeShadow(w){var rs=(typeof UFCRES!=='undefined')?UFCRES:{},since=(w.placed||'').slice(0,10),out=w.legs.map(function(l){var k=fighterOf(l),r=k&&rs[k];if(!r||(since&&r.d<shiftDay(since,-1)))return null;return r.r==='won'?1:r.r==='lost'?0:2});
 if(out.some(function(x){return x===0}))return 'lost';if(out.some(function(x){return x==null}))return 'pending';if(out.every(function(x){return x===2}))return 'void';return 'won'}
function shiftDay(d,n){var t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)}
function shadowBets(){return Object.keys(BOOKS.w).map(function(k){return BOOKS.w[k]}).filter(function(w){return w.shadow}).sort(function(a,b){return (b.placed||'')<(a.placed||'')?-1:1})}
function ufcModel(leg){var k=fighterOf(leg);if(!k)return null;var all=[];P.forEach(function(x){if(x.sport==='ufc')all=all.concat(x.legs||[],x.past||[])});if(typeof BOARD!=='undefined'&&BOARD.ufc)all=all.concat(BOARD.ufc.picks||[],BOARD.ufc.pass||[]);
 for(var q=0;q<all.length;q++){if(nameKey(all[q].p)===k&&all[q].prob)return all[q]}return null}
function shadowMeeting(x){var st=staff(x),nm=st[0],bets=shadowBets(),open=bets.filter(function(w){return wStatus(w)==='pending'}),done=bets.filter(function(w){var s2=wStatus(w);return s2==='won'||s2==='lost'}),
  pl=done.reduce(function(a,w){return a+wPL(w)},0),won=done.filter(function(w){return wStatus(w)==='won'}).length;
 var h='<div class="meet"><div class="who">'+avatar(x)+'<div><b class="sgt" style="margin:0">'+nm+'</b><span class="note">'+st[1]+' \u00b7 shadowing you</span></div></div><div class="say"><p class="quote">\u201c'+(open.length?'Boss, I\u2019m riding with you. You have '+open.length+' UFC bet'+(open.length===1?'':'s')+' open. I\u2019ll track them and grade them off the results.':'Boss, the fight desk follows your picks now. Log what you bet and I\u2019ll ride with it.')+(done.length?' Your UFC record with us: '+won+'-'+(done.length-won)+', '+money(pl,true)+'.':'')+'\u201d</p></div></div>';
 open.forEach(function(w){h+='<div class="yourbet"><h3 class="bh">'+esc(w.title)+' \u00b7 locked</h3><p class="note" style="margin:0 0 8px">'+money(w.stake)+' at '+od(w.odds)+', pays '+money(w.stake*(1+payout(w.odds)))+'.</p><ul class="plain">'+w.legs.map(function(l){var m=ufcModel(l);return '<li>'+esc(l)+(m?' <span class="note">our model: '+pc(m.prob)+(m.odds!=null?' at '+od(m.odds):'')+'</span>':'')+'</li>'}).join('')+'</ul></div>'});
 h+='<h3 class="bh">Log a UFC bet you placed</h3><div class="gform shadowf"><label class="wide">Legs, one per line<textarea id="shl" rows="3" placeholder="Steve Garcia to win&#10;Merab Dvalishvili to win"></textarea></label><label>Price <input id="sho" type="text" placeholder="+240"></label><label>Stake <span class="cur">$</span><input id="shs" type="number" min="1" step="1" inputmode="decimal" placeholder="10"></label><button class="act yes" id="shbook">Log it</button><span class="note" id="sherr"></span></div>'+
  '<p class="note" style="margin:6px 0 0">Write winners as \u201cName to win\u201d and Farb grades them off the results. Anything else (method, rounds) you mark won or lost once in the books. Logged bets lock like every other bet.</p>';
 if(done.length)h+='<h3 class="bh">Settled</h3><ul class="plain">'+done.slice(0,8).map(function(w){var s2=wStatus(w);return '<li>'+esc(w.legs.join(' + '))+' \u00b7 '+money(w.stake)+' at '+od(w.odds)+' <b class="'+(s2==='won'?'pos':'neg')+'">'+s2+'</b></li>'}).join('')+'</ul>';
 return h}
function bindShadow(x,again){var b=document.getElementById('shbook');if(!b)return;b.onclick=function(){var legs=document.getElementById('shl').value.split(/\n+/).map(function(t){return t.trim()}).filter(Boolean),a=parseOdds(document.getElementById('sho').value),st=+document.getElementById('shs').value,err=document.getElementById('sherr');
  if(!legs.length){err.textContent='Put in at least one leg.';return}if(!a){err.textContent='Put in the price you got, like +240.';return}if(!(st>0)){err.textContent='Put in the stake.';return}
  var auto=legs.filter(function(l){return fighterOf(l)}).length,id=wid('shadow-'+Date.now());
  putWager({id:id,kind:legs.length>1?'ticket':'single',shadow:true,ref:'shadow|'+id,sport:'ufc',title:legs.length>1?'Your UFC parlay':'Your UFC pick',analyst:legs.length>1?'CAGE-1':'VIC-3',legs:legs,stake:Math.round(st*100)/100,odds:a,placed:new Date().toISOString(),kick:null,custom:(legs.length-auto)||null});again()}}
function legText(l){return (l.stat==='ml'||l.stat==='spread'?'':l.p+' ')+l.m}
function betsOn(x){var nm=keyOf(x),kx=x.kick?Date.parse(x.kick):0;return Object.keys(BOOKS.w).map(function(k){return BOOKS.w[k]}).filter(function(w){if(w.kind!=='ticket')return false;if(w.ref===x.id)return true;
  if(w.analyst!==nm||(w.sport||'nfl')!==(x.sport||'nfl'))return false;var kw=w.kick?Date.parse(w.kick):0;return wStatus(w)==='pending'||Math.abs(kw-kx)<36e5*30}).sort(function(a,b){return (a.placed||'')<(b.placed||'')?-1:1})}
function sameLegs(w,x){var cur=x.legs.map(legText),bl=bookedLegs(w);return bl.length===cur.length&&bl.every(function(s){return cur.indexOf(s)>=0})}
function lockedLegs(w,x){if(w.snap)return w.snap;var pool=(x.legs||[]).concat(x.past||[],(typeof TLEGS!=='undefined'&&TLEGS[w.ref])||[]);return w.legs.map(function(s){var y=/ \(yours\)$/.test(s);for(var k=0;k<pool.length;k++)if(legText(pool[k])===s)return pool[k];return {p:s.replace(/ \(yours\)$/,''),m:'',yours:y}})}
function lockedBox(w,x,st){var rr=(typeof RESULTS!=='undefined'&&RESULTS[w.ref])||null,ls=lockedLegs(w,x),s=wStatus(w),hit=1,ok=true;
 var rows=ls.map(function(l){var t=l.m?legText(l):l.p,g=legRes(rr,t);if(l.prob)hit*=l.prob;else ok=false;
  return '<tr><td>'+(l.m?who(l)+(l.tm&&l.opp?vs(l):''):'<b>'+esc(l.p)+'</b>'+(l.yours?' <span class="note">yours</span>':''))+(g&&g.r===1?' <b class="pos">Hit</b>':g&&g.r===0?' <b class="neg">Miss</b>':g&&g.r===2?' <span class="note">Void</span>':'')+'</td><td>'+(l.odds!=null?od(l.odds):'\u2014')+'</td><td>'+(l.prob?pc(l.prob):'\u2014')+'</td></tr>'}).join('');
 return '<div class="yourbet"><h3 class="bh">Your bet \u00b7 locked</h3><p class="note" style="margin:0 0 8px">'+esc(tShown(w))+'. '+money(w.stake)+' at '+od(w.odds)+', booked '+new Date(w.placed).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+'. Pays '+money(w.stake*(1+payout(w.odds)))+' if it hits'+(ok&&ls.length?', and our numbers gave it '+pc(hit)+' when you placed it':'')+'. '+(s==='pending'?'Open.':'Settled: '+s+'.')+'</p><div class="tw"><table class="pk"><thead><tr><th>Leg</th><th>Price</th><th>Chance</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'}

function wPL(w){var s=wStatus(w);return s==='won'?w.stake*payout(w.odds):s==='lost'?-w.stake:0}
function money(v,sign){var a=Math.abs(v),s=a>=1000?Math.round(a).toLocaleString():(a%1?a.toFixed(2):String(a));return (v<0?'−$':(sign&&v>0?'+$':'$'))+s}
function bookStats(){var ws=Object.keys(BOOKS.w).map(function(k){return BOOKS.w[k]});var sett=ws.filter(function(w){var s=wStatus(w);return s==='won'||s==='lost'}),open=ws.filter(function(w){return wStatus(w)==='pending'});
 var pl=sett.reduce(function(a,w){return a+wPL(w)},0),risk=sett.reduce(function(a,w){return a+w.stake},0);
 return {ws:ws,sett:sett,open:open,pl:pl,roi:risk?pl/risk:null,bal:BOOKS.bank+pl,exposure:open.reduce(function(a,w){return a+w.stake},0),won:sett.filter(function(w){return wStatus(w)==='won'}).length,lost:sett.length-sett.filter(function(w){return wStatus(w)==='won'}).length}}
(function(){if(!window.claude||typeof claude.use!=='function')return;
 claude.use('db').then(function(db){if(!db)return;BOOKS.db=db;BOOKS.src='account';
  try{db.doc('briefings/latest').onSnapshot(function(sn){if(sn&&sn.exists){window.BRIEF=sn.data();try{drawPicks()}catch(e){}}},function(){})}catch(e){}
  db.collection('wagers').onSnapshot(function(s){if(s.metadata&&s.metadata.fromCache&&s.empty)return;var m={};s.docs.forEach(function(d){var v=d.data();if(v)m[d.id]=JSON.parse(JSON.stringify(v))});
   if(!BOOKS.synced&&!(s.metadata&&s.metadata.fromCache)){BOOKS.synced=true;Object.keys(BOOKS.w).forEach(function(k){var w=BOOKS.w[k];if(w.local&&!m[k]){var c=JSON.parse(JSON.stringify(w));delete c.local;m[k]=c;dbSet('wagers/'+k,c)}})}
   BOOKS.w=m;booksChanged()},function(){});
  db.doc('books/settings').onSnapshot(function(s){if(s.exists){var v=s.data();if(v&&typeof v.bank==='number'&&v.bank!==BOOKS.bank){BOOKS.bank=v.bank;booksChanged()}}},function(){});
 }).catch(function(){})})();

// Farb asks how much
function avatarC(c,visor){return '<svg viewBox="0 0 80 96" width="80" height="96" aria-hidden="true"><rect x="16" y="10" width="48" height="40" rx="11" fill="'+c+'"/>'+(visor?'<rect x="12" y="8" width="56" height="9" rx="3" fill="#2f7a4d"/>':'<circle cx="31" cy="28" r="8" fill="none" stroke="#0a0f0d" stroke-width="2.5"/><circle cx="49" cy="28" r="8" fill="none" stroke="#0a0f0d" stroke-width="2.5"/><path d="M39 28h2" stroke="#0a0f0d" stroke-width="2.5"/>')+'<circle cx="31" cy="28" r="3.5" fill="#0a0f0d"/><circle cx="49" cy="28" r="3.5" fill="#0a0f0d"/><path d="M31 39q9 '+(visor?'6':'3')+' 18 0" stroke="#0a0f0d" stroke-width="2.5" fill="none"/><rect x="18" y="54" width="44" height="40" rx="9" fill="'+c+'" opacity=".85"/><path d="M40 56l-5 7 5 26 5-26z" fill="'+(visor?'#2f7a4d':'#e3b23c')+'"/></svg>'}
function parseOdds(s){var v=parseFloat(String(s).replace(/[^0-9.+\-]/g,''));return isFinite(v)&&Math.abs(v)>=100?Math.round(v):null}
function farbAsk(o){if(VIEW&&VIEW.farb)VIEW.farb(true);
 var h='<div class="meet"><div class="who">'+avatarC('#d4af37',true)+'<div><b class="sgt" style="margin:0">FARB</b><span class="note">Accountant</span></div></div>';
 h+='<div class="say"><p class="quote">“Only log this if you actually placed it, boss. How much did you put on '+esc(o.title)+'? '+esc(o.why)+(o.take!=null?'':' If your book paid something other than '+od(o.odds)+', put in what you actually got so the books come out right.')+'”</p></div></div>';
 if(o.kind==='ticket'&&o.legs&&o.legs.length>1)h+='<fieldset class="glegs"><legend>Legs you bet <span class="note">untick any you left off</span></legend>'+o.legs.map(function(t,k){return '<label><input type="checkbox" class="glg" data-k="'+k+'" checked> '+esc(t)+'</label>'}).join('')+'</fieldset>';
 h+='<div class="gform"><label>Wager <span class="cur">$</span><input id="gstake" type="number" min="1" step="1" inputmode="decimal" value="'+o.suggest+'"></label><label>Price you got <input id="godds" type="text" inputmode="text" value="'+od(o.odds)+'"></label><span id="gpay" class="note"></span></div>';
 h+='<label class="gconf"><input type="checkbox" id="gconf"> I placed this bet on my sportsbook</label><div class="decide"><button class="act yes" id="gbook" disabled>Log my bet</button><button class="act clr" id="gcancel">Never mind</button><span class="note" id="gerr"></span></div><p class="note" style="margin:6px 0 0">Only bets you log count toward your profit. The bot\u2019s legs stay locked once it\u2019s logged. If you log one by mistake, remove it under Metrics.</p>';
 det.innerHTML=h;var st=document.getElementById('gstake'),odd=document.getElementById('godds'),pay=document.getElementById('gpay'),err=document.getElementById('gerr');
 function upd(){var s=+st.value,a=parseOdds(odd.value);pay.textContent=(s>0&&a)?'Pays '+money(s*(1+payout(a)))+' back if it hits ('+money(s*payout(a),true)+' profit).':'';}
 st.oninput=odd.oninput=upd;upd();var gc=document.getElementById('gconf'),gb=document.getElementById('gbook');gc.onchange=function(){gb.disabled=!gc.checked};try{st.focus({preventScroll:true})}catch(e){}
 document.getElementById('gcancel').onclick=function(){if(VIEW&&VIEW.farb)VIEW.farb(false);if(o.back)o.back();else det.innerHTML='<p class="note" style="padding:8px 0">Farb put his pencil down.</p>'};
 document.getElementById('gbook').onclick=function(){if(!document.getElementById('gconf').checked){err.textContent='Tick the box once the bet is actually in.';return}var s=Math.round((+st.value)*100)/100,a=parseOdds(odd.value);
  if(!(s>0)){err.textContent='Farb needs a wager above $0.';return}if(!a){err.textContent='Farb needs a price like +457 or -110.';return}
  if(o.take!=null&&payout(a)<payout(o.take)&&!o.warned){o.warned=true;err.textContent='That pays worse than '+od(o.take)+', the worst price with a +2 edge left. Tap Book it again if you want it anyway.';return}
  var boxes=[].slice.call(document.querySelectorAll('.glg')),keep=boxes.length?boxes.filter(function(c){return c.checked}).map(function(c){return +c.dataset.k}):(o.legs||[]).map(function(_,k){return k});
  if(o.legs&&o.legs.length&&!keep.length){err.textContent='Keep at least one leg.';return}
  var kl=o.legs?keep.map(function(k){return o.legs[k]}):o.legs,dropN=o.legs?o.legs.length-keep.length:0,yours=kl?kl.filter(function(t){return / \(yours\)$/.test(t)}).length:0;
  var w={id:wid(o.id||(o.kind+'-'+o.ref)),kind:o.kind,ref:o.ref,sport:o.sport,title:o.title+(dropN?' \u00b7 you dropped '+dropN+' leg'+(dropN>1?'s':''):''),analyst:o.analyst,legs:kl,stake:s,odds:a,placed:new Date().toISOString(),kick:o.kick||null};if(o.custom)w.custom=yours||null;if(dropN)w.dropped=o.legs.filter(function(_,k){return keep.indexOf(k)<0});if(o.td){w.td=o.td;w.player=o.player}if(o.vt)w.vt=o.vt;if(o.snap)w.snap=boxes.length?keep.map(function(k){return o.snap[k]}).filter(Boolean):o.snap;
  putWager(w);if(o.done)o.done();if(VIEW&&VIEW.farb)VIEW.farb(false);var b=bookStats();
  det.innerHTML='<div class="meet"><div class="who">'+avatarC('#d4af37',true)+'<div><b class="sgt" style="margin:0">FARB</b><span class="note">Accountant</span></div></div><div class="say"><p class="quote">“Booked. '+money(s)+' at '+od(a)+' on '+esc(o.title)+'. If it hits we collect '+money(s*(1+payout(a)))+'. That puts '+money(b.exposure)+' on the table across '+b.open.length+' open bet'+(b.open.length===1?'':'s')+'.”</p></div></div>'+(o.back?'<p><button class="act clr" id="gback">Back to the meeting</button></p>':'');
  var gb=document.getElementById('gback');if(gb)gb.onclick=o.back}}

// ---------------- the CEO's office
var P=PARLAYS.filter(function(x){return x.sport!=="nba"});
var DEC=store.get('pp-dec',{});
var CSSC0={nfl:'#3f8f5f',nba:'#d9682b',ufc:'#8c8f96',cfb:'#b3262e'};
var DEPT={nfl:'NFL desk',nba:'NBA desk',ufc:'Fight desk',cfb:'College desk'};
var DCOL={nfl:'var(--turf)',nba:'var(--nba)',ufc:'var(--ufc)',cfb:'var(--cfb)'};
// each analyst goes by their athlete persona on screen; records and bets keep the analyst's id underneath
// every betting bot goes by Player-SPORT-SLATE: the athlete they play as, their sport, and the slate they cover
var BOTSLATE={'THAD-9':['NFL','THU'],'FRED-2':['NFL','FRI'],'SADIE-4':['NFL','SAT'],'EARLY-ED':['NFL','SUN1PM'],'LOU-4':['NFL','SUN4PM'],'NINA-3':['NFL','SNF'],'MONTY-8':['NFL','MNF'],
 'TEDDY-6':['NFL','TD'],'POPS':['NFL','FAMILY'],'VINNY-1':['NFL','VALUE'],'HOOPS-7':['NBA','NIGHTLY'],'SWISH-3':['NBA','GAME'],'VERA-2':['NBA','VALUE'],'CAGE-1':['UFC','CARD'],'VIC-3':['UFC','VALUE'],
 'HOLLY-1':['NFL','DAYEARLY'],'TINSEL-4':['NFL','DAYLATE'],'DEAN-4':['CFB','AFTN'],'NOONAN-2':['CFB','NOON'],'FRANKIE-5':['CFB','FRI'],'DUSTY-6':['CFB','NIGHT']};
function shown(id){var p=(typeof PERSONAS!=='undefined')&&PERSONAS[id],sl=BOTSLATE[id];if(!sl)return p&&p.name?p.name:id;
 var nm=p&&p.name?String(p.name).split('-')[0]:String(id).split('-')[0];return nm+'-'+sl[0]+'-'+sl[1]}
function staff(x){var r=staffRaw(x);return [shown(r[0]),r[1]]}
function tShown(w){return w.analyst?String(w.title||'').split(w.analyst).join(shown(w.analyst)):w.title}
function keyOf(x){var r=staffRaw(x)[0];if(!x._shame&&typeof SHAMED!=='undefined'&&SHAMED[r])return 'TEMP-'+(r.split('-')[1]||'0');return r}
function staffRaw(x){var t=x.title,s=x.sport||'nfl';
 if(x.kind==='family')return ['POPS','Feed the Family desk'];if(x.kind==='td')return ['TEDDY-6','Touchdown desk'];
 if(x.kind==='value')return s==='nba'?['VERA-2','NBA value desk']:s==='ufc'?['VIC-3','Fight value desk']:['VINNY-1','NFL value desk'];
 if(s==='cfb'){if(/afternoon/.test(t))return ['DEAN-4','College afternoon analyst'];if(/noon/.test(t))return ['NOONAN-2','College noon analyst'];if(/Friday/.test(t))return ['FRANKIE-5','College Friday night analyst'];return ['DUSTY-6','College night analyst']}
 if(s==='nba')return x.kind==='game'?['SWISH-3','Single-game specialist']:['HOOPS-7','Head of NBA nights'];
 if(s==='ufc')return ['CAGE-1','Fight desk lead'];
 if(/^\w+day \d{1,2}(:\d\d)? [AP]M:/.test(t))return /^\w+day ((1[0-2]|[1-3])(:\d\d)? PM|\d{1,2}(:\d\d)? AM)/.test(t)?['HOLLY-1','Day-game analyst (early)']:['TINSEL-4','Day-game analyst (late)'];
 if(/Thursday/.test(t))return ['THAD-9','Thursday night analyst'];if(/Friday/.test(t))return ['FRED-2','Friday night analyst'];if(/Saturday/.test(t))return ['SADIE-4','Saturday analyst'];
 if(/Monday/.test(t))return ['MONTY-8','Monday night analyst'];if(/Sunday Night/.test(t))return ['NINA-3','Sunday night analyst'];if(/1 PM/.test(t))return ['EARLY-ED','Early-window analyst'];if(/4 PM/.test(t))return ['LOU-4','Late-window analyst'];return ['BOT','Analyst']}
function sub(x){var m=x.title.match(/: (.+)$/);if(m&&x.kind==='game')return m[1];if(x.sport==='nba'&&x.kind==='game')return x.title.replace('NBA ','');if(x.sport==='ufc')return x.title.replace(/^UFC Fight Night: /,'').slice(0,28);return x.title.replace(/ \(.*\)/,'').replace('College ','')}
var PARDON=(function(){try{return JSON.parse(localStorage.getItem('pp-pardon')||'[]')}catch(e){return []}})();
// a bot hangs only when YOU had money on his parlay and that bet lost
function shameOK(s){return Object.keys(BOOKS.w).some(function(k){var w=BOOKS.w[k];return w&&(w.ref===s.id||(w.ref&&w.ref.indexOf(s.id+'~')===0))&&wStatus(w)==='lost'})}
var SH=(typeof SHAME!=='undefined'?SHAME:[]).filter(function(s){var a=staffRaw(s)[0];return PARDON.indexOf(s.id)<0&&shameOK(s)&&!P.some(function(x){return !x._shame&&x.legs&&x.legs.length&&staffRaw(x)[0]===a})});
SH.forEach(function(s){s._shame=true;s.legs.forEach(function(l){l.sport=s.sport})});
var SHAMED={};
function fname(n){n=n.split('-')[0];return n.charAt(0)+n.slice(1).toLowerCase()}
var _staff=staff;staff=function(x){var k=keyOf(x);if(/^TEMP-/.test(k))return [k,'Covering for '+fname(shown(staffRaw(x)[0]))];return _staff(x)};
function record(s){var w=null;Object.keys(BOOKS.w).forEach(function(k){var x=BOOKS.w[k];if(x&&(x.ref===s.id||(x.ref&&x.ref.indexOf(s.id+'~')===0)))w=x});
 if(w&&typeof RESULTS!=='undefined'&&RESULTS[w.ref]){var g=bookedLegs(w).map(function(t){var l=legRes(RESULTS[w.ref],t);return l?l.r:null}).filter(function(v){return v===0||v===1});if(g.length)return g.filter(function(v){return v===1}).length+' for '+g.length}
 var r=s.legs.filter(function(l){return l.r===0||l.r===1});return r.filter(function(l){return l.r===1}).length+' for '+r.length}
function needed(l){var m=l.m.match(/^(Over|Under) ([\d.]+)/);if(m)return (m[1]==='Over'?'more than ':'under ')+m[2];var n=l.m.match(/^(\d+)\+/);if(n)return n[1]+' or more';return l.m}
function jeers(s){var nm=fname(staff(s)[0]),out=['Shame!','Shame, '+nm+'.',record(s)+'? Brutal.','Clean out your desk, '+nm+'.','The price is the pick, '+nm+'.'];
 s.legs.forEach(function(l){if(l.r===0&&l.v!=null){var last=l.p.split(' ').slice(-1)[0];out.push(last+' got '+(+l.v)+', '+nm+'.');out.push('You trusted '+last+'?')}});return out}
function postmortem(k){var s=SH[k];if(!s)return;showTab('office');var st=staff(s),nm=fname(st[0]);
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
 window.drawKpis=function(){var b=bookStats(),today=P.filter(function(x){return x.legs.length&&ticketState(x)==='up'}).length;
  k.innerHTML='<div><div class="n">'+money(b.bal)+'</div><div class="l">bankroll</div></div>'+
   '<div><div class="n '+(b.pl>=0?'g':'')+'">'+money0(b.pl).replace('.00','')+'</div><div class="l">won or lost so far ('+b.won+'-'+b.lost+')</div></div>'+
   '<div><div class="n">'+b.open.length+'</div><div class="l">bets waiting on games'+(b.exposure?' ('+money(b.exposure)+' riding)':'')+'</div></div>'+
   '<div><div class="n">'+today+'</div><div class="l">pitches you can still bet</div></div>'};
 drawKpis();BOOKS.hooks.push(drawKpis)})();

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
// ---------------- your own legs on an analyst's ticket (kept in this browser until you book it)
var MINE=store.get('pp-mine',{});
function mine(x){return MINE[x.id]||[]}
function dec(a){return 1+payout(a)}
function toAm(b){return b>=2?Math.round((b-1)*100):Math.round(-100/(b-1))}
function mineP(l){return l.p!=null?l.p:(1/dec(l.odds))/1.0476}
function combo(x){var ls=mine(x),b=dec(x.book_am),hit=x.hit;ls.forEach(function(l){b*=dec(l.odds);hit*=mineP(l)});return {hit:hit,am:toAm(b),ret10:10*b,ev:hit*b-1,n:x.legs.length+ls.length,one:Math.round(1/hit)}}
function mineTable(x,locked){var ls=mine(x);if(!ls.length)return '';
 return '<h3 class="bh">Your legs</h3><div class="tw"><table class="pk"><thead><tr><th>Pick</th><th>Price</th><th>Chance</th><th>Edge</th></tr></thead><tbody>'+ls.map(function(l,j){var e=l.p!=null?l.p-1/dec(l.odds):null;
  return '<tr><td><b>Yours</b> '+esc(l.t)+'</td><td>'+od(l.odds)+'</td><td>'+pc(mineP(l))+'</td><td class="'+(e==null?'':(e>=0.02?'pos':(e<0?'neg':'')))+'">'+ed(e)+'</td></tr><tr class="why"><td colspan="4">'+(l.p!=null?'Your number: '+pc(l.p)+'. The price needs '+pc(1/dec(l.odds))+' to break even.':'No number from you, so the chance is the book’s price with the usual vig taken out, and no edge is claimed.')+' Our model doesn’t grade this one, so you settle it in Farb’s books.'+(locked?'':' <button class="act mini mdel" data-j="'+j+'">Remove</button>')+'</td></tr>'}).join('')+'</tbody></table></div>'}
function mineForm(){return '<div class="addleg"><button class="act clr" id="maddbtn">Add your own leg</button><div class="gform" id="mform" hidden><label>Pick <input id="mtxt" type="text" placeholder="Saquon Over 79.5 rush yds" maxlength="80" style="width:220px"></label><label>Price <input id="modds" type="text" inputmode="text" placeholder="-115"></label><label>Your chance <input id="mp" type="number" min="1" max="99" step="1" inputmode="decimal" placeholder="optional" style="width:90px"> %</label><button class="act yes" id="madd">Add to ticket</button><span class="note" id="merr"></span></div></div>'}

function liveOf(x){if(!x.live||!x.legs||!x.legs.length)return null;var h=x.legs.filter(function(l){return l.r===1}).length,m=x.legs.filter(function(l){return l.r===0}).length;return {hits:h,miss:m,n:x.legs.length,dead:m>0}}
function pitch(x){var st=staff(x),sp=x.sport||'nfl',roi=deptReview(sp),v=verdict(roi),lv=liveOf(x);
 if(lv)return lv.dead?'It\u2019s over for this one, boss. '+lv.hits+' of '+lv.n+' legs hit before one missed.':'We\u2019re live, boss. I\u2019m out there. '+lv.hits+' of '+lv.n+' legs have hit so far'+(lv.hits?', and I\u2019m getting stronger with every one.':'. The rest are still being played.');
 if(x.kind==='td'){if(!x.legs.length)return 'Nothing yet, boss. '+esc(x.why||'');var f=x.frozen?' These went in at kickoff, so this is the list we stand behind.':'';
  var mn=x.legs.filter(function(l){return l.mine}).map(function(l){return esc(l.p)}),pl=x.legs.filter(function(l){return l.plus})[0];
  return 'Boss, a five-leg anytime touchdown parlay for the week, one player per team.'+(mn.length?' '+mn.join(' and ')+(mn.length>1?' are':' is')+' your call and stays in.':'')+(pl?' '+esc(pl.p)+' is the plus-money shot with the best matchup.':'')+' Together they should score about '+(x.exp||0).toFixed(1)+' touchdowns. Our feed has no anytime TD prices, so I can\u2019t give you an edge. What I can give you is the chance they all score and the worst parlay price still worth taking. If your book pays less than that, pass.'+f}
 if(x.kind==='value'){if(!x.legs.length)return 'Nothing today, boss. '+esc(x.why||'');var n=x.legs.length;
  return 'Boss, '+(n===1?'one value single':n+' value singles')+'. '+(n===1?'It\u2019s':'Each one is')+' a straight bet on a side, no parlay. Our price beats the book\u2019s by at least 2 points on every one, at real DraftKings prices. Size them by quarter-Kelly and skip any your book has moved past the take price.'}
 if(x.kind==='family'){if(!x.legs.length)return 'Not yet, boss. '+esc(x.why||'');
  return 'Boss, Feed the Family is up. '+x.legs.length+' legs, one per game, and every one of them clears the +2 bar at a real DraftKings price. A dollar pays about '+money(x.book)+' back at '+od(x.book_am)+'. Our numbers say it hits about 1 in '+Math.round(x.one_in)+', '+(x.ev>=0?'which is a better price than fair':'which is a worse price than fair')+'. This is a lottery ticket. One dollar, no more, and we never call it a lock.'+(x.frozen?' It locked at the first kickoff.':'')}
 if(!x.legs.length)return 'Nothing worth your time today, boss. '+esc(x.why||'Nothing clears the +2 edge bar.')+' I’d rather bring you nothing than a bad bet.';
 if(x.noprice)return 'I’ve got '+x.legs.length+' college players who clear their numbers almost every week, but there are no prices posted, so I can’t tell you if any of it is worth money. Treat these as leads, not bets.';
 var s='Boss, I’ve got a '+x.legs.length+'-leg ticket on '+esc(sub(x))+'. Our numbers say it hits '+pc(x.hit)+' of the time, about 1 in '+x.one_in+'. Fair price is '+od(x.fair)+' and the book pays about '+od(x.book_am)+', so every $10 we put in is worth about $'+(10*(1+x.ev)).toFixed(2)+' on average ('+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'% EV).';
 if(x.ev<0)s+=' Honestly, that’s a losing price. I’d pass.';
 else if(x.hit<0.15)s+=' It’s a long shot, so keep it lottery-ticket small.';
 if(roi!=null&&roi<0)s+=' Full disclosure: my desk lost '+Math.abs(roi*100).toFixed(1)+'% when we replayed these rules on past games. Size this small.';
 if(x.est)s+=' A few prices are estimated, so check them first.';
 return s}
function tdParlay(x){var hit=1,b=1;x.legs.forEach(function(l){hit*=l.prob;b*=dec(l.take)});var fair=toAm(1/hit),take=toAm(b),bets=betsOn(x).filter(function(w){return w.ref===x.id}),h='';
 bets.forEach(function(w){h+=lockedBox(w,x,staff(x))});
 h+='<h3 class="bh">As one parlay</h3><div class="sum"><span><b>'+pc(hit)+'</b>all '+x.legs.length+' score</span><span><b>1 in '+Math.round(1/hit)+'</b></span><span><b>'+od(fair)+'</b>fair</span><span><b>'+od(take)+'</b>take at or better</span></div>';
 h+='<p class="note">Every leg is a different team, so the chances multiply. Lottery size only.</p>';
 if(!x.frozen&&!bets.some(function(w){return sameLegs(w,x)}))h+='<div style="margin:12px 0 0"><button class="act tdpar">'+(bets.length?'I bet this version too':'I bet this parlay')+'</button></div>';
 return h}
function tdMemo(x){return '<h3 class="bh">The picks</h3><div class="tw"><table class="pk"><thead><tr><th>Pick</th><th>Take at</th><th>Chance</th><th>Fair</th></tr></thead><tbody>'+x.legs.map(function(l,j){var w=BOOKS.w[wid('single-td|'+x.id+'|'+l.p)];
  return '<tr><td><b>'+esc(l.p)+'</b> anytime TD'+vs(l)+(l.mine?' <span class="lockd">Your pick</span>':'')+(l.plus?' <span class="lockd">Plus money</span>':'')+(l.r===1?' <b class="pos">Scored</b>':l.r===0?' <b class="neg">No TD</b>':'')+'</td><td>'+od(l.take)+'</td><td>'+pc(l.prob)+'</td><td>'+od(l.fair)+'</td></tr><tr class="why"><td colspan="4">'+(l.mine?'You swapped him in, so he stays on the card. ':'')+(l.plus?'The plus-money leg: of the scorers at +100 or longer, his matchup is the best. ':'')+esc(l.note||'')+(l.h!=null?' Scored in '+l.h+' of his last '+l.n+' games.':'')+(l.flag?' <b>Check:</b> '+esc(l.flag):'')+' Kickoff '+when(l.kick)+'.'+(w?' <span class="lockd">Booked single '+money(w.stake)+' at '+od(w.odds)+' \u00b7 locked</span>':'')+'</td></tr>'}).join('')+'</tbody></table></div>'+tdParlay(x)+'<p class="note">The chance comes from the team\u2019s implied points (spread and total), his share of the team\u2019s touchdowns this season, and how many TDs the defense gives up to his position. Most weeks one leg is plus money. This model has not been backtested against closing prices yet, so keep these small.</p>'}
function meeting(i){var x=P[i],st=staff(x),sp=x.sport||'nfl',v=verdict(deptReview(sp)),d=DEC[x.id];
 if(sp==='ufc')return shadowMeeting(x);
 if(x.kind==='value'){var nm=keyOf(x),h1='<div class="meet"><div class="who">'+avatar(x)+'<div><b class="sgt" style="margin:0">'+st[0]+'</b><span class="note">'+st[1]+'</span></div></div><div class="say"><p class="quote">\u201c'+pitch(x)+'\u201d</p><span class="note">'+esc(x.title)+(x.kick?' \u00b7 first game '+when(x.kick):'')+'</span></div></div>';
  var mineB=Object.keys(BOOKS.w).map(function(k){return BOOKS.w[k]}).filter(function(w){return w.analyst===nm&&w.vt&&(wStatus(w)==='pending'||Date.now()-Date.parse(w.placed)<864e5*2)}),cur=x.legs.map(legText),gone=mineB.filter(function(w){return cur.indexOf(w.legs[0])<0});
  if(gone.length)h1+='<div class="yourbet"><h3 class="bh">Your bets \u00b7 locked</h3><ul class="plain">'+gone.map(function(w){var s2=wStatus(w);return '<li>'+esc(w.legs[0])+' \u00b7 '+money(w.stake)+' at '+od(w.odds)+' <span class="note">'+(s2==='pending'?'open':s2)+'</span></li>'}).join('')+'</ul><p class="note" style="margin:6px 0 0">These are off '+fname(st[0])+'\u2019s list now (game started or the price moved). Your bets stay exactly as placed.</p></div>';
  if(!x.legs.length)return h1;
  h1+='<h3 class="bh">The picks</h3><div class="tw"><table class="pk"><thead><tr><th>Pick</th><th>Price</th><th>Chance</th><th>Edge</th></tr></thead><tbody>'+x.legs.map(function(l,j){var w=BOOKS.w[wid('single-val|'+x.id+'|'+legText(l))],e=l.edge;
   return '<tr><td>'+who(l)+vs(l)+(l.r===1?' <b class="pos">Won</b>':l.r===0?' <b class="neg">Lost</b>':'')+'<span class="note"> \u00b7 '+when(l.kick)+'</span></td><td>'+od(l.odds)+'<span class="est">DK</span></td><td>'+pc(l.prob)+'</td><td class="'+(e>=0.02?'pos':'')+'">'+ed(e)+'</td></tr><tr class="why"><td colspan="4">'+why(l)+(w?' <span class="lockd">Booked '+money(w.stake)+' at '+od(w.odds)+' \u00b7 locked</span>':' <button class="act mini vap" data-j="'+j+'">I bet this</button>')+'</td></tr>'}).join('')+'</tbody></table></div>'+stale();
  return h1}
 if(x.kind==='td'){var h0='<div class="meet"><div class="who">'+avatar(x)+'<div><b class="sgt" style="margin:0">'+st[0]+'</b><span class="note">'+st[1]+'</span></div></div><div class="say"><p class="quote">\u201c'+pitch(x)+'\u201d</p><span class="note">'+esc(x.title)+(x.kick?' \u00b7 first game '+when(x.kick):'')+'</span></div></div>';
  return h0+(x.legs.length?tdMemo(x)+stale():'')}
 var h='<div class="meet"><div class="who">'+avatar(x)+'<div><b class="sgt" style="margin:0">'+st[0]+'</b><span class="note">'+st[1]+'</span><br><span class="mu '+v[1]+'">'+DEPT[sp]+': '+v[0]+'</span></div></div>';
 h+='<div class="say"><p class="quote">“'+pitch(x)+'”</p><span class="note">'+esc(x.title)+' · '+when(x.kick)+'</span></div></div>';
 var bets=betsOn(x),bw=null;bets.forEach(function(w){h+=lockedBox(w,x,st);if(w.ref===x.id&&sameLegs(w,x)&&!bw)bw=w});
 if(bets.length&&!bw&&x.legs.length)h+='<p class="note" style="margin:12px 0 0">'+fname(st[0])+' has a new parlay since you placed yours, because prices and lines moved. Your bet above stays exactly as placed and gets graded on its own legs. This is his best parlay right now, as a separate pitch:</p>';
 if(x.legs.length&&!x.noprice&&!bw){h+='<h3 class="bh">'+(bets.length?fname(st[0])+'\u2019s new pitch':'The memo')+'</h3>'+table(x.legs);
  var ml=mine(x);
  h+=mineTable(x,!!bw);
  if(ml.length){var c=combo(x);h+='<p class="note" style="margin:10px 0 0">With your '+(ml.length===1?'leg':ml.length+' legs')+' added, the ticket is '+c.n+' legs:</p><div class="sum"><span><b>'+pc(c.hit)+'</b>to hit</span><span><b>1 in '+c.one+'</b></span><span><b>'+od(c.am)+'</b>book</span><span><b>$'+c.ret10.toFixed(2)+'</b>back on $10</span><span><b class="'+(c.ev>0?'pos':'neg')+'">'+(c.ev>=0?'+':'')+Math.round(c.ev*100)+'%</b>EV</span></div><p class="note">The chance treats your legs as separate from '+staff(x)[0]+'’s. If they’re in the same game and move together, the real number is different. '+fname(staff(x)[0])+'’s legs on their own:</p>'}
  h+='<div class="sum"><span><b>'+pc(x.hit)+'</b>to hit</span><span><b>1 in '+(x.one_in||'—')+'</b></span><span><b>'+od(x.fair)+'</b>fair</span><span><b>'+od(x.book_am)+'</b>'+(x.sgp?'est. book (SGP)':'book')+'</span><span><b>$'+x.ret10+'</b>back on $10</span><span><b class="'+(x.ev>0?'pos':'neg')+'">'+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'%</b>EV</span></div>';
  (x.corr||[]).forEach(function(c){h+='<div class="warn">Correlation: '+esc(c)+'</div>'});
  if(x.sgp)h+='<div class="warn">Same-game parlay: books trim these. The book number above is the multiplied price cut 20%. Check the real quote.</div>';
  (x.shared||[]).forEach(function(c){h+='<div class="warn bad">Shared leg: '+esc(c)+'</div>'});
  h+=stale();
  if(x.est)h+='<div class="warn">EST means DraftKings shows the line but ESPN does not show the price, so −110 is assumed. Each leg lists the worst price still worth taking.</div>';
  if(x.live){h+='<p class="note" style="margin:10px 0 0">This ticket is live. Its games have started, so there\u2019s nothing to approve. Legs mark Hit or Miss as the box scores come in.</p>'}else{h+=mineForm();
  h+='<div class="decide"><button class="act yes" data-d="yes">I bet this'+(bets.length?' one too':'')+'</button>'+(bets.length?'':'<button class="act no" data-d="no"'+(d==='no'?' aria-pressed="true"':'')+'>Pass</button>'+(d==='no'?'<button class="act clr" data-d="">Undo pass</button>':''))+'<span class="note">'+(d==='no'&&!bets.length?'Passed. '+st[0]+' will survive.':bets.length?'This would be a separate bet. Yours above doesn\u2019t change.':'Only tap this after the bet is in on your app. Liking a pick doesn\u2019t count it.')+'</span></div>'}}
 else if(x.noprice){h+='<ul class="bbl1" style="margin-top:10px">'+x.legs.map(function(l){return '<li><b>'+esc(l.p)+'</b> '+esc(l.m)+' <span class="note">'+esc(l.tm)+(l.ha==='@'?' at ':' vs ')+esc(l.opp)+' · hit '+l.h+' of '+l.n+' · about '+pc(l.prob)+'</span></li>'}).join('')+'</ul>'}
 return h}
function pick(i,scroll){if(VIEW)VIEW.select(i);det.innerHTML=meeting(i);try{det.insertAdjacentHTML('beforeend',histHTML(keyOf(P[i])))}catch(e){}var x0=P[i];if((x0.sport||'nfl')==='ufc')bindShadow(x0,function(){pick(i)});
 var mb=document.getElementById('maddbtn');if(mb)mb.onclick=function(){document.getElementById('mform').hidden=false;mb.hidden=true;try{document.getElementById('mtxt').focus({preventScroll:true})}catch(e){}};
 var ma=document.getElementById('madd');if(ma)ma.onclick=function(){var t=document.getElementById('mtxt').value.trim(),a=parseOdds(document.getElementById('modds').value),pv=document.getElementById('mp').value,err=document.getElementById('merr');
  if(!t){err.textContent='Write the pick, like Saquon Over 79.5 rush yds.';return}if(!a){err.textContent='Put in the price from your book, like -115 or +240.';return}
  var p=pv===''?null:+pv/100;if(p!=null&&!(p>0&&p<1)){err.textContent='Your chance has to be between 1 and 99.';return}
  (MINE[x0.id]=MINE[x0.id]||[]).push({t:t,odds:a,p:p});store.set('pp-mine',MINE);pick(i)};
 det.querySelectorAll('.mdel').forEach(function(b){b.onclick=function(){var ls=mine(x0);ls.splice(+b.dataset.j,1);if(!ls.length)delete MINE[x0.id];store.set('pp-mine',MINE);pick(i)}});
 det.querySelectorAll('.vap').forEach(function(b){b.onclick=function(){var l=x0.legs[+b.dataset.j],t=legText(l),id=wid('single-val|'+x0.id+'|'+t);if(BOOKS.w[id])return;var sg=Math.max(1,Math.round(BOOKS.bank*(l.kelly||0.005)));
  farbAsk({kind:'single',ref:'val|'+x0.id+'|'+t,sport:x0.sport||'nfl',title:t,analyst:keyOf(x0),legs:[t],odds:l.odds,take:l.take,vt:x0.id,suggest:sg,
   why:'Quarter-Kelly says '+money(sg)+' on a '+money(BOOKS.bank)+' bankroll. The take price is '+od(l.take)+'; past that the edge is under +2.',kick:l.kick,done:function(){},back:function(){pick(i)}})}});
 det.querySelectorAll('.tdpar').forEach(function(b){b.onclick=function(){var x=x0,prior=betsOn(x).filter(function(w){return w.ref===x.id});if(prior.some(function(w){return sameLegs(w,x)}))return;
  var take=1;x.legs.forEach(function(l){take*=dec(l.take)});var sg=Math.max(1,Math.round(BOOKS.bank*0.005)),nid=prior.length?'ticket-'+x.id+'~'+(prior.length+1):null;
  farbAsk({kind:'ticket',ref:x.id,sport:'nfl',title:'TEDDY-6\u2019s TD parlay ('+esc(x.title)+')'+(nid?' \u00b7 version '+(prior.length+1):''),analyst:'TEDDY-6',legs:x.legs.map(legText),id:nid,
   snap:x.legs.map(function(l){return {p:l.p,m:l.m,stat:l.stat,tm:l.tm,opp:l.opp,ha:l.ha,odds:l.take,prob:l.prob}}),odds:toAm(take),take:toAm(take),suggest:sg,
   why:'Lottery size: '+money(sg)+', half a percent of the '+money(BOOKS.bank)+' bankroll. The price box shows '+od(toAm(take))+', the worst parlay price still worth it. Change it to what your book is paying.',
   kick:x.legs.map(function(l){return l.kick}).sort()[0],done:function(){kpiRefresh()},back:function(){pick(i)}})}});
 det.querySelectorAll('.tdap').forEach(function(b){b.onclick=function(){var l=x0.legs[+b.dataset.j],id=wid('single-td|'+x0.id+'|'+l.p);
  if(BOOKS.w[id])return;var sg=Math.max(1,Math.round(BOOKS.bank*0.005));
  farbAsk({kind:'single',ref:'td|'+x0.id+'|'+l.p,sport:'nfl',title:l.p+' anytime TD',analyst:'TEDDY-6',legs:[l.p+' anytime TD'],odds:l.take,take:l.take,td:x0.id,player:l.p,suggest:sg,
   why:'Without a price I can\u2019t size it by Kelly, so I\u2019d keep it to '+money(sg)+'. The price box shows '+od(l.take)+', the worst price still worth it. Change it to what your book is paying.',kick:l.kick,done:function(){},back:function(){pick(i)}})}});
 det.querySelectorAll('.decide .act').forEach(function(b){b.onclick=function(){var v=b.dataset.d,x=P[i],id=wid('ticket-'+x.id);
  if(v==='yes'){var prior=betsOn(x).filter(function(w){return w.ref===x.id});if(prior.some(function(w){return sameLegs(w,x)}))return;var bw=null,fam=x.kind==='family',sug=fam?1:Math.max(1,Math.round(BOOKS.bank*0.005)),ml=mine(x);
   var nid=prior.length?'ticket-'+x.id+'~'+(prior.length+1):null;
   farbAsk({kind:'ticket',ref:x.id,sport:x.sport||'nfl',title:staff(x)[0]+'\u2019s ticket ('+sub(x)+')'+(nid?' \u00b7 version '+(prior.length+1):'')+(ml.length?' plus '+(ml.length===1?'your leg':'your '+ml.length+' legs'):''),analyst:keyOf(x),legs:x.legs.map(function(l){return (l.stat==='ml'||l.stat==='spread'?'':l.p+' ')+l.m}).concat(ml.map(function(l){return l.t+' (yours)'})),custom:ml.length||null,
    id:nid,snap:x.legs.map(function(l){return {p:l.p,m:l.m,stat:l.stat,tm:l.tm,opp:l.opp,ha:l.ha,odds:l.odds,prob:l.prob,edge:l.edge,est:l.est}}).concat(ml.map(function(l){return {p:l.t,m:'',odds:l.odds,prob:l.p,yours:true}})),
    odds:bw?bw.odds:(ml.length?combo(x).am:x.book_am),suggest:bw?bw.stake:sug,why:bw?'It\u2019s on the books at '+money(bw.stake)+' right now.':fam?'It\u2019s a dollar ticket, boss. That\u2019s the whole point.':'I\u2019d say '+money(sug)+'. That\u2019s half a percent of the '+money(BOOKS.bank)+' bankroll, lottery-ticket size.',kick:x.kick,
    done:function(){if(VIEW)VIEW.mark(i);kpiRefresh()},back:function(){pick(i)}});return}
  if(BOOKS.w[id])return;
  if(v)DEC[x.id]=v;else delete DEC[x.id];store.set('pp-dec',DEC);if(VIEW)VIEW.mark(i);pick(i);kpiRefresh()}});
 if(scroll){showTab('office');try{det.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'})}catch(e){}}}
function msg(x){var st=staff(x),lv=liveOf(x);if(lv)return '<b>'+st[0]+'</b> is '+(lv.dead?'down: ':'live and out in space: ')+lv.hits+' of '+lv.n+' legs hit.'+(lv.dead?'':' Every hit makes him bigger.');if(x.sport==='ufc'){var ob=shadowBets().filter(function(w){return wStatus(w)==='pending'}).length;return '<b>'+st[0]+'</b>, '+st[1]+': shadowing you. '+(ob?ob+' of your UFC bets open.':'Log a UFC bet and I\u2019ll ride with it.')}if(x.kind==='value')return '<b>'+st[0]+'</b>, '+st[1]+': '+(x.legs.length?x.legs.length+' value single'+(x.legs.length===1?'':'s')+'. Click for the list.':'nothing clears +2 right now.');if(x.kind==='td')return '<b>'+st[0]+'</b>, '+st[1]+': '+(x.legs.length?'a five-leg anytime TD parlay for the week. Click for it.':'nothing yet.');return '<b>'+st[0]+'</b>, '+st[1]+': '+(x.legs.length?(x.noprice?x.legs.length+' unpriced college leads.':x.legs.length+'-leg ticket on '+esc(sub(x))+', hits '+pc(x.hit)+', '+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'% EV.')+' Click to take the meeting.':'nothing to pitch today.')}
function threeOffice(root){
 var T=THREE,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 root.innerHTML='';
 var wrap=document.createElement('div');wrap.className='o3d';root.appendChild(wrap);
 var renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.domElement.setAttribute('aria-hidden','true');
 wrap.appendChild(renderer.domElement);
 var tags=document.createElement('div');tags.className='o3tags';tags.style.display='none';wrap.appendChild(tags);// name tags and speech bubbles stay off so the room is clear; the caption under the floor names whoever you hover
 var hint=document.createElement('div');hint.className='o3hint';hint.textContent=(root.clientWidth<560?'Drag to turn · pinch to zoom · double-tap to go there':'Drag to turn · scroll to zoom · right-drag to slide · double-click to go there');wrap.appendChild(hint);
 var ctl=document.createElement('div');ctl.className='o3ctl';ctl.innerHTML='<button data-c="in" aria-label="Zoom in">+</button><button data-c="out" aria-label="Zoom out">\u2212</button><button data-c="l" aria-label="Turn left">\u21ba</button><button data-c="r" aria-label="Turn right">\u21bb</button><button data-c="home" aria-label="Whole office">All</button><button data-c="marv" aria-label="Marv\u2019s office">Marv</button><button data-c="farb" aria-label="Farb\u2019s office">Farb</button>';wrap.appendChild(ctl);
 var dbar=document.createElement('div');dbar.className='o3dept';dbar.setAttribute('role','group');dbar.setAttribute('aria-label','Go to a department');
 dbar.innerHTML=[['nfl','NFL','#3fd27a'],['nba','Dungeon','#c0392b'],['ufc','Fight','#ff4a5a'],['cfb','College','#ffc24a'],['mgmt','Mgmt','#5ab4ff']].map(function(d){return '<button data-d="'+d[0]+'" style="--dc:'+d[2]+'">'+d[1]+'</button>'}).join('');wrap.appendChild(dbar);
 var FOCUS=null;
 function deptCap(k){var r=ROOMS[k];
  if(k==='nba')return '<b>The Dungeon.</b> Where HR takes the analysts who lose you money. They can still pitch parlays from down here, and a winner gets them out.';
  if(k==='mgmt')return '<b>Management.</b> Marv runs the analysts, Farb keeps the books, HR hands out raises and write-ups. Tap any of them for their report.';
  var mine=P.filter(function(x){return (x.sport==='college'?'cfb':x.sport)===k}),names=mine.map(function(x){return staff(x)[0]}).filter(function(v,i,a){return a.indexOf(v)===i});
  var w=0,l=0,lh=0,ln=0;try{Object.keys(BOTHIST).forEach(function(b){BOTHIST[b].forEach(function(t){if((t.s==='college'?'cfb':t.s)!==k)return;if(t.r==='won')w++;else if(t.r==='lost')l++;(t.legs||[]).forEach(function(g){if(g.r==='won'||g.r==='hit'){lh++;ln++}else if(g.r==='lost'||g.r==='miss')ln++})})})}catch(e){}
  return '<b>'+({nfl:'NFL department',nba:'NBA department',ufc:'Fight department',cfb:'College department'})[k]+'.</b> '+(names.length?names.length+' on the desk this week: '+names.slice(0,6).join(', ')+(names.length>6?' and '+(names.length-6)+' more':'')+'.':'Nobody has a ticket this week.')+(w+l?' Parlays since Dec 22: '+w+' won, '+l+' lost'+(ln?', legs '+lh+' of '+ln+'.':'.'):' No graded parlays since Dec 22 yet.')+' Tap a bot for its ticket, or All to back out.'}
 function signs(k){RLAB.forEach(function(sp){sp.visible=sp.userData.room!==k})}
 function deptGo(k){signs(k);var r=ROOMS[k],c=rp(k,0,k==='mgmt'?1.5:0);goView({x:c.x,z:c.z,yaw:r.a,pitch:k==='mgmt'?.7:.62,dist:k==='mgmt'?24:Math.max(14,r.W*1.2)});FOCUS=k;if(cap)cap.innerHTML=deptCap(k);
  dbar.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.d===k?'true':'false')})}
 dbar.querySelectorAll('button').forEach(function(b){b.onclick=function(){deptGo(b.dataset.d)}});
 var gplane=new T.Plane(new T.Vector3(0,1,0),0),gpt=new T.Vector3();
 function floorRoom(ev){var r=cv.getBoundingClientRect();ptr.x=((ev.clientX-r.left)/r.width)*2-1;ptr.y=-((ev.clientY-r.top)/r.height)*2+1;ray.setFromCamera(ptr,cam);if(!ray.ray.intersectPlane(gplane,gpt))return null;var k=roomAt(gpt.x,gpt.z);if(k)return k;
  var hs=ray.intersectObjects(RLAB,false);return hs.length?hs[0].object.userData.room:null}
 var list=document.createElement('div');list.className='staff';list.setAttribute('role','group');list.setAttribute('aria-label','Your staff');root.appendChild(list);

 var scene=new T.Scene();scene.background=new T.Color(0x07090d);scene.fog=new T.Fog(0x07090d,30,58);
 var ENV=null;try{var pm=new T.PMREMGenerator(renderer),es=new T.Scene();es.background=new T.Color(0x3a3f4a);
  var lm=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),wm=new T.MeshBasicMaterial({color:0xffe2b8,side:T.DoubleSide});
  [[0,9,0,-Math.PI/2,14,3],[-8,5,-6,0,4,6],[8,5,-6,0,4,6]].forEach(function(p,k){var pl=new T.Mesh(new T.PlaneGeometry(p[4],p[5]),k?wm:lm);pl.position.set(p[0],p[1],p[2]);pl.rotation.x=p[3];es.add(pl)});
  var fl=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshBasicMaterial({color:0x6b5a48,side:T.DoubleSide}));fl.rotation.x=-Math.PI/2;fl.position.y=-3;es.add(fl);
  ENV=pm.fromScene(es,.04).texture;pm.dispose()}catch(e){ENV=null}
 var cam=new T.PerspectiveCamera(40,1.6,0.1,2400);
 var LOOK=new T.Vector3(0,1.6,-2.6),yaw=0,uyaw=0,pitch0=0.44,dist=22;
 var HOME={x:0,z:3,yaw:0,pitch:.5,dist:58},CAM={x:0,z:3,yaw:0,pitch:.5,dist:58},touched=-99;
 function clampCam(){CAM.pitch=Math.max(.16,Math.min(1.3,CAM.pitch));CAM.dist=Math.max(7,Math.min(95,CAM.dist));CAM.x=Math.max(-26,Math.min(26,CAM.x));CAM.z=Math.max(-26,Math.min(26,CAM.z))}
 function goView(v){CAM.x=v.x;CAM.z=v.z;CAM.yaw=v.yaw;CAM.pitch=v.pitch;CAM.dist=v.dist;clampCam();touched=performance.now()/1000}
 function placeCam(){cam.position.set(LOOK.x+Math.sin(yaw)*dist*Math.cos(pitch0),LOOK.y+Math.sin(pitch0)*dist,LOOK.z+Math.cos(yaw)*dist*Math.cos(pitch0));cam.lookAt(LOOK)}
 var hemi=new T.HemisphereLight(0xa8bcff,0x0a0c18,0.6);scene.add(hemi);
 var rim=new T.DirectionalLight(0x5a9cff,.5);rim.position.set(6,8,-20);scene.add(rim);
 var sun=new T.DirectionalLight(0xfff2e0,0.95);sun.position.set(-20,34,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 var sc=sun.shadow.camera;sc.left=-30;sc.right=30;sc.top=30;sc.bottom=-30;sc.near=1;sc.far=110;sun.shadow.bias=-0.0005;scene.add(sun);
 var lamp=new T.PointLight(0xffc77a,0.3,26);lamp.position.set(0,6,6);scene.add(lamp);

 function M(c,o){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:.78,metalness:.04},o||{}))}
 function mesh(g,m,x,y,z,p){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;(p||scene).add(o);return o}
 function box(w,h,d,m,x,y,z,p){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p)}
 var redraws=[];
 function tex(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;
  function r(){var g=c.getContext('2d');g.clearRect(0,0,w,h);draw(g,w,h);t.needsUpdate=true}r();redraws.push(r);return t}
 function panel(w,h,t,x,y,z,ry,p){var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.6}));m.position.set(x,y,z);if(ry)m.rotation.y=ry;(p||scene).add(m);return m}
 var DISP="'Teko','Arial Narrow',sans-serif",BODY="'Work Sans',system-ui,sans-serif";
 var HEX={nfl:0x3f8f5f,nba:0xd9682b,ufc:0x8c8f96,cfb:0xb3262e},CSSC={nfl:'#3f8f5f',nba:'#d9682b',ufc:'#8c8f96',cfb:'#b3262e'};

 // ---- the floating platform
 function glowM(c,k){return new T.MeshStandardMaterial({color:c,emissive:new T.Color(c),emissiveIntensity:k||1.6,roughness:.4})}
 function neon(c,k){return new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k||1.6)})}
 // ---- deep space: the office is a station floating high over a planet, with a sun, a nebula, solar wings and passing shuttles
 var glowT=tex(128,128,function(g,w,h){var r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(220,235,255,.8)');r.addColorStop(1,'rgba(120,170,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
 var VOL={};scene.background=new T.Color(0x01020a);scene.fog=null;
 var skyT=tex(2048,1024,function(g,w,h){g.fillStyle='#01020a';g.fillRect(0,0,w,h);
  for(var q=0;q<16;q++){var x=Math.random()*w,y=h*(.2+Math.random()*.6),r=120+Math.random()*320,c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,['rgba(60,90,220,.22)','rgba(150,60,200,.18)','rgba(30,160,200,.16)','rgba(220,80,140,.12)'][q%4]);c.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=c;g.fillRect(0,0,w,h)}
  for(var s=0;s<5200;s++){var b=Math.random(),sz=b>.996?2.6:b>.97?1.7:1;g.fillStyle='rgba('+(200+Math.floor(Math.random()*55))+','+(210+Math.floor(Math.random()*45))+',255,'+(.25+b*.75)+')';g.fillRect(Math.random()*w,Math.random()*h,sz,sz)}
  g.globalAlpha=.08;for(var m=0;m<400;m++){g.fillStyle='#cfe0ff';g.fillRect(Math.random()*w,h*.45+(Math.random()-.5)*h*.12,1,1)}g.globalAlpha=1});
 var sky=new T.Mesh(new T.SphereGeometry(1900,48,24),new T.MeshBasicMaterial({map:skyT,side:T.BackSide,depthWrite:false}));scene.add(sky);VOL.sky=sky;
 // hull plating and the light strips in it (the old rock names stay so the rest of the scene picks them up)
 var rockT=tex(512,512,function(g,w,h){g.fillStyle='#262b33';g.fillRect(0,0,w,h);for(var y=0;y<8;y++)for(var x=0;x<8;x++){var v=34+Math.floor(Math.random()*14);g.fillStyle='rgb('+v+','+(v+4)+','+(v+10)+')';g.fillRect(x*64+2,y*64+2,60,60)}
  g.fillStyle='#15181d';for(var k=0;k<=8;k++){g.fillRect(k*64-1,0,3,h);g.fillRect(0,k*64-1,w,3)}g.fillStyle='rgba(255,255,255,.08)';for(var r=0;r<160;r++)g.fillRect(Math.random()*w,Math.random()*h,3,3)});
 var crackT=tex(512,512,function(g,w,h){g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#5fc8ff';for(var k=0;k<6;k++){var y=Math.floor(Math.random()*8)*64+30;g.fillRect(0,y,w,3)}g.fillStyle='#ffffff';for(var q=0;q<26;q++)g.fillRect(Math.floor(Math.random()*8)*64+28,Math.floor(Math.random()*8)*64+28,6,6)});
 rockT.wrapS=rockT.wrapT=crackT.wrapS=crackT.wrapT=T.RepeatWrapping;rockT.repeat.set(3,1);crackT.repeat.set(3,1);
 var hullM=new T.MeshStandardMaterial({map:rockT,emissiveMap:crackT,emissive:new T.Color(0x4ab8ff),emissiveIntensity:.8,roughness:.45,metalness:.7});
 (function(){
  // the planet far below, its glow, and a moon
  var plT=tex(1024,512,function(g,w,h){var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0d2a5a');gr.addColorStop(.5,'#1d5fa8');gr.addColorStop(1,'#0b2148');g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(var q=0;q<70;q++){var x=Math.random()*w,y=Math.random()*h,r=20+Math.random()*90;g.fillStyle=q%3?'rgba(40,120,80,.55)':'rgba(160,140,90,.45)';g.beginPath();g.ellipse(x,y,r,r*.5,Math.random()*3,0,7);g.fill()}
   for(var c=0;c<140;c++){g.fillStyle='rgba(255,255,255,'+(.15+Math.random()*.35)+')';g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,30+Math.random()*120,6+Math.random()*14,(Math.random()-.5)*.3,0,7);g.fill()}});
  var planet=new T.Mesh(new T.SphereGeometry(520,64,48),new T.MeshStandardMaterial({map:plT,roughness:.9,metalness:0,emissive:new T.Color(0x0a1a33),emissiveIntensity:.5}));planet.position.set(160,-760,-620);scene.add(planet);VOL.planet=planet;
  var atm=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0x3a8cff,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false}));atm.scale.set(1380,1380,1);atm.position.copy(planet.position);scene.add(atm);
  var moon=new T.Mesh(new T.SphereGeometry(48,32,24),new T.MeshStandardMaterial({color:0x9aa0a8,roughness:1}));moon.position.set(-620,180,-1100);scene.add(moon);
  var sunS=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xfff1d6,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));sunS.scale.set(260,260,1);sunS.position.set(-700,520,-1200);scene.add(sunS);
  var sunH=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xffb27a,transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}));sunH.scale.set(900,900,1);sunH.position.copy(sunS.position);scene.add(sunH);
  // the station under the floor: a central spine, a docking ring, trusses and four solar wings between the rooms
  var metal=new T.MeshStandardMaterial({color:0x8a94a3,roughness:.35,metalness:.85}),dark=new T.MeshStandardMaterial({color:0x2a3039,roughness:.5,metalness:.7});
  var spine=new T.Mesh(new T.CylinderGeometry(4.6,2.4,34,24),hullM);spine.position.y=-19.6;scene.add(spine);
  [-6,-12,-20,-28].forEach(function(y,k){var r=new T.Mesh(new T.TorusGeometry(k?3.6-k*.3:6.2,.35,10,48),k?metal:hullM);r.rotation.x=Math.PI/2;r.position.y=y;scene.add(r)});
  var dock=new T.Mesh(new T.TorusGeometry(15,.9,12,96),hullM);dock.rotation.x=Math.PI/2;dock.position.y=-7;scene.add(dock);
  for(var a=0;a<10;a++){var an=a/10*Math.PI*2,sp=new T.Mesh(new T.BoxGeometry(.5,.5,11),dark);sp.position.set(Math.sin(an)*9.5,-4.6,Math.cos(an)*9.5);sp.rotation.y=an;sp.rotation.x=.25;scene.add(sp)}
  var cellT=tex(512,256,function(g,w,h){g.fillStyle='#0b1630';g.fillRect(0,0,w,h);for(var y=0;y<8;y++)for(var x=0;x<16;x++){g.fillStyle='rgb('+(18+Math.random()*10)+','+(48+Math.random()*16)+','+(110+Math.random()*30)+')';g.fillRect(x*32+2,y*32+2,28,28)}});
  var cellM=new T.MeshStandardMaterial({map:cellT,roughness:.25,metalness:.6,emissive:new T.Color(0x0a1d44),emissiveIntensity:.6,side:T.DoubleSide});
  VOL.wings=[];[.628,1.885,-1.885,-.628].forEach(function(an){var W=new T.Group();W.position.set(Math.sin(an)*26,-3.5,Math.cos(an)*26);W.rotation.y=an;scene.add(W);
   var tr=new T.Mesh(new T.BoxGeometry(.6,.6,30),metal);tr.position.z=0;W.add(tr);
   for(var k=0;k<4;k++){var pn=new T.Mesh(new T.BoxGeometry(9,.12,5.6),cellM);pn.position.set(0,0,-11+k*7.3);W.add(pn);var pn2=pn.clone();pn2.position.x=0;W.add(pn2)}
   var tip=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xff4a5a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));tip.scale.set(1.4,1.4,1);tip.position.z=15.6;W.add(tip);VOL.wings.push({g:W,tip:tip,a:an})});
  var ant=new T.Mesh(new T.CylinderGeometry(.12,.2,22,8),metal);ant.position.set(0,-41,0);scene.add(ant);
  // drifting dust and a shuttle that comes and goes
  var ND=(root.clientWidth||900)<700?160:320,dp=new Float32Array(ND*3),dv=[];for(var k2=0;k2<ND;k2++)dv.push([(Math.random()-.5)*120,(Math.random()-.5)*60,(Math.random()-.5)*120,Math.random()*6]);
  var dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));VOL.dust=new T.Points(dg,new T.PointsMaterial({color:0xbfd8ff,size:.12,transparent:true,opacity:.7,depthWrite:false}));VOL.dv=dv;scene.add(VOL.dust);
  var sh=new T.Group(),hull2=new T.MeshStandardMaterial({color:0xdfe5ee,roughness:.3,metalness:.6});var bd=new T.Mesh(new T.CylinderGeometry(.9,1.2,6,12),hull2);bd.rotation.z=Math.PI/2;sh.add(bd);var nose=new T.Mesh(new T.ConeGeometry(.9,2,12),hull2);nose.rotation.z=-Math.PI/2;nose.position.x=4;sh.add(nose);
  var wing=new T.Mesh(new T.BoxGeometry(3,.15,5),hull2);wing.position.x=-.5;sh.add(wing);var fl=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0x6fc8ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));fl.scale.set(3,3,1);fl.position.x=-3.6;sh.add(fl);
  sh.visible=false;scene.add(sh);VOL.ship=sh;VOL.shipT=4;
  VOL.lights=[];var under=new T.PointLight(0x4ab8ff,1.2,40,1.6);under.position.set(0,-6,0);scene.add(under);VOL.lights.push(under)})();
 function volTick(t,dt){var V=VOL;V.planet.rotation.y+=dt*.008;V.sky.rotation.y+=dt*.0015;
  V.wings.forEach(function(w,k){w.g.rotation.z=Math.sin(t*.1+k)*.05;w.tip.material.opacity=(Math.sin(t*3+k)>.6)?1:.15});
  var dp=V.dust.geometry.attributes.position;V.dv.forEach(function(d,k){d[0]+=dt*.4;if(d[0]>60)d[0]=-60;dp.setXYZ(k,d[0],d[1]+Math.sin(t*.3+d[3])*.4,d[2])});dp.needsUpdate=true;
  V.shipT-=dt;var s=V.ship;if(V.shipT<=0&&!s.visible){s.visible=true;s.userData={t:0,z:-40-Math.random()*40,y:6+Math.random()*14,dir:Math.random()<.5?1:-1};}
  if(s.visible){var u=s.userData;u.t+=dt;var x=u.dir*(-140+u.t*26);s.position.set(x,u.y+Math.sin(u.t*.6)*1.5,u.z);s.rotation.y=u.dir>0?0:Math.PI;if(Math.abs(x)>145&&u.t>2){s.visible=false;V.shipT=14+Math.random()*16}}
  TORCH.forEach(function(f,k){var p=.8+.2*Math.sin(t*2+k*1.3);f.scale.set(1.1*p,1.1*p,1)})}

 // ---- station hull under every floor, edged in blue light
 var slabM=hullM;
 var fm=M(0x0d0b0b,{roughness:.3,metalness:.4});if(ENV){fm.envMap=ENV;fm.envMapIntensity=.25}
 var floor=null;

 var MAG=neon(0x4aa8ff,2.2),CYA=neon(0x9fe4ff,2);
 function tube(len,mat,x,y,z,ry){var t=new T.Mesh(new T.CylinderGeometry(.06,.06,len,8),mat);t.rotation.z=Math.PI/2;if(ry)t.rotation.y=ry;t.position.set(x,y,z);scene.add(t);return t}

 // braziers on the four corners
 var TORCH=[];[.628,1.885,3.142,-1.885,-.628].map(function(a){return [Math.sin(a)*(10.6),Math.cos(a)*(10.6)]}).forEach(function(p){var iron=M(0x8a94a3,{metalness:.85,roughness:.3});mesh(new T.CylinderGeometry(.07,.1,2.6,8),iron,p[0],1.3,p[1]);mesh(new T.SphereGeometry(.18,12,8),glowM(0xbfe6ff,2),p[0],2.7,p[1]);
  var f=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0x8fd0ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));f.position.set(p[0],2.7,p[1]);scene.add(f);TORCH.push(f)});

 var gold=glowM(0xe3b23c,1.4);
 // the exchange board: a Wall Street style tape of every analyst, with a ticker crawling under it
 var LB=leaders(),FR=M(0x0b0d12,{metalness:.7,roughness:.35});
 function led(g,w,h){g.fillStyle='#020304';g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.035)';for(var yy=0;yy<h;yy+=6)g.fillRect(0,yy,w,2)}
 var lbt=tex(2048,640,function(g,w,h){led(g,w,h);g.font='600 84px '+DISP;g.fillStyle='#ffd36a';g.shadowColor='#e3b23c';g.shadowBlur=14;g.fillText('PARLAY PAL EXCHANGE',40,92);g.shadowBlur=0;
  g.font='500 30px '+BODY;g.fillStyle='#6d7890';g.textAlign='right';g.fillText(new Date().toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'}).toUpperCase()+' ET',w-40,86);g.textAlign='left';
  g.font='500 26px '+BODY;g.fillStyle='#6d7890';[40,1044].forEach(function(x0){g.fillText('ANALYST',x0,128);g.fillText('RECORD',x0+330,128);g.fillText('LEGS',x0+490,128);g.textAlign='right';g.fillText('P/L (YOURS, ELSE $10 FLAT)',x0+940,128);g.textAlign='left'});
  var rows=LB.slice(0,10);if(!rows.length){g.fillStyle='#8d9b92';g.font='500 40px '+BODY;g.fillText('No graded tickets yet.',40,220);return}
  rows.forEach(function(r,k){var col=k<5?0:1,row=k%5,x=40+col*1004,y=170+row*96,up=r.bets?r.mine>=0:r.flat>=0,val=r.bets?r.mine:r.flat,has=r.bets||r.n;
   g.fillStyle=row%2?'rgba(255,255,255,.03)':'rgba(255,255,255,.06)';g.fillRect(x-14,y-62,968,84);
   g.font='600 60px '+DISP;g.fillStyle='#eef2ee';g.fillText(shown(r.name),x,y);
   g.font='500 38px '+DISP;g.fillStyle='#9aa5bd';g.fillText(r.td?(r.hit+' TD'):r.sg?(r.hit+'-'+(r.legs-r.hit)+' S'):(r.won+'-'+r.lost),x+330,y-4);g.fillText(r.legs?Math.round(r.hit/r.legs*100)+'%':'\u2014',x+490,y-4);
   g.font='600 58px '+DISP;g.fillStyle=has?(up?'#3dff7a':'#ff4d5e'):'#6d7890';g.textAlign='right';g.fillText(has?((up?'\u25b2 ':'\u25bc ')+(val>=0?'+$':'-$')+Math.abs(val).toFixed(0)):'\u2014',x+940,y);g.textAlign='left'})});
 var lbDraw=redraws[redraws.length-1];
 var BX=0,BW=19,BY=10.5,BH=5.6,BZ=-31;
 box(BW+.5,BH+.5,.3,FR,BX,BY,BZ-.1);var lbs=new T.Mesh(new T.PlaneGeometry(BW,BH*.82),new T.MeshBasicMaterial({map:lbt}));lbs.position.set(BX,BY+BH*.08,BZ+.06);scene.add(lbs);
 [-BW/2+1,BW/2-1].forEach(function(dx){box(.35,BY-BH/2,.35,FR,BX+dx,(BY-BH/2)/2,BZ-.1)});
 var items=[];['nfl','nba','ufc'].forEach(function(sp){(BOARD[sp]&&BOARD[sp].picks||[]).slice(0,5).forEach(function(l){items.push(SP[sp].toUpperCase()+'  '+(l.stat==='ml'||l.stat==='spread'?l.m:l.p+' '+l.m)+'  '+od(l.odds)+'  \u25b2 '+ed(l.edge))})});
 LB.forEach(function(r){if(r.bets)items.push(shown(r.name)+(r.mine>=0?'  \u25b2 +$':'  \u25bc -$')+Math.abs(r.mine).toFixed(2))});
 if(!items.length)items=['No edges of +2 or more right now'];var tkTxt=items.join('     \u2022     ')+'     \u2022     ';
 var TICK=tex(2048,96,function(g,w,h){g.fillStyle='#020304';g.fillRect(0,0,w,h);g.fillStyle='#ffb547';g.font='500 52px '+DISP;g.textBaseline='middle';var x=10;while(x<w){g.fillText(tkTxt,x,h/2+4);x+=g.measureText(tkTxt).width}});
 TICK.wrapS=T.RepeatWrapping;TICK.repeat.set(.55,1);var tkm=new T.Mesh(new T.PlaneGeometry(BW,BH*.14),new T.MeshBasicMaterial({map:TICK}));tkm.position.set(BX,BY-BH*.41,BZ+.06);scene.add(tkm);
 tube(BW+.5,MAG,BX,BY+BH/2+.27,BZ+.1);tube(BW+.5,MAG,BX,BY-BH/2-.27,BZ+.1);var vt1=new T.Mesh(new T.CylinderGeometry(.06,.06,BH+.6,8),CYA);vt1.position.set(BX-BW/2-.27,BY,BZ+.1);scene.add(vt1);var vt2=vt1.clone();vt2.position.x=BX+BW/2+.27;scene.add(vt2);
 // neon company sign on top of the board
 var plaque=tex(1024,256,function(g,w,h){g.clearRect(0,0,w,h);g.textAlign='center';g.shadowColor='#ff2bd6';g.shadowBlur=26;g.fillStyle='#ffd1f6';g.font='600 140px '+DISP;g.fillText('PARLAY PAL INC.',w/2,160)});
 var pq=new T.Mesh(new T.PlaneGeometry(9,2.25),new T.MeshBasicMaterial({map:plaque,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));pq.position.set(BX,BY+BH/2+1.45,BZ+.05);scene.add(pq);
 // picks of the week board, back left
 var POW=[];['nfl','nba','ufc'].forEach(function(sp){(BOARD[sp]&&BOARD[sp].picks||[]).forEach(function(l){if(l.edge!=null&&l.edge<=.08&&!l.flag)POW.push(Object.assign({sp:sp},l))})});
 P.forEach(function(x){if(x.kind==='value')x.legs.forEach(function(l){if(!POW.some(function(q){return q.m===l.m&&q.p===l.p}))POW.push(Object.assign({sp:x.sport},l))})});
 POW.sort(function(a,b){return b.edge-a.edge});POW=POW.slice(0,7);
 var powT=tex(1024,900,function(g,w,h){led(g,w,h);g.font='600 92px '+DISP;g.fillStyle='#7ff9ff';g.shadowColor='#22e6ff';g.shadowBlur=16;g.fillText('PICKS OF THE WEEK',36,100);g.shadowBlur=0;
  g.font='500 28px '+BODY;g.fillStyle='#6d7890';g.fillText('PICK',40,160);g.textAlign='right';g.fillText('PRICE    CHANCE    EDGE',w-40,160);g.textAlign='left';
  if(!POW.length){g.fillStyle='#8d9b92';g.font='500 40px '+BODY;g.fillText('Nothing clears +2 right now.',40,260);return}
  POW.forEach(function(l,k){var y=240+k*94;g.fillStyle=k%2?'rgba(255,255,255,.03)':'rgba(255,255,255,.06)';g.fillRect(24,y-62,w-48,84);
   var t=(l.stat==='ml'||l.stat==='spread'?l.m:(l.p.split(' ').slice(-1)[0]+' '+l.m));if(t.length>24)t=t.slice(0,23)+'\u2026';
   g.font='600 50px '+DISP;g.fillStyle='#eef2ee';g.fillText(t,40,y);g.font='500 24px '+BODY;g.fillStyle='#ff6bd9';g.fillText(SP[l.sp].toUpperCase(),40,y+26);
   g.textAlign='right';g.font='600 46px '+DISP;g.fillStyle='#c9d1e3';g.fillText(od(l.odds),w-380,y);g.fillText(Math.round(l.prob*100)+'%',w-200,y);g.fillStyle='#3dff7a';g.fillText(ed(l.edge),w-40,y);g.textAlign='left'})});
 var PX=-17,PW=8.4,PH=7.4,PY=10.6;box(PW+.4,PH+.4,.3,FR,PX,PY,BZ-.1);var pws=new T.Mesh(new T.PlaneGeometry(PW,PH),new T.MeshBasicMaterial({map:powT}));pws.position.set(PX,PY,BZ+.06);scene.add(pws);
 [-PW/2+.8,PW/2-.8].forEach(function(dx){box(.3,PY-PH/2,.3,FR,PX+dx,(PY-PH/2)/2,BZ-.1)});
 tube(PW+.4,CYA,PX,PY+PH/2+.22,BZ+.1);tube(PW+.4,CYA,PX,PY-PH/2-.22,BZ+.1);var pv1=new T.Mesh(new T.CylinderGeometry(.06,.06,PH+.5,8),MAG);pv1.position.set(PX-PW/2-.22,PY,BZ+.1);scene.add(pv1);var pv2=pv1.clone();pv2.position.x=PX+PW/2+.22;scene.add(pv2);

 // ---- the ring: four sport rooms and the management suite around a round walkway; the middle opens onto space and the core
 var HUB=6.5,RING=10,RW=8.25,ROOMS={
  nfl:{a:-2.513,R:18.5,W:13,D:9.5,c:'#3fd27a',name:'NFL DEPARTMENT'},
  nba:{a:2.513,R:18.5,W:13,D:9.5,c:'#c0392b',name:'THE DUNGEON'},
  ufc:{a:-1.257,R:18,W:11,D:9,c:'#ff4a5a',name:'FIGHT DEPARTMENT'},
  cfb:{a:1.257,R:18,W:11,D:9,c:'#ffc24a',name:'COLLEGE DEPARTMENT'},
  mgmt:{a:0,R:20,W:22,D:11,c:'#5ab4ff',name:'MANAGEMENT'}};
 function rp(k,lx,lz){var r=ROOMS[k],ca=Math.cos(r.a),sa=Math.sin(r.a),cx=sa*r.R,cz=ca*r.R;return {x:cx+lx*ca+lz*sa,z:cz-lx*sa+lz*ca}}
 function local(k,x,z){var r=ROOMS[k],ca=Math.cos(r.a),sa=Math.sin(r.a),dx=x-sa*r.R,dz=z-ca*r.R;return {x:dx*ca-dz*sa,z:dx*sa+dz*ca}}
 function roomAt(x,z){for(var k in ROOMS){var r=ROOMS[k],l=local(k,x,z);if(Math.abs(l.x)<=r.W/2+.2&&l.z>=-r.D/2-(r.R-r.D/2-RING)-.3&&l.z<=r.D/2+.2&&(Math.abs(l.x)<=1.8||l.z>=-r.D/2-.2))return k}return null}
 // the walk between two points: out through the door, around the walkway, in through the other door
 function route(from,to){var a=roomAt(from.x,from.z),b=roomAt(to.x,to.z);if(a===b&&a)return [];var wp=[],r0=Math.hypot(from.x,from.z),r1=Math.hypot(to.x,to.z);
  function door(k,l){var r=ROOMS[k];return rp(k,0,-r.D/2+l)}
  var a0=Math.atan2(from.x,from.z),a1=Math.atan2(to.x,to.z);
  if(a){wp.push(door(a,.8));wp.push(door(a,-(ROOMS[a].R-ROOMS[a].D/2-RW)));a0=ROOMS[a].a}else if(r0<RING+.3&&r0>HUB-.2){}else{}
  var ea=b?ROOMS[b].a:a1,d=ea-a0;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;var n=Math.ceil(Math.abs(d)/.42);
  for(var s=1;s<n;s++){var aa=a0+d*s/n;wp.push({x:Math.sin(aa)*RW,z:Math.cos(aa)*RW})}
  if(b){wp.push(door(b,-(ROOMS[b].R-ROOMS[b].D/2-RW)));wp.push(door(b,.8))}
  return wp}
 var rockSkirt=slabM;
 // walkway ring, its rails, and the opening in the middle
 var ringM=M(0x0f1116,{roughness:.3,metalness:.6});if(ENV){ringM.envMap=ENV;ringM.envMapIntensity=.3}
 var rg=new T.Mesh(new T.RingGeometry(HUB,RING,96,1),ringM);rg.rotation.x=-Math.PI/2;rg.receiveShadow=true;scene.add(rg);
 var skirt=new T.Mesh(new T.CylinderGeometry(RING,RING-1.2,2.6,64,1,true),rockSkirt);skirt.position.y=-1.3;scene.add(skirt);
 var inner=new T.Mesh(new T.CylinderGeometry(HUB,HUB,2.6,64,1,true),M(0x05070c,{side:T.BackSide,roughness:.6}));inner.position.y=-1.3;scene.add(inner);
 var HOLO=0x37b6ff,holoGlow=glowM(HOLO,2.4);
 [HUB+.08,RING-.1].forEach(function(r,k){var t=new T.Mesh(new T.TorusGeometry(r,k?.05:.07,8,120),k?glowM(0x9fd8ff,1.4):holoGlow);t.rotation.x=Math.PI/2;t.position.y=.04;scene.add(t)});
 var lane=new T.Mesh(new T.RingGeometry(RW-.03,RW+.03,120),new T.MeshBasicMaterial({color:0x2a5a80,transparent:true,opacity:.55}));lane.rotation.x=-Math.PI/2;lane.position.y=.02;scene.add(lane);
 var rail=new T.Mesh(new T.CylinderGeometry(HUB+.1,HUB+.1,.95,96,1,true),new T.MeshStandardMaterial({color:0x8fd4ff,transparent:true,opacity:.16,roughness:.1,metalness:.2,side:T.DoubleSide,depthWrite:false}));rail.position.y=.48;scene.add(rail);
 var railTop=new T.Mesh(new T.TorusGeometry(HUB+.1,.035,6,120),glowM(0xbfe6ff,1.6));railTop.rotation.x=Math.PI/2;railTop.position.y=.96;scene.add(railTop);
 // a window into deep space under the core
 var spaceT=tex(1024,1024,function(g,w,h){g.fillStyle='#01030a';g.fillRect(0,0,w,h);for(var q=0;q<8;q++){var x=Math.random()*w,y=Math.random()*h,r=160+Math.random()*260,c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,['rgba(40,90,200,.38)','rgba(90,40,170,.3)','rgba(20,140,200,.3)'][q%3]);c.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=c;g.fillRect(0,0,w,h)}
  for(var s=0;s<2400;s++){var b2=Math.random();g.fillStyle='rgba(255,255,255,'+(.25+b2*.75)+')';var sz=b2>.985?2.6:b2>.9?1.6:1;g.fillRect(Math.random()*w,Math.random()*h,sz,sz)}});
 var space=new T.Mesh(new T.CircleGeometry(HUB,72),new T.MeshBasicMaterial({map:spaceT}));space.rotation.x=-Math.PI/2;space.position.y=-2.55;scene.add(space);
 // rooms and the halls that join them to the walkway
 var ZONE={},RLAB=[];
 Object.keys(ROOMS).forEach(function(k){var r=ROOMS[k],cc=new T.Color(r.c),gl=glowM(cc.getHex(),2.2),G=new T.Group(),c0=rp(k,0,0);G.position.set(c0.x,0,c0.z);G.rotation.y=r.a;scene.add(G);
  var fl=new T.Mesh(new T.PlaneGeometry(r.W,r.D),M(cc.clone().multiplyScalar(.07).add(new T.Color(0x0b0c0f)),{roughness:.7,metalness:.2}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;G.add(fl);
  box(r.W+.2,2.6,r.D+.2,rockSkirt,0,-1.31,0,G).castShadow=false;
  var glass=new T.MeshStandardMaterial({color:cc.clone().lerp(new T.Color(0xffffff),.5),transparent:true,opacity:.14,roughness:.05,metalness:.1,side:T.DoubleSide,depthWrite:false});
  function wall(len,x,z,ry){var w=new T.Mesh(new T.BoxGeometry(len,1.15,.06),glass);w.position.set(x,.58,z);w.rotation.y=ry||0;G.add(w);var tr=new T.Mesh(new T.BoxGeometry(len,.05,.08),gl);tr.position.set(x,1.17,z);tr.rotation.y=ry||0;G.add(tr);var bt=new T.Mesh(new T.BoxGeometry(len,.03,.08),gl);bt.position.set(x,.02,z);bt.rotation.y=ry||0;G.add(bt)}
  wall(r.W,0,r.D/2);wall(r.D,-r.W/2,0,Math.PI/2);wall(r.D,r.W/2,0,Math.PI/2);var seg=(r.W-3.4)/2;wall(seg,-r.W/2+seg/2,-r.D/2);wall(seg,r.W/2-seg/2,-r.D/2);
  // hall to the walkway
  var hl=r.R-r.D/2-RING+.4,hz=-r.D/2-hl/2+.1;var hall=new T.Mesh(new T.PlaneGeometry(3.4,hl),ringM);hall.rotation.x=-Math.PI/2;hall.position.set(0,.005,hz);hall.receiveShadow=true;G.add(hall);box(3.6,2.6,hl,rockSkirt,0,-1.31,hz,G).castShadow=false;
  [-1.75,1.75].forEach(function(x){var rl=new T.Mesh(new T.BoxGeometry(.06,.05,hl),gl);rl.position.set(x,.03,hz);G.add(rl);var gp=new T.Mesh(new T.BoxGeometry(.05,.95,hl),glass);gp.position.set(x,.48,hz);G.add(gp)});
  // a lit sign over the room that always faces you
  var lt=tex(1024,200,function(g,w,h){g.clearRect(0,0,w,h);g.fillStyle='rgba(6,10,18,.78)';g.fillRect(0,0,w,h);g.strokeStyle=r.c;g.lineWidth=8;g.strokeRect(4,4,w-8,h-8);g.shadowColor=r.c;g.shadowBlur=22;g.fillStyle='#ffffff';g.font='600 104px '+DISP;g.textAlign='center';g.textBaseline='middle';g.fillText(r.name,w/2,104)});
  var sp=new T.Sprite(new T.SpriteMaterial({map:lt,transparent:true,depthWrite:false}));var sw2=k==='mgmt'?9:7.5;sp.scale.set(sw2,sw2*200/1024,1);var sp0=rp(k,0,r.D/2-.4);sp.position.set(sp0.x,3.7,sp0.z);sp.userData.room=k;scene.add(sp);RLAB.push(sp);
  ZONE[k]={k:k,x:c0.x,z:c0.z,w:r.W,d:r.D,rand:function(){var p=rp(k,(Math.random()-.5)*(r.W-2.6),(Math.random()-.5)*(r.D-3.6)-.4);return p}};
  if(k==='mgmt'||k==='nba')return;
  // desks along the back wall, screens facing into the room
  var n=P.filter(function(x){return (x.sport||'nfl')===k}).length,nd=Math.max(2,Math.min(Math.floor(r.W/2.9),Math.ceil(n/2))),dk=M(0x15171c,{roughness:.35,metalness:.55});if(ENV)dk.envMap=ENV;
  for(var q=0;q<nd;q++){var X=-r.W/2+r.W*(q+.5)/nd,Z=r.D/2-1.1,D=new T.Group();D.position.set(X,0,Z);D.rotation.y=Math.PI;G.add(D);
   box(2.4,.08,1.1,dk,0,.95,0,D);box(2.4,.03,.03,gl,0,.95,.56,D);box(.08,.9,.9,dk,-1.1,.48,0,D);box(.08,.9,.9,dk,1.1,.48,0,D);box(1.05,.64,.04,M(0x0b0d12,{metalness:.6,roughness:.3}),0,1.42,-.2,D);
   var scr=new T.Mesh(new T.PlaneGeometry(.96,.55),new T.MeshBasicMaterial({color:cc.clone().lerp(new T.Color(0xffffff),.25)}));scr.position.set(0,1.42,-.175);D.add(scr);box(.06,.3,.06,dk,0,1.12,-.2,D)}});
 ZONE.ring={rand:function(){var a=Math.random()*Math.PI*2,r=HUB+1+Math.random()*(RING-HUB-1.8);return {x:Math.sin(a)*r,z:Math.cos(a)*r}},x:0,z:0,w:0,d:0};

 // ---- Marv's coach's office and Farb's accounting office, in the management suite
 var MOFF={x:-7.4,z:22.4},FOFF={x:7.4,z:22.4},HRD={x:0,z:23.6};
 function office(o,c,label,ry){var gl=glowM(c,2);var pad=mesh(new T.PlaneGeometry(6.2,5),M(new T.Color(c).multiplyScalar(.12),{roughness:.5,metalness:.2}),o.x,.012,o.z);pad.rotation.x=-Math.PI/2;pad.castShadow=false;
  [[6.2,.05,0,2.5],[6.2,.05,0,-2.5],[.05,5,3.1,0],[.05,5,-3.1,0]].forEach(function(e){var st=box(e[0],.03,e[1],gl,o.x+e[2],.03,o.z+e[3]);st.castShadow=false});
  var lt=tex(512,128,function(g,w,h){g.clearRect(0,0,w,h);g.shadowColor='#'+new T.Color(c).getHexString();g.shadowBlur=18;g.fillStyle='#fff';g.font='600 84px '+DISP;g.fillText(label,10,92)});
  var lab=new T.Mesh(new T.PlaneGeometry(3.4,.85),new T.MeshBasicMaterial({map:lt,transparent:true,opacity:.9,color:new T.Color(c).lerp(new T.Color(0xffffff),.35),depthWrite:false}));lab.rotation.x=-Math.PI/2;lab.position.set(o.x-.9,.045,o.z+2.0);scene.add(lab);
  var dk=M(0x1a1d24,{roughness:.35,metalness:.55});if(ENV)dk.envMap=ENV;
  var g=new T.Group();g.position.set(o.x,0,o.z-.9);g.rotation.y=ry||0;scene.add(g);
  box(2.8,.08,1.2,dk,0,.95,0,g);box(2.8,.03,.03,gl,0,.95,.61,g);box(.08,.9,1,dk,-1.3,.48,0,g);box(.08,.9,1,dk,1.3,.48,0,g);
  box(.55,.5,.55,M(0x16181d,{roughness:.6}),0,.5,1.05,g);box(.55,.6,.08,M(0x16181d,{roughness:.6}),0,1.0,1.3,g);
return g}
 // Marv: whiteboard with the week's plays and who needs work, a trophy
 var mg=office(MOFF,0x4f7bd9,"COACH\u2019S OFFICE",.25);
 var wbT=tex(640,400,function(g,w,h){g.fillStyle='#f4f4f0';g.fillRect(0,0,w,h);g.strokeStyle='#2b5bd7';g.lineWidth=5;g.font='600 54px '+DISP;g.fillStyle='#c0392b';g.fillText('NEEDS WORK',24,58);
  var bad=(LB||[]).filter(function(r){return r.n||r.bets}).slice(-3).reverse();g.fillStyle='#1b1f1c';g.font='600 40px '+DISP;(bad.length?bad:[{name:'Nobody yet'}]).forEach(function(r,k){g.fillText((k+1)+'. '+(r.name==='Nobody yet'?r.name:shown(r.name)),30,118+k*48)});
  g.strokeStyle='#1b1f1c';g.lineWidth=4;[[380,90],[440,150],[500,90]].forEach(function(p){g.beginPath();g.arc(p[0],p[1],16,0,7);g.stroke()});[[400,240],[470,280],[540,230]].forEach(function(p){g.beginPath();g.moveTo(p[0]-14,p[1]-14);g.lineTo(p[0]+14,p[1]+14);g.moveTo(p[0]+14,p[1]-14);g.lineTo(p[0]-14,p[1]+14);g.stroke()});
  g.strokeStyle='#c0392b';g.beginPath();g.moveTo(380,110);g.quadraticCurveTo(360,220,400,226);g.stroke();g.beginPath();g.moveTo(440,170);g.lineTo(470,262);g.stroke();
  g.fillStyle='#2b5bd7';g.font='600 34px '+DISP;g.fillText('RUN IT BACK.',30,330)});
 var wbDraw=redraws[redraws.length-1];
 var wb=new T.Group();wb.position.set(MOFF.x-1.9,0,MOFF.z-1.6);wb.rotation.y=.45;scene.add(wb);box(.06,1.6,.06,M(0x8a8f96,{metalness:.8}),-1.2,.8,0,wb);box(.06,1.6,.06,M(0x8a8f96,{metalness:.8}),1.2,.8,0,wb);
 box(2.6,1.65,.06,M(0xdfe3e8),0,2.35,0,wb);var wbp=new T.Mesh(new T.PlaneGeometry(2.5,1.56),new T.MeshBasicMaterial({map:wbT}));wbp.position.set(0,2.35,.035);wb.add(wbp);
 var cup=M(0xffd36a,{metalness:.9,roughness:.2});if(ENV)cup.envMap=ENV;mesh(new T.CylinderGeometry(.16,.08,.26,16),cup,.9,1.27,-.2,mg);mesh(new T.CylinderGeometry(.04,.04,.1,8),cup,.9,1.09,-.2,mg);box(.24,.06,.24,M(0x2a2e33),.9,1.02,-.2,mg);
 box(.5,.06,.7,M(0xf3ead6),-.6,1.02,0,mg);
 // Farb: ledger monitor, calculator, cash, filing cabinet
 var fg=office(FOFF,0xd4af37,'ACCOUNTING',-.25);
 var ft=tex(640,380,function(g,w,h){var b=bookStats();g.fillStyle='#06140c';g.fillRect(0,0,w,h);g.fillStyle='#6be08f';g.font='600 46px '+DISP;g.fillText('FARB \u00b7 THE BOOKS',24,56);g.font='500 30px '+BODY;g.fillStyle='#b8f0c8';
  g.fillText('Bankroll  '+money(b.bal),24,120);g.fillText('Settled  '+money(b.pl,true),24,168);g.fillText('Record  '+b.won+'-'+b.lost,24,216);g.fillText('Open bets  '+b.open.length+'  ('+money(b.exposure)+')',24,264);
  g.strokeStyle='#2c6b45';g.lineWidth=3;g.beginPath();var pts=[0,.2,.1,.35,.3,.28,.5,.62,.55,.7];pts.forEach(function(v,k){var x=360+k*28,y=330-v*120;k?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()});
 var fbDraw=redraws[redraws.length-1];
 box(1.3,.8,.05,M(0x0b0d12,{metalness:.6,roughness:.3}),0,1.45,-.35,fg);var fsc=new T.Mesh(new T.PlaneGeometry(1.22,.72),new T.MeshBasicMaterial({map:ft}));fsc.position.set(0,1.45,-.32);fg.add(fsc);box(.06,.4,.06,M(0x1a1d24),0,1.12,-.35,fg);
 box(.3,.05,.4,M(0x2a2e33),.85,1.02,.1,fg);for(var cx=0;cx<3;cx++)for(var cz=0;cz<4;cz++)box(.06,.02,.06,M(0xe9e4d8),.77+cx*.08,1.055,-.03+cz*.08,fg);
 [[-.9,0],[-1.05,.18],[-.75,.2]].forEach(function(p,k){box(.32,.07+k*.03,.16,M(0x4c9e6c,{roughness:.8}),p[0],1.02+(.035+k*.015),p[1],fg)});
 box(.7,1.3,.6,M(0x2a2e33,{metalness:.6,roughness:.4}),FOFF.x+2.4,.65,FOFF.z-1.6);[.35,.8,1.2].forEach(function(y){box(.4,.05,.02,M(0xc9ced3,{metalness:1}),FOFF.x+2.4,y,FOFF.z-1.29)});

 // ---- the CEO desk, in the management suite facing the door
 var nCEO=scene.children.length;
 var wood=M(0x0f1116,{roughness:.2,metalness:.7});if(ENV){wood.envMap=ENV;wood.envMapIntensity=.8}
 box(10,.04,.04,glowM(0xe3b23c,1.6),0,1.25,7.71);box(.04,.04,2.6,glowM(0xe3b23c,1.6),-5,1.25,6.4);box(.04,.04,2.6,glowM(0xe3b23c,1.6),5,1.25,6.4);
 box(10,.25,2.6,wood,0,1.12,6.4);box(.4,1,2.4,wood,-4.6,.5,6.4);box(.4,1,2.4,wood,4.6,.5,6.4);box(9.2,.9,.12,wood,0,.6,7.5);
 var lap=tex(512,320,function(g,w,h){g.fillStyle='#0f2a1c';g.fillRect(0,0,w,h);g.fillStyle='#9fe0b4';g.textAlign='center';g.font='600 80px '+DISP;g.fillText(good.length+' WORTH A YES',w/2,120);g.font='500 30px '+BODY;g.fillText(P.length+' pitches today',w/2,170);
  var n=(typeof MAILN==='number'?MAILN:0);g.fillStyle=n?'#e3b23c':'#5f7a6b';g.fillRect(150,205,212,70);g.fillStyle='#0f2a1c';g.font='600 46px '+DISP;g.fillText(n?('\u2709 '+n+' NEW'):'INBOX 0',w/2,256)});
 box(2.2,.06,1.4,M(0x2c3338),0,1.28,6.2);var lid=new T.Group();lid.position.set(0,1.3,5.55);lid.rotation.x=-.28;scene.add(lid);box(2.2,1.4,.06,M(0x20262b),0,.7,0,lid);var ls=new T.Mesh(new T.PlaneGeometry(2.05,1.25),new T.MeshBasicMaterial({map:lap}));ls.position.set(0,.7,.035);lid.add(ls);
 var np=tex(512,128,function(g,w,h){g.fillStyle='#1a1208';g.fillRect(0,0,w,h);g.strokeStyle='#e3b23c';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#e3b23c';g.textAlign='center';g.font='600 78px '+DISP;g.fillText('T H E   B O S S',w/2,92)});
 var npm=box(2.4,.5,.3,M(0x1a1208),-3,1.5,5.8);var npp=panel(2.3,.45,np,-3,1.5,5.96);npp.rotation.x=0;
 mesh(new T.CylinderGeometry(.22,.2,.45,16),M(0xf3ead6),3.2,1.47,6);
 box(1.4,.08,1,M(0xe8c77a),2.4,1.28,6.8);box(1.4,.08,1,M(0xf0d79a),2.5,1.36,6.7);

 scene.children.slice(nCEO).forEach(function(o){o.position.z+=12});
 // ---- Human Resources desk, between the two offices
 (function(){var hc=0x9b6bff,gl=glowM(hc,2),dk=M(0x17141f,{roughness:.35,metalness:.55});if(ENV)dk.envMap=ENV;var G=new T.Group();G.position.set(HRD.x,0,HRD.z);scene.add(G);
  var pad=new T.Mesh(new T.PlaneGeometry(6,3.6),M(new T.Color(hc).multiplyScalar(.12),{roughness:.5,metalness:.2}));pad.rotation.x=-Math.PI/2;pad.position.y=.012;G.add(pad);
  [[6,.05,0,1.8],[6,.05,0,-1.8],[.05,3.6,3,0],[.05,3.6,-3,0]].forEach(function(e){box(e[0],.03,e[1],gl,e[2],.03,e[3],G).castShadow=false});
  box(3,.08,1.1,dk,0,.95,-.4,G);box(3,.03,.03,gl,0,.95,.16,G);box(.08,.9,1,dk,-1.4,.48,-.4,G);box(.08,.9,1,dk,1.4,.48,-.4,G);
  [-.7,.7].forEach(function(x,k){box(.34,.44,.03,M(k?0xf3ead6:0xe9d9b8),x,1.0,-.35,G).rotation.x=-1.45});
  var nt=tex(512,128,function(g,w,h){g.fillStyle='#120d1f';g.fillRect(0,0,w,h);g.strokeStyle='#9b6bff';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#d9c8ff';g.textAlign='center';g.font='600 64px '+DISP;g.fillText('HUMAN RESOURCES',w/2,86)});
  var np2=new T.Mesh(new T.PlaneGeometry(2.4,.6),new T.MeshBasicMaterial({map:nt}));np2.position.set(0,1.25,.18);G.add(np2);
  box(.7,1.4,.6,M(0x2a2533,{metalness:.6,roughness:.4}),2.4,.7,-1.2,G)})();
 // ---- robots
 var PITCH=new T.Vector3(0,0,16.2);
 var bots=[],clickables=[];

 // ---- each analyst dresses for the sport and for the slate they cover
 var TEAMC={nfl:[0xf3ead6,0x2f7a4d],nba:[0xffffff,0xd9682b],ufc:[0xe3b23c,0xc0392b],cfb:[0xf3ead6,0xb3262e]};
 function jersey(b,num,fg,bg){var t=tex(128,128,function(g2,w,h){g2.fillStyle=bg;g2.fillRect(0,0,w,h);g2.fillStyle=fg;g2.textAlign='center';g2.textBaseline='middle';g2.font='600 112px '+DISP;g2.fillText(num,w/2,h/2+8)});
  var m=new T.Mesh(new T.PlaneGeometry(.5,.5),new T.MeshStandardMaterial({map:t,roughness:.7}));m.position.set(0,.7,-.325);m.rotation.y=Math.PI;b.torso.add(m)}
 function helmet(b,shell,stripe){var p=b.part,h=b.head,sm=M(shell,{roughness:.18,metalness:.35,side:T.DoubleSide});if(ENV){sm.envMap=ENV}
  var open=1.7,back=p(new T.SphereGeometry(.47,28,18,Math.PI/2+open/2,Math.PI*2-open,0,2.05),sm,0,.32,0,h);back.scale.set(1,.92,1.06);
  var top=p(new T.SphereGeometry(.47,28,10,0,Math.PI*2,0,.95),sm,0,.32,0,h);top.scale.set(1,.92,1.06);
  var st=p(new T.TorusGeometry(.475,.045,6,28,Math.PI),M(stripe,{roughness:.3}),0,.32,0,h);st.rotation.y=Math.PI/2;st.scale.set(1,.92,1.06);
  [-1,1].forEach(function(sd){var e=p(new T.CylinderGeometry(.07,.07,.02,14),M(stripe),sd*.46,.28,.06,h);e.rotation.z=Math.PI/2});
  var fm=M(0xd8dde2,{metalness:.8,roughness:.25});if(ENV)fm.envMap=ENV;
  [.14,.24].forEach(function(y){var bar=p(new T.TorusGeometry(.36,.018,6,20,Math.PI*.7),fm,0,y,.08,h);bar.rotation.set(Math.PI/2,0,Math.PI*.15)});
  p(new T.CylinderGeometry(.018,.018,.16,6),fm,0,.19,.44,h)}
 function pads(b){var pm=M(0xe9e4d8,{roughness:.45});[-1,1].forEach(function(sd){var d=b.part(new T.SphereGeometry(.3,18,10,0,Math.PI*2,0,Math.PI/2),pm,sd*.36,.98,0,b.torso);d.scale.set(1,.5,1.15)});
  b.part(new THREE.BoxGeometry(.5,.06,.6),pm,0,1.0,0,b.torso)}
 function inHand(b,mesh){mesh.position.set(0,-.82,.12);b.shL.add(mesh);mesh.castShadow=true;return mesh}
 function football(b){var f=new T.Mesh(new T.SphereGeometry(.15,14,10),M(0x7a4a26,{roughness:.6}));f.scale.set(.62,.62,1);inHand(b,f);var lace=new T.Mesh(new T.BoxGeometry(.02,.02,.14),M(0xffffff));lace.position.set(0,.09,0);f.add(lace)}
 function gear(b,x,sp,i){var p=b.part,h=b.head,t=b.torso,name=keyOf(x),num=(name.match(/(\d+)$/)||[])[1],slot=name.replace(/^TEMP-/,'');
  var tc=TEAMC[sp];
  var VAL=/^(VINNY|VERA|VIC)-/.test(slot);
  if(sp==='nfl'){if(slot.indexOf('EARLY')!==0&&!/SADIE|POPS|TEDDY/.test(slot)&&!VAL)football(b);
   if(!/POPS/.test(slot))pads(b);
   if(!/MONTY|POPS/.test(slot))helmet(b,new T.Color(b.c).multiplyScalar(.5).getHex(),0xf3ead6)}
  if(sp==='cfb'){pads(b);
   if(!/DEAN|DUSTY/.test(slot))helmet(b,0xf3ead6,b.c);
   var pole=inHand(b,new T.Mesh(new T.CylinderGeometry(.018,.018,.95,6),M(0x8a6a3c)));pole.position.set(0,-.5,.2);
   var tri=new T.Shape();tri.moveTo(0,0);tri.lineTo(-.55,-.13);tri.lineTo(0,-.26);tri.lineTo(0,0);var flag=new T.Mesh(new T.ShapeGeometry(tri),M(b.c,{side:T.DoubleSide}));flag.position.set(0,.47,0);flag.rotation.y=Math.PI/2;pole.add(flag)}
  if(sp==='nba'){if(!b.face)p(new T.BoxGeometry(.82,.09,.66),M(0xffffff),0,.5,0,h);
   [b.shL,b.shR].forEach(function(s){p(new T.BoxGeometry(.24,.1,.26),M(0xffffff),0,-.6,0,s)});
   var ball=new T.Mesh(new T.SphereGeometry(.16,16,12),M(0xd9682b,{roughness:.7}));ball.castShadow=true;var seam=new T.Mesh(new T.TorusGeometry(.161,.008,4,24),M(0x1b1f1c));ball.add(seam);var seam2=seam.clone();seam2.rotation.y=Math.PI/2;ball.add(seam2);
   ball.position.set(-.62,.86,.25);if(!VAL){b.g.add(ball);b.ball=ball}}
  if(sp==='ufc'){[b.shL,b.shR].forEach(function(s){if(VAL)return;p(new T.SphereGeometry(.19,12,10),M(0xc0392b,{roughness:.4}),0,-.8,0,s);p(new T.CylinderGeometry(.12,.12,.12,10),M(0xf3ead6),0,-.62,0,s)});
   p(new T.BoxGeometry(.96,.17,.66),M(0xe3b23c,{metalness:.7,roughness:.25}),0,.1,0,t);p(new T.BoxGeometry(.34,.26,.06),M(0xf2d27a,{metalness:.8,roughness:.2}),0,.1,.33,t);
   if(!b.face)p(new T.BoxGeometry(.3,.06,.04),M(0xf3ead6),0,.2,.32,h)}
  if(num&&sp!=='ufc'&&!x.jersey)jersey(b,num,sp==='nba'?'#d9682b':'#f3ead6',sp==='nba'?'#ffffff':(sp==='cfb'?'#b3262e':'#1b1f1c'));
  // the slate
  var ant=new T.Vector3(0,.95,0);
  if(/THAD/.test(slot)){var moon=p(new T.TorusGeometry(.17,.055,8,16,Math.PI*1.3),new T.MeshStandardMaterial({color:0xffe9a3,emissive:0xf2c94c,emissiveIntensity:.9}),.02,1.12,0,h);moon.rotation.z=-.6}
  if(/FRED|FRANKIE/.test(slot)){var bank=p(new T.BoxGeometry(.5,.3,.06),M(0x2c3338),0,1.12,0,h);var lm=new T.MeshStandardMaterial({color:0xfffbe6,emissive:0xfff3c4,emissiveIntensity:1.4});
   for(var r=0;r<2;r++)for(var cc=0;cc<3;cc++){var L=new T.Mesh(new T.BoxGeometry(.12,.1,.02),lm);L.position.set(-.15+cc*.15,-.06+r*.13,.035);bank.add(L)}}
  if(/SADIE/.test(slot)){var fing=inHand(b,new T.Mesh(new T.BoxGeometry(.26,.34,.08),M(0xe3b23c)));fing.position.y=-.7;var f1=new T.Mesh(new T.BoxGeometry(.08,.32,.08),M(0xe3b23c));f1.position.set(-.06,.32,0);fing.add(f1)}
  if(/MONTY/.test(slot)){var band=p(new T.TorusGeometry(.44,.035,6,20,Math.PI),M(0x1b1f1c),0,.42,0,h);band.rotation.y=Math.PI/2;
   [-.47,.47].forEach(function(xx){p(new T.CylinderGeometry(.13,.13,.08,14),M(0x1b1f1c),xx,.38,0,h).rotation.z=Math.PI/2});var mic=p(new T.CylinderGeometry(.015,.015,.36,6),M(0x1b1f1c),-.4,.2,.18,h);mic.rotation.x=Math.PI/2;mic.rotation.z=.3;p(new T.SphereGeometry(.045,8,6),M(0x3a3f44),-.33,.17,.36,h)}
  if(/NINA/.test(slot)){t.children.forEach(function(m){if(m.geometry&&m.geometry.type==='ConeGeometry')m.visible=false});
   [-1,1].forEach(function(sd){var bw=p(new T.ConeGeometry(.09,.18,4),M(0x111111),sd*.09,.92,.33,t);bw.rotation.z=sd*Math.PI/2});p(new T.SphereGeometry(.04,8,6),M(0x111111),0,.92,.34,t);
   var star=p(new T.OctahedronGeometry(.1),new T.MeshStandardMaterial({color:0xfff3c4,emissive:0xe3b23c,emissiveIntensity:.8}),0,1.1,0,h);star.scale.y=1.4}
  if(/EARLY/.test(slot)){var mug=inHand(b,new T.Mesh(new T.CylinderGeometry(.1,.09,.2,14),M(0xf3ead6)));mug.position.y=-.84;var hd=new T.Mesh(new T.TorusGeometry(.06,.018,6,12),M(0xf3ead6));hd.position.x=.11;mug.add(hd);
   var cof=new T.Mesh(new T.CylinderGeometry(.085,.085,.01,14),M(0x4a2c17));cof.position.y=.096;mug.add(cof)}
  if(/LOU/.test(slot)){var sg=M(0x0d0f12,{metalness:.5,roughness:.15});p(new T.BoxGeometry(.24,.13,.03),sg,-.17,.36,.385,h);p(new T.BoxGeometry(.24,.13,.03),sg,.17,.36,.385,h);p(new T.BoxGeometry(.12,.03,.03),sg,0,.38,.385,h)}
  if(/SWISH/.test(slot)){var rim=p(new T.TorusGeometry(.2,.022,8,24),M(0xe05a1a,{metalness:.4}),0,1.12,.12,h);rim.rotation.x=Math.PI/2;
   var net=p(new T.CylinderGeometry(.2,.13,.24,12,1,true),new T.MeshStandardMaterial({color:0xffffff,wireframe:true}),0,.99,.12,h);p(new T.BoxGeometry(.5,.34,.03),M(0xffffff),0,1.25,-.1,h)}
  if(/DEAN/.test(slot)){p(new T.BoxGeometry(.95,.05,.95),M(0x1b1f1c),0,.68,0,h);p(new T.BoxGeometry(.45,.12,.45),M(0x1b1f1c),0,.6,0,h);var tas=p(new T.CylinderGeometry(.015,.015,.3,6),M(0xe3b23c),.4,.55,.4,h)}
  if(/DUSTY/.test(slot)){var hat=M(0x8a5a2b,{roughness:.9});p(new T.CylinderGeometry(.62,.62,.04,20),hat,0,.64,0,h);p(new T.CylinderGeometry(.3,.36,.3,16),hat,0,.8,0,h);p(new T.CylinderGeometry(.365,.365,.06,16),M(0x3a2414),0,.69,0,h)}
  if(/NOONAN/.test(slot)){var sun=p(new T.SphereGeometry(.13,14,10),new T.MeshStandardMaterial({color:0xffd23f,emissive:0xffb300,emissiveIntensity:.9}),0,1.12,0,h);
   for(var k=0;k<8;k++){var ray=new T.Mesh(new T.ConeGeometry(.035,.12,5),sun.material);var a=k*Math.PI/4;ray.position.set(Math.cos(a)*.2,Math.sin(a)*.2,0);ray.rotation.z=a-Math.PI/2;sun.add(ray)}}
  if(VAL){var mg=inHand(b,new T.Group());mg.position.set(0,-.86,.14);var rimM=M(0x2a2e33,{metalness:.8,roughness:.25});
   var rr=new T.Mesh(new T.TorusGeometry(.13,.022,8,24),rimM);rr.position.y=-.2;mg.add(rr);var lens=new T.Mesh(new T.CircleGeometry(.12,24),new T.MeshStandardMaterial({color:0xbfe6ff,transparent:true,opacity:.35,roughness:0,metalness:.5,side:T.DoubleSide}));lens.position.y=-.2;mg.add(lens);
   var hdl=new T.Mesh(new T.CylinderGeometry(.025,.025,.2,8),M(0x3a2414));hdl.position.y=-.02;mg.add(hdl);mg.rotation.x=-.6;
   var tag=p(new T.BoxGeometry(.2,.13,.02),M(0xf6c94b,{roughness:.6}),.24,.72,.33,t);tag.rotation.z=-.3;p(new T.CylinderGeometry(.006,.006,.14,4),M(0xf3ead6),.19,.83,.33,t).rotation.z=.5}
  if(/POPS/.test(slot)){var cap=M(0xc0392b,{roughness:.8});p(new T.CylinderGeometry(.4,.42,.2,18),cap,0,.7,-.02,h);p(new T.BoxGeometry(.6,.04,.34),cap,0,.62,.42,h);
   p(new T.BoxGeometry(.7,.85,.03),M(0xf7f2e6,{roughness:.9}),0,.38,.32,t);p(new T.BoxGeometry(.3,.18,.02),M(0xe9dcc0),0,.25,.34,t);
   var spat=inHand(b,new T.Mesh(new T.CylinderGeometry(.02,.02,.5,6),M(0x3a2414)));spat.position.set(0,-.95,.15);var blade=new T.Mesh(new T.BoxGeometry(.16,.2,.02),M(0xb8bec4,{metalness:.7,roughness:.3}));blade.position.y=-.32;spat.add(blade)}
  if(/TEDDY/.test(slot)){var py=inHand(b,new T.Mesh(new T.BoxGeometry(.16,.5,.16),M(0xff7a1a,{roughness:.5})));py.position.set(0,-.82,.16);var pyw=new T.Mesh(new T.BoxGeometry(.165,.07,.165),M(0xffffff));pyw.position.y=.1;py.add(pyw);
   var six=p(new T.OctahedronGeometry(.11),new T.MeshStandardMaterial({color:0xffe9a3,emissive:0xe3b23c,emissiveIntensity:.8}),0,1.12,0,h);six.scale.set(.62,1,.62);six.rotation.z=Math.PI/2}
  if(/^TEMP/.test(name)){var badge=p(new T.BoxGeometry(.2,.26,.02),M(0xffffff),.25,.68,.32,t);var cord=p(new T.TorusGeometry(.2,.012,4,16,Math.PI),M(0x2b6cb0),.25,.85,.3,t);cord.rotation.z=Math.PI}
 }
 var RB={};function rbox(w,h,d,r){var key=[w,h,d,r].join();if(RB[key])return RB[key];var b=.025,W=w-2*b,H=h-2*b,R=Math.min(r,W/2-.001,H/2-.001),sh=new T.Shape();
  sh.moveTo(-W/2+R,-H/2);sh.lineTo(W/2-R,-H/2);sh.quadraticCurveTo(W/2,-H/2,W/2,-H/2+R);sh.lineTo(W/2,H/2-R);sh.quadraticCurveTo(W/2,H/2,W/2-R,H/2);sh.lineTo(-W/2+R,H/2);sh.quadraticCurveTo(-W/2,H/2,-W/2,H/2-R);sh.lineTo(-W/2,-H/2+R);sh.quadraticCurveTo(-W/2,-H/2,-W/2+R,-H/2);
  var geo=new T.ExtrudeGeometry(sh,{depth:Math.max(.01,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:5});geo.translate(0,0,-(d-2*b)/2);RB[key]=geo;return geo}
 // a cartoon face for analysts who play a particular star
 // cartoon faces for the athlete personas: skin, hair, beard and brows, nothing more detailed than that
 var FACES={'Ilia Topuria':{skin:0xd8a47f,hair:0x241710,cut:'short',beard:'full',brow:.16},'LeBron James':{skin:0x6b4429,hair:0x17100b,cut:'buzz',beard:'short',band:true,brow:.05},
  'Jalen Brunson':{skin:0x8a5a3c,hair:0x17100b,cut:'buzz',beard:'short',brow:.06},'Justin Herbert':{skin:0xf0c8a8,hair:0x6b4a2e,cut:'short',beard:'none'},'Caleb Williams':{skin:0x6e4630,hair:0x17100b,cut:'buzz',beard:'stache'},
  'Shedeur Sanders':{skin:0x6a4330,hair:0x17100b,cut:'buzz',beard:'stache'},'Fernando Mendoza':{skin:0xe2b08a,hair:0x2a1b12,cut:'short',beard:'none'},'Kirk Cousins':{skin:0xf2cbb0,hair:0x7a5434,cut:'short',beard:'none'},
  'Patrick Mahomes':{skin:0xb07a52,hair:0x2a1a10,cut:'curly',beard:'stubble'},'Cooper Flagg':{skin:0xf3cdb2,hair:0x8a6a44,cut:'short',beard:'none'},'Jayden Daniels':{skin:0x5f3c2a,hair:0x17100b,cut:'buzz',beard:'stache'},
  'Jonathan Taylor':{skin:0x5e3b29,hair:0x17100b,cut:'buzz',beard:'short'},'Brock Purdy':{skin:0xf2c9ad,hair:0x6e4c30,cut:'short',beard:'none'},'Conor McGregor':{skin:0xefc4a2,hair:0x5a3a24,beardc:0x9a5a2e,cut:'buzz',beard:'full',brow:.12}};
 var FACE_DEFAULT={skin:0xc9956f,hair:0x2a1a12,cut:'short',beard:'none'};
 function drawFace(head,F,part,blink){head.children.forEach(function(m){if(m.position.y>.02&&m.position.y<.64)m.visible=false});blink.length=0;
  var sk=new T.MeshStandardMaterial({color:F.skin,roughness:.6}),hr=new T.MeshStandardMaterial({color:F.hair,roughness:.9}),dk=new T.MeshStandardMaterial({color:0x140d09,roughness:.7}),wh=new T.MeshStandardMaterial({color:0xf6f3ee,roughness:.4});
  var sc=part(new T.SphereGeometry(.34,28,20),sk,0,.34,0,head);sc.scale.set(1,1.12,1);
  [-1,1].forEach(function(sd){var e=part(new T.SphereGeometry(.07,12,10),sk,sd*.33,.33,0,head);e.scale.set(.5,1,.8);
   var w=part(new T.SphereGeometry(.055,14,10),wh,sd*.12,.385,.29,head);w.scale.z=.5;var pu=part(new T.SphereGeometry(.028,10,8),dk,sd*.12,.385,.315,head);blink.push(w,pu);
   var br=part(new T.BoxGeometry(.13,.032,.03),hr,sd*.12,.465,.305,head);br.rotation.z=-sd*(F.brow||.08)});
  var no=part(new T.ConeGeometry(.04,.11,10),sk,0,.32,.36,head);no.rotation.x=Math.PI/2;
  part(new T.BoxGeometry(.13,.022,.02),new T.MeshStandardMaterial({color:0x5a2a22,roughness:.6}),0,.225,.33,head);
  var cap=part(new T.SphereGeometry(.355,28,12,0,Math.PI*2,0,F.cut==='buzz'?.72:.95),hr,0,.36,-.01,head);cap.scale.set(1.02,1.12,1.03);
  if(F.cut==='curly'){var top=part(new T.CylinderGeometry(.24,.29,.18,18),hr,0,.74,-.02,head);for(var q=0;q<10;q++){var a=q/10*Math.PI*2;part(new T.SphereGeometry(.07,8,6),hr,Math.cos(a)*.22,.82,Math.sin(a)*.22-.02,head)}}
  var bc=F.beardc?new T.MeshStandardMaterial({color:F.beardc,roughness:.9}):hr;if(F.beard==='full'||F.beard==='short'||F.beard==='stubble'){var bm=F.beard==='stubble'?new T.MeshStandardMaterial({color:F.beardc||F.hair,roughness:1,transparent:true,opacity:.45}):bc;
   var bd=part(new T.SphereGeometry(.352,28,14,0,Math.PI,F.beard==='full'?1.62:1.78,F.beard==='full'?1.05:.85),bm,0,.36,0,head);bd.scale.set(1.03,1.12,1.06)}
  if(F.beard!=='none')part(new T.BoxGeometry(F.beard==='stache'?.13:.17,F.beard==='stache'?.025:.035,.03),bc,0,.262,.325,head);
  if(F.band){var bn=part(new T.TorusGeometry(.35,.035,8,30),wh,0,.5,0,head);bn.rotation.x=Math.PI/2;bn.scale.set(1.02,1.04,1)}}
 // battle mode for live tickets: an energy shell, jets under the feet, and one orbiting ring per leg that has hit
 var LIVEN=0;
 function battleGear(g,lv,i){var hot=new T.Color(0x22e6ff).lerp(new T.Color(0xffc23a),Math.min(1,lv.hits/Math.max(1,lv.n-1)));
  var aura=new T.Mesh(new T.SphereGeometry(1.25,24,18),new T.MeshBasicMaterial({color:hot,transparent:true,opacity:.14+.06*lv.hits,blending:T.AdditiveBlending,depthWrite:false}));aura.position.y=1.15;aura.scale.set(1,1.25,1);g.add(aura);
  var jets=[];[-.2,.2].forEach(function(dx){var f=new T.Mesh(new T.ConeGeometry(.16,.9,12,1,true),new T.MeshBasicMaterial({color:0xff9a3c,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));f.rotation.x=Math.PI;f.position.set(dx,-.45,.05);g.add(f);jets.push(f)});
  var rings=[];for(var k=0;k<lv.hits;k++){var r=new T.Mesh(new T.TorusGeometry(.95+k*.18,.035,8,40),new T.MeshBasicMaterial({color:new T.Color(0xffd36a).multiplyScalar(1.8)}));r.position.y=1.15;r.rotation.set(Math.PI/2+.5*(k%2?1:-1),k*.9,0);g.add(r);rings.push(r)}
  g.userData.battle={aura:aura,jets:jets,rings:rings,slot:LIVEN++}}
 function bot(x,i){var sp=x.sport||'nfl',c=x.color||HEX[sp],sleep=!x.legs.length,g=new T.Group();
  // every robot shares one frame size so the gear fits, but the build, finish, eyes and height come from its name
  var nm0=x.id==='marv'?'MARV':x.id==='farb'?'FARB':staff(x)[0],hs=0;for(var q=0;q<nm0.length;q++)hs=(hs*31+nm0.charCodeAt(q))>>>0;
  var kind=['sentinel','brawler','classic'][hs%3],EYE=[0x5ee7ff,0xffb547,0xb8ff6a,0xff5d73,0xf2f2ff][(hs>>3)%5],TRIM=[0x2a2f35,0xc9ced3,0xb08d57,0x1d3b52][(hs>>6)%4];
  if(x.id==='marv'){kind='sentinel';EYE=0x9fd3ff;TRIM=0xc9ced3}if(x.id==='farb'){kind='classic';EYE=0x6aff9e;TRIM=0x2a2f35}
  g.scale.setScalar(.93+((hs>>9)%8)*.02);
  var body=M(c,{roughness:.32,metalness:.55}),dark=M(0x2a2e33,{roughness:.35,metalness:.85}),trim=M(TRIM,{roughness:.3,metalness:.8}),rub=M(0x16181b,{roughness:.9}),chrome=M(0xd9dde2,{roughness:.12,metalness:1}),
   glass=new T.MeshStandardMaterial({color:0x0b0e12,roughness:.05,metalness:.9}),eyeM=new T.MeshStandardMaterial({color:EYE,emissive:new T.Color(EYE),emissiveIntensity:sleep?.08:1.6}),
   glow=new T.MeshStandardMaterial({color:c,emissive:new T.Color(c),emissiveIntensity:sleep?.1:.9});
  [body,dark,trim,chrome,glass].forEach(function(m){if(ENV){m.envMap=ENV;m.envMapIntensity=1}});
  function part(geo,mat,px,py,pz,par){var m=new T.Mesh(geo,mat);m.position.set(px,py,pz);m.castShadow=true;m.userData.bot=i;m.userData.robo=1;(par||g).add(m);clickables.push(m);return m}
  function cyl(r1,r2,h,mat,px,py,pz,par,seg){return part(new T.CylinderGeometry(r1,r2,h,seg||18),mat,px,py,pz,par)}
  function ball(r,mat,px,py,pz,par){return part(new T.SphereGeometry(r,16,12),mat,px,py,pz,par)}
  var blink=[];
  // legs: hip pivot, thigh, knee, shin with a piston, foot
  var hipL=new T.Group(),hipR=new T.Group();hipL.position.set(-.2,.75,0);hipR.position.set(.2,.75,0);g.add(hipL);g.add(hipR);
  [hipL,hipR].forEach(function(h){ball(.11,dark,0,0,0,h);cyl(.11,.09,.3,body,0,-.17,0,h);ball(.085,dark,0,-.36,0,h);
   cyl(.085,.07,.3,trim,0,-.53,0,h);cyl(.018,.018,.26,chrome,0,-.52,.09,h,8);part(rbox(.24,.11,.38,.04),rub,0,-.72,.05,h)});
  // torso: pelvis, ribbed waist, chest shell with a panel, vents and status lights
  var torso=new T.Group();torso.position.y=.75;g.add(torso);
  part(rbox(.7,.2,.46,.06),dark,0,.08,0,torso);
  for(var k=0;k<3;k++)part(new T.TorusGeometry(.24-k*.005,.035,8,22),trim,0,.22+k*.06,0,torso).rotation.x=Math.PI/2;
  cyl(.25,.26,.2,dark,0,.28,0,torso);
  var chest=null;
  if(kind==='sentinel'){chest=part(rbox(.92,.6,.58,.16),body,0,.72,0,torso);part(rbox(.5,.32,.04,.05),trim,0,.74,.29,torso)}
  else if(kind==='brawler'){chest=part(rbox(1.0,.66,.62,.1),body,0,.7,0,torso);part(rbox(.36,.2,.04,.04),glass,-.2,.78,.31,torso);[-.07,0,.07].forEach(function(dy){part(new T.BoxGeometry(.3,.025,.02),dark,.2,.74+dy,.315,torso)})}
  else{chest=cyl(.42,.36,.66,body,0,.7,0,torso,26);cyl(.425,.425,.05,trim,0,.98,0,torso,26);cyl(.365,.365,.05,trim,0,.4,0,torso,26)}
  [-.28,-.2].forEach(function(xx,j){part(new T.SphereGeometry(.022,8,6),new T.MeshStandardMaterial({color:j?0x7dff9a:0xffc04d,emissive:j?0x2cff6a:0xffa400,emissiveIntensity:sleep?.1:1.2}),xx,.6,.31,torso)});
  part(new T.BoxGeometry(.3,.08,.02),M(0xf3ead6),0,.95,.3,torso);
  var tie=part(new T.ConeGeometry(.08,.46,4),M(0xe3b23c,{metalness:.3}),0,.68,.31,torso);tie.rotation.x=Math.PI;
  // arms: shoulder ball, upper arm, elbow, forearm, hand with fingers
  var shL=new T.Group(),shR=new T.Group();shL.position.set(-.58,.9,0);shR.position.set(.58,.9,0);torso.add(shL);torso.add(shR);
  [shL,shR].forEach(function(sh,j){var sd=j?1:-1;ball(.14,trim,0,0,0,sh);part(rbox(.26,.16,.3,.06),body,sd*.03,.08,0,sh);cyl(.08,.07,.3,body,0,-.2,0,sh);ball(.075,dark,0,-.38,.01,sh);
   cyl(.07,.06,.28,trim,0,-.54,.03,sh);cyl(.075,.075,.05,dark,0,-.68,.03,sh);part(rbox(.12,.12,.06,.02),dark,0,-.76,.04,sh);
   for(var f=0;f<3;f++)cyl(.016,.014,.1,dark,-.04+f*.04,-.86,.05,sh,6);cyl(.017,.015,.08,dark,-sd*.07,-.78,.07,sh,6).rotation.z=sd*.6});
  var folder=null;if(!sleep){folder=part(new T.BoxGeometry(.55,.4,.05),M(x.folder||0xe8c77a),0,-.66,.22,shR);folder.rotation.set(-.3,0,.15)}
  // the jersey: a real player from the pitch, in his team's colors
  var tmp=!x.role&&/^TEMP-/.test(keyOf(x)),J=tmp?null:(x.jersey||(!x.role&&typeof PERSONAS!=='undefined'&&PERSONAS[keyOf(x)]));if(J&&!x.role&&chest){tie.visible=false;
   var jm=new T.MeshStandardMaterial({color:new T.Color(J.c1),roughness:.75,metalness:0}),dep=kind==='classic'?.465:kind==='brawler'?.35:.33;
   var shirt=part(chest.geometry,jm,0,chest.position.y-.02,0,torso);shirt.scale.set(kind==='classic'?1.08:1.05,1.1,kind==='classic'?1.08:1.1);
   var hem=part(new T.CylinderGeometry(kind==='classic'?.38:.42,kind==='classic'?.38:.42,.06,20),M(new T.Color(J.c2)),0,chest.position.y-.33,0,torso);hem.scale.z=kind==='classic'?1:.72;
   function plate(back){var t=tex(256,256,function(g,w,h){g.fillStyle=J.c1;g.fillRect(0,0,w,h);g.textAlign='center';g.lineJoin='round';
     if(back){var nm=J.n||'';g.font='600 '+(nm.length>8?40:52)+'px '+DISP;g.fillStyle=J.c2;g.fillText(nm,w/2,58)}
     g.font='600 '+(back?150:110)+'px '+DISP;g.lineWidth=10;g.strokeStyle='rgba(0,0,0,.45)';var nb=String(J.num||'');if(nb){g.strokeText(nb,w/2,back?208:170);g.fillStyle=J.c2;g.fillText(nb,w/2,back?208:170)}});
    var m=new T.Mesh(new T.PlaneGeometry(.5,.5),new T.MeshStandardMaterial({map:t,roughness:.75}));m.userData.plate=back?'back':'front';m.userData.robo=1;m.position.set(0,chest.position.y+.02,back?-dep-.012:dep+.012);if(back)m.rotation.y=Math.PI;torso.add(m)}
   plate(false);plate(true);
   [shL,shR].forEach(function(sh){var sl=part(new T.CylinderGeometry(.115,.105,.24,14),jm,0,-.1,0,sh);var band=part(new T.TorusGeometry(.108,.018,6,16),M(new T.Color(J.c2)),0,-.21,0,sh);band.rotation.x=Math.PI/2})}
  // neck and head
  var head=new T.Group();head.position.y=1.05;torso.add(head);
  cyl(.11,.13,.12,dark,0,-.04,0,head);for(var k2=0;k2<2;k2++)part(new T.TorusGeometry(.12,.018,6,16),chrome,0,-.07+k2*.05,0,head).rotation.x=Math.PI/2;
  if(kind==='sentinel'){var dome=ball(.38,body,0,.32,0,head);dome.scale.set(1,.86,.9);
   var vis=part(new T.CylinderGeometry(.385,.385,.17,28,1,true,-1.1,2.2),glass,0,.34,0,head);vis.scale.z=.92;
   var strip=part(new T.BoxGeometry(.44,.035,.02),eyeM,0,.35,.355,head);blink.push(strip);
   [-1,1].forEach(function(sd){cyl(.08,.08,.06,trim,sd*.37,.32,0,head).rotation.z=Math.PI/2})}
  else if(kind==='brawler'){part(rbox(.76,.56,.6,.12),body,0,.31,0,head);part(rbox(.6,.2,.04,.05),dark,0,.36,.3,head);
   [-.16,.16].forEach(function(xx){var rim=cyl(.1,.1,.06,chrome,xx,.36,.31,head,20);rim.rotation.x=Math.PI/2;var iris=ball(.07,eyeM,xx,.36,.33,head);iris.scale.z=.4;blink.push(iris);var ln=ball(.072,glass,xx,.36,.345,head);ln.scale.z=.25;ln.material=new T.MeshStandardMaterial({color:0x111111,transparent:true,opacity:.35,roughness:0,metalness:1})});
   part(new T.BoxGeometry(.3,.04,.02),dark,0,.16,.31,head)}
  else{cyl(.35,.35,.6,body,0,.31,0,head,28);cyl(.36,.36,.04,trim,0,.62,0,head,28);cyl(.36,.36,.04,trim,0,.01,0,head,28);
   var scr=tex(128,80,function(g2,w,h){g2.fillStyle='#05080a';g2.fillRect(0,0,w,h);g2.fillStyle='#'+new T.Color(EYE).getHexString();if(sleep){g2.fillRect(26,40,26,5);g2.fillRect(76,40,26,5)}else{g2.beginPath();g2.ellipse(39,38,11,15,0,0,7);g2.ellipse(89,38,11,15,0,0,7);g2.fill()}});
   var face=part(new T.PlaneGeometry(.46,.29),new T.MeshStandardMaterial({map:scr,emissive:new T.Color(0xffffff),emissiveMap:scr,emissiveIntensity:sleep?.3:1.1,roughness:.2}),0,.33,.352,head);blink.push(face)}
  if(sleep&&kind!=='classic')blink.forEach(function(m){m.scale.y=.25});
  cyl(.04,.05,.05,dark,0,.66,0,head,10);cyl(.012,.012,.28,chrome,0,.8,0,head,6);var bulb=part(new T.SphereGeometry(.06,12,10),glow,0,.95,0,head);
  var PJ=(!x.role&&typeof PERSONAS!=='undefined'&&PERSONAS[keyOf(x)])||null,FACE=x.role||/^TEMP-/.test(keyOf(x))||!PJ?null:(FACES[PJ.who]||FACE_DEFAULT);
  if(FACE)drawFace(head,FACE,part,blink);
  var b0={face:FACE,g:g,torso:torso,head:head,shL:shL,shR:shR,bulb:bulb,part:part,body:body,c:c};
  if(!x.role&&x.id!=='marv'&&x.id!=='farb')gear(b0,x,sp,i);
  var ring=new T.Mesh(new T.TorusGeometry(.75,.05,8,40),new T.MeshBasicMaterial({color:0xe3b23c}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;ring.visible=false;g.add(ring);
  scene.add(g);
  var zn=x.id==='marv'||x.id==='farb'||x.role==='hr'?ZONE.mgmt:(ZONE[x.sport||'nfl']||ZONE.nfl),hp0=zn.rand(),home=new T.Vector3(hp0.x,0,hp0.z);
  g.position.copy(home);g.rotation.y=Math.random()*6;
  var LV=liveOf(x);if(LV&&!LV.dead)battleGear(g,LV,i);
  var b={chest:chest,kind:kind,J:J||null,lv:LV&&!LV.dead?LV:null,blink:blink,bl:2+Math.random()*4,ball:b0.ball||null,x:x,i:i,g:g,torso:torso,head:head,hipL:hipL,hipR:hipR,shL:shL,shR:shR,bulb:bulb,ring:ring,sleep:sleep,zone:zn,target:home.clone(),home:home.clone(),state:'idle',timer:Math.random()*2,phase:Math.random()*6,speed:1.05+Math.random()*.35,seed:Math.random()*10,mats:[body]};
  // label
  var el=document.createElement('div');el.className='o3tag'+(sleep?' zz':'');tags.appendChild(el);b.el=el;
  bots.push(b);return b}
 function tagHtml(b){if(b.role)return roleTag(b);var x=b.x,st=staff(x),d=DEC[x.id];
  var l2=b.sleep?'Nothing today · zz':x.kind==='td'?'5-leg TD parlay':x.kind==='value'?x.legs.length+' value singles':(x.noprice?x.legs.length+' leads · no prices':'Hits '+pc(x.hit)+' · <span class="'+(x.ev>0?'pos':'neg')+'">'+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'% EV</span>');
  return '<b>'+st[0]+'</b><span>'+l2+'</span>'+(d?'<em class="'+(d==='yes'?'yes':'no')+'">'+(d==='yes'?'APPROVED':'PASSED')+'</em>':'')}
 P.forEach(function(x,i){var b=bot(x,i);b.el.innerHTML=tagHtml(b)});
 // the top performer powers up: a blazing gold aura, crackling arcs, rising sparks, floating off the floor
 var PWR=[];
 // the leader's body: real muscle groups in skin and a fitted jersey, built over the robot frame
 function jacked(b){var x=b.x,PJ=(typeof PERSONAS!=='undefined'&&PERSONAS[keyOf(x)])||null,F=(PJ&&FACES[PJ.who])||FACE_DEFAULT,J=b.J||{c1:'#3a3f44',c2:'#ffffff'};
  var skin=new T.MeshStandardMaterial({color:F.skin,roughness:.55,metalness:0}),jer=new T.MeshStandardMaterial({color:new T.Color(J.c1),roughness:.8}),trimM=new T.MeshStandardMaterial({color:new T.Color(J.c2),roughness:.7}),pants=new T.MeshStandardMaterial({color:0x2a2e35,roughness:.85});
  function add(geo,mat,px,py,pz,par,sx,sy,sz){var m=new T.Mesh(geo,mat);m.position.set(px,py,pz);if(sx)m.scale.set(sx,sy,sz);m.castShadow=true;m.userData.bot=b.i;par.add(m);clickables.push(m);return m}
  var S=function(r){return new T.SphereGeometry(r,20,14)};
  b.torso.scale.set(1.16,1.05,1.12);
  // arms: delts under a short sleeve, biceps and triceps, elbow, forearm, fist
  [b.shL,b.shR].forEach(function(sh,j){var sd=j?1:-1;sh.position.x=sd*.66;sh.children.forEach(function(m){if(m.userData.bot!=null&&!(m.geometry&&m.geometry.parameters&&m.geometry.parameters.width===.55))m.visible=false});
   add(S(.235),skin,sd*.04,-.02,0,sh,1.05,.9,1);add(new T.CylinderGeometry(.24,.21,.24,18,1,true),jer,sd*.03,-.07,0,sh);add(new T.TorusGeometry(.215,.024,6,20),trimM,sd*.03,-.19,0,sh).rotation.x=Math.PI/2;
   add(S(.165),skin,0,-.31,.07,sh,1,1.6,1.05);add(S(.15),skin,0,-.3,-.08,sh,1.05,1.65,1);add(S(.085),skin,0,-.5,0,sh);
   add(new T.CylinderGeometry(.125,.08,.32,16),skin,0,-.66,0,sh);add(S(.13),skin,sd*.01,-.6,.01,sh,1,1.45,1);add(S(.105),skin,0,-.86,.01,sh,1,1.05,.75)});
  // chest: pecs and abs in the fitted jersey, traps and a thick neck in skin
  var c=b.chest,dep=b.kind==='classic'?.465:b.kind==='brawler'?.35:.33,cy=c?c.position.y:.7;
  b.torso.children.forEach(function(m){if(m.userData.plate==='front')m.visible=false});
  [-1,1].forEach(function(sd){add(S(.21),jer,sd*.17,cy+.14,dep-.05,b.torso,1.15,.72,.5);add(S(.17),skin,sd*.2,1.0,-.04,b.torso,1.25,.6,.9)});
  for(var r=0;r<3;r++)[-1,1].forEach(function(sd){add(new T.BoxGeometry(.13,.095,.06),jer,sd*.075,cy-.08-r*.1,dep-.01,b.torso)});
  add(new T.BoxGeometry(.04,.34,.05),trimM,0,cy-.18,dep+.005,b.torso);
  add(new T.CylinderGeometry(.15,.17,.18,18),skin,0,1.03,0,b.torso);
  // legs: quads and calves in game pants
  [b.hipL,b.hipR].forEach(function(h,j){h.position.x=(j?1:-1)*.24;add(S(.19),pants,0,-.18,.03,h,1,1.6,1.12);add(S(.13),pants,0,-.55,-.05,h,1,1.5,1.05);add(new T.CylinderGeometry(.12,.11,.12,14),trimM,0,-.4,0,h)});
  var capeT=tex(64,128,function(c2,w,h){var gr=c2.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#7a0d1e');gr.addColorStop(1,'#b3182e');c2.fillStyle=gr;c2.fillRect(0,0,w,h);c2.fillStyle='#e3b23c';c2.fillRect(0,h-8,w,8);c2.fillRect(0,0,3,h);c2.fillRect(w-3,0,3,h)});
  var cg=new T.PlaneGeometry(1.15,1.6,6,10);cg.translate(0,-.8,0);var cape=new T.Mesh(cg,new T.MeshStandardMaterial({map:capeT,side:T.DoubleSide,roughness:.7}));cape.position.set(0,1.05,-dep-.06);cape.rotation.x=.12;b.torso.add(cape);
  b.cape={m:cape,base:Float32Array.from(cg.attributes.position.array)}}
 function powerUp(b){jacked(b);var g=b.g,fl=tex(128,256,function(c,w,h){var gr=c.createRadialGradient(64,170,4,64,150,120);gr.addColorStop(0,'rgba(255,255,230,1)');gr.addColorStop(.25,'rgba(255,222,90,.95)');gr.addColorStop(.6,'rgba(255,160,20,.45)');gr.addColorStop(1,'rgba(255,120,0,0)');c.fillStyle=gr;
   c.beginPath();c.moveTo(64,6);c.bezierCurveTo(118,90,124,190,64,252);c.bezierCurveTo(4,190,10,90,64,6);c.fill()});
  var outer=new T.Sprite(new T.SpriteMaterial({map:fl,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.85}));outer.scale.set(3.4,5,1);outer.position.y=1.5;g.add(outer);
  var inner=new T.Sprite(new T.SpriteMaterial({map:fl,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xfff6d0,opacity:.7}));inner.scale.set(2.2,3.4,1);inner.position.y=1.3;g.add(inner);
  var n=60,pos=new Float32Array(n*3),sp=[];for(var k=0;k<n;k++){sp.push([(Math.random()-.5)*1.8,Math.random()*3,(Math.random()-.5)*1.8,.8+Math.random()*1.6])}
  var pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));var pts=new T.Points(pg,new T.PointsMaterial({color:0xffe08a,size:.09,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));g.add(pts);
  var arcs=[];for(var a2=0;a2<3;a2++){var lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(new Float32Array(10*3),3));var ln=new T.Line(lg,new T.LineBasicMaterial({color:new T.Color(0xcff8ff).multiplyScalar(2),transparent:true,blending:T.AdditiveBlending}));g.add(ln);arcs.push(ln)}
  var glow=new T.PointLight(0xffc23a,1.4,7);glow.position.y=1.4;g.add(glow);
  PWR.push({b:b,outer:outer,inner:inner,pts:pts,sp:sp,arcs:arcs,glow:glow,next:0})}
 function powerTick(t,dt){PWR.forEach(function(p){var g=p.b.g,cp=p.b.cape;if(cp){var ar=cp.m.geometry.attributes.position;for(var k=0;k<ar.count;k++){var y=cp.base[k*3+1],x=cp.base[k*3];ar.setZ(k,-Math.abs(y)*.25-Math.sin(t*4+y*3+x*2)*.08*Math.abs(y))}ar.needsUpdate=true};f=1+Math.sin(t*22)*.04+Math.sin(t*37)*.03;p.outer.scale.set(3.4*f,5*(1+Math.sin(t*15)*.05),1);p.inner.scale.set(2.2*f,3.4*f,1);p.outer.material.opacity=.7+.2*Math.sin(t*19);p.glow.intensity=1.2+.4*Math.sin(t*13);
  if(!p.b.lv)g.position.y=.3+Math.sin(t*2.2)*.12;
  var a=p.pts.geometry.attributes.position;p.sp.forEach(function(s,k){s[1]+=dt*s[3];if(s[1]>3.4){s[1]=0;s[0]=(Math.random()-.5)*1.8;s[2]=(Math.random()-.5)*1.8}a.setXYZ(k,s[0],s[1],s[2])});a.needsUpdate=true;
  if(t>p.next){p.next=t+.08+Math.random()*.12;p.arcs.forEach(function(ln){var on=Math.random()<.6;ln.visible=on;if(!on)return;var q=ln.geometry.attributes.position,x=(Math.random()-.5)*1.4,y=.4+Math.random()*1.8,z=(Math.random()-.5)*1.4;
   for(var k=0;k<10;k++){x+=(Math.random()-.5)*.3;y+=.08+Math.random()*.08;z+=(Math.random()-.5)*.3;q.setXYZ(k,x,y,z)}q.needsUpdate=true})}})}
 var top=LB[0];if(top&&(top.bets||top.won||top.hit)){bots.forEach(function(b){if(!b.role&&keyOf(b.x)===top.name&&!b.crown){powerUp(b);var cg=new T.Group(),cm=new T.MeshStandardMaterial({color:0xffd36a,emissive:0xe3b23c,emissiveIntensity:.9,metalness:.9,roughness:.2});
  var band=new T.Mesh(new T.CylinderGeometry(.22,.2,.12,16,1,true),cm);cg.add(band);for(var q=0;q<6;q++){var sp=new T.Mesh(new T.ConeGeometry(.05,.14,4),cm);var a=q/6*Math.PI*2;sp.position.set(Math.cos(a)*.21,.12,Math.sin(a)*.21);cg.add(sp)}
  cg.position.set(0,.84,0);b.head.add(cg);b.crown=cg}})}
 // ---- the shamed: hung upside down by one ankle from a ceiling beam
 if(SH.length){box(17.4,.35,.45,M(0x2a2220,{metalness:.5,roughness:.4}),0,11.2,0);[-8.4,8.4].forEach(function(x){box(.3,11.2,.3,M(0x2a2220,{metalness:.5,roughness:.4}),x,5.6,0)})}
 var hung=[];
 SH.forEach(function(s,k){var b=bot(s,1000+k),hx=k===0?-3.6:3.6,piv=new T.Group();piv.position.set(hx,11.02,0);scene.add(piv);
  bots.pop();b.hung=k;scene.remove(b.g);b.g.position.set(.2,-1.5,0);b.g.rotation.set(0,0,Math.PI);piv.add(b.g);
  var rope=mesh(new T.CylinderGeometry(.035,.035,1.5,6),M(0xb08d57),0,-.75,0,piv);rope.castShadow=false;
  var sign=tex(256,160,function(g,w,h){g.fillStyle='#f7f2e6';g.fillRect(0,0,w,h);g.strokeStyle='#b03a28';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8);g.fillStyle='#b03a28';g.textAlign='center';g.font='600 64px '+DISP;g.fillText(record(s).toUpperCase(),w/2,78);g.font='600 26px '+BODY;g.fillStyle='#1b1f1c';g.fillText('I LOST US MONEY',w/2,124)});
  var sg=new T.Mesh(new T.PlaneGeometry(1.3,.8),new T.MeshStandardMaterial({map:sign,side:T.DoubleSide}));sg.position.set(0,1.05,.44);sg.rotation.z=Math.PI;b.torso.add(sg);b.g.scale.setScalar(1);
  b.el.className='o3tag shame';b.el.innerHTML='<b>'+staff(s)[0]+'</b><span>went '+record(s)+' · hanging in shame</span>';
  b.piv=piv;b.k=k;b.s=s;b.lines=jeers(s);hung.push(b)});
 function shameSync(){hung.forEach(function(h){var ok=shameOK(h.s)&&PARDON.indexOf(h.s.id)<0;h.piv.visible=ok;h.el.style.display=ok?'':'none'});if(!hung.some(function(h){return h.piv.visible}))bots.forEach(function(b){b.jeering=null;b.jeerK=null})}
 BOOKS.hooks.push(function(){try{shameSync()}catch(e){}});


 // ---- Marv (manager) and Farb (accountant)
 var marv=bot({title:'Manager',sport:'nfl',legs:[1],color:0x2b3a67,folder:0xf3ead6,id:'marv'},2000),farb=bot({title:'Accountant',sport:'nfl',legs:[1],color:0xd4af37,folder:0x2c3338,id:'farb'},2001);
 var hr=bot({title:'Human Resources',sport:'nfl',legs:[1],color:0x6b4fd8,folder:0xf3ead6,id:'hr',role:'hr'},2002);hr.role='hr';hr.speed=1.15;hr.zone=ZONE.mgmt;hr.g.position.set(HRD.x,0,HRD.z+.7);hr.target.copy(hr.g.position);
 marv.role='marv';farb.role='farb';marv.speed=1.6;marv.zone=ZONE.ring;farb.zone={x:FOFF.x,z:FOFF.z,w:2,d:1.4};
 marv.g.position.set(MOFF.x+.6,0,MOFF.z+.4);farb.g.position.set(FOFF.x,0,FOFF.z+.3);marv.target.copy(marv.g.position);farb.target.copy(farb.g.position);
 (function(){var navy=M(0x1b2a4a,{roughness:.6}),wht=M(0xf3f3f3,{roughness:.5}),steel=M(0xd9dde2,{metalness:1,roughness:.15});if(ENV)steel.envMap=ENV;
  function add(geo,mat,x,y,z,par){var m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.userData.bot=2000;par.add(m);clickables.push(m);return m}
  add(new T.CylinderGeometry(.34,.4,.18,20),navy,0,.68,0,marv.head);add(new T.BoxGeometry(.5,.03,.3),navy,0,.6,.36,marv.head);add(new T.TorusGeometry(.4,.02,6,24),wht,0,.6,0,marv.head).rotation.x=Math.PI/2;
  var cord=add(new T.TorusGeometry(.24,.012,6,24),wht,0,.86,.08,marv.torso);cord.rotation.x=1.15;
  var wh=new T.Group();wh.position.set(0,.66,.36);marv.torso.add(wh);add(new T.CylinderGeometry(.05,.05,.1,14),steel,0,0,0,wh).rotation.z=Math.PI/2;add(new T.BoxGeometry(.05,.03,.1),steel,.07,.02,0,wh);marv.whistle=wh;
  [marv.shL,marv.shR].forEach(function(sh,j){var sd=j?1:-1;add(new T.BoxGeometry(.02,.3,.05),wht,sd*.08,-.2,0,sh);add(new T.BoxGeometry(.02,.3,.05),wht,sd*.08,-.2,.04,sh)});
  marv.g.children.concat(marv.torso.children,marv.shR.children).forEach(function(m){if(m.geometry&&m.geometry.parameters&&m.geometry.parameters.width===.55&&m.geometry.parameters.height===.4)m.visible=false});
  var cb=add(new T.BoxGeometry(.42,.56,.03),M(0x8a5a2b),0,-.66,.22,marv.shR);cb.rotation.set(-.3,0,.12);marv.cb=cb;add(new T.BoxGeometry(.36,.44,.005),wht,0,-.03,.018,cb);add(new T.BoxGeometry(.16,.05,.03),steel,0,.26,.02,cb);
  marv.rings=[0,1,2].map(function(){var r=new T.Mesh(new T.TorusGeometry(.18,.015,6,24),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));scene.add(r);r.visible=false;r.life=0;return r})})();
 // ---- management are towering war machines: gunmetal armor, a horned helm, a red visor and a reactor in the chest (our own design)
 function sentinel(b,acc,id){var g=b.g,gun=M(0x23262c,{roughness:.32,metalness:.85}),plate=M(0x34383f,{roughness:.28,metalness:.9}),ac=M(acc,{roughness:.35,metalness:.6}),
   red=new T.MeshStandardMaterial({color:0xff2a1a,emissive:new T.Color(0xff1a0a),emissiveIntensity:2.2});[gun,plate,ac].forEach(function(m){if(ENV){m.envMap=ENV;m.envMapIntensity=1}});
  // darken the old robot shell and turn every glowing light red
  g.traverse(function(o){if(!o.isMesh||!o.userData.robo||!o.material||!o.material.color)return;var m=o.material;if(m.__sent)return;m.__sent=1;
   if(m.emissive&&m.emissive.getHex()!==0&&m.emissiveIntensity>.3){m.emissive.setHex(0xff1a0a);m.color.setHex(0xff3322)}else if(!m.transparent){m.color.lerp(new T.Color(0x1c1e23),.72);m.metalness=Math.max(m.metalness,.7);m.roughness=Math.min(m.roughness,.4)}});
  function add(geo,mat,x,y,z,par){var m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.userData.bot=id;par.add(m);clickables.push(m);return m}
  // helm: a faceted skull plate over the head, a jutting jaw, a red visor slit, swept-back horns and a crest fin
  var hd=b.head;add(rbox(.9,.62,.84,.08),gun,0,.33,-.01,hd);add(rbox(.66,.2,.36,.05),plate,0,.07,.3,hd).rotation.x=-.25;
  add(new T.BoxGeometry(.7,.07,.04),red,0,.4,.43,hd);[-.21,.21].forEach(function(x){var e=add(new T.BoxGeometry(.16,.1,.04),red,x,.4,.44,hd);e.rotation.z=x>0?-.25:.25});
  var vg=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xff2a14,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.75}));vg.position.set(0,.4,.5);vg.scale.set(1.2,.45,1);hd.add(vg);b.sentEye=vg;
  add(new T.BoxGeometry(.06,.36,.7),ac,0,.78,-.08,hd);
  [-1,1].forEach(function(sd){var h=add(new T.ConeGeometry(.07,.62,6),plate,sd*.42,.62,-.12,hd);h.rotation.set(-.9,0,-sd*.55);add(new T.BoxGeometry(.06,.22,.3),ac,sd*.46,.3,0,hd)});
  // shoulders: big angled pauldrons with three spikes each
  [b.shL,b.shR].forEach(function(sh,j){var sd=j?1:-1,p=add(rbox(.62,.3,.68,.07),gun,sd*.08,.12,0,sh);p.rotation.z=sd*-.32;add(rbox(.5,.08,.56,.03),ac,sd*.1,.29,0,sh).rotation.z=sd*-.32;
   for(var q=0;q<3;q++){var c=add(new T.ConeGeometry(.055,.34,5),plate,sd*(.06+q*.09),.42-q*.03,-.18+q*.18,sh);c.rotation.z=sd*-.5}
   add(rbox(.24,.34,.26,.04),gun,0,-.58,.02,sh);add(new T.BoxGeometry(.2,.04,.04),red,0,-.5,.16,sh)});
  // chest reactor, armored waist and two exhaust stacks on the back
  var t=b.torso;add(new T.TorusGeometry(.15,.04,10,24),plate,0,.72,.36,t);add(new T.CircleGeometry(.12,20),red,0,.72,.37,t);
  var rg=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xff2a14,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.6}));rg.position.set(0,.72,.42);rg.scale.set(.8,.8,1);t.add(rg);b.sentCore=rg;
  add(rbox(.86,.16,.56,.05),gun,0,.24,0,t);
  [-.22,.22].forEach(function(x){add(new T.CylinderGeometry(.09,.11,.62,12),plate,x,.88,-.4,t);var ex=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xff5a20,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.45}));ex.position.set(x,1.24,-.4);ex.scale.set(.35,.55,1);t.add(ex)});
  // shin guards with knee spikes
  [b.hipL,b.hipR].forEach(function(h){add(rbox(.24,.42,.26,.04),gun,0,-.52,.03,h);var k=add(new T.ConeGeometry(.05,.2,5),plate,0,-.34,.16,h);k.rotation.x=1.3});
  g.scale.multiplyScalar(1.7);b.sentinel=true}
 // ---- management are three men in suits, built blocky to match the players
 function suitMan(o){var P={},B=function(w,h,d,c,x,y,z,par){var m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c,{roughness:.72}));m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
  ['LeftLeg','RightLeg','Torso','Head','LeftArm','RightArm'].forEach(function(n){P[n]=new T.Group()});
  [P.LeftLeg,P.RightLeg].forEach(function(L){B(.98,1.72,.98,o.pants||o.suit,0,-.88,0,L);B(1.02,.3,1.2,0x141414,0,-1.86,.08,L);B(1.0,.06,1.0,0x0e0e0e,0,-1.71,0,L)});
  var t=P.Torso;B(2,2,1,o.suit,0,1,0,t);B(.62,1.05,.02,0xf4f4f4,0,1.47,.51,t);B(.24,.86,.03,o.tie,0,1.28,.53,t);B(.34,.2,.04,o.tie,0,1.86,.54,t);
  [-1,1].forEach(function(sd){var l=B(.3,1.2,.03,o.lapel||o.suit,sd*.38,1.38,.52,t);l.rotation.z=sd*.28;B(.26,.18,.04,0xf4f4f4,sd*.2,1.93,.52,t).rotation.z=sd*.5});
  B(.1,.1,.03,0x0e0e0e,0,.72,.52,t);B(.1,.1,.03,0x0e0e0e,0,.42,.52,t);B(.3,.12,.03,o.square||0xf4f4f4,.62,1.52,.52,t);B(2.02,.08,1.02,o.lapel||o.suit,0,.06,0,t);
  [P.LeftArm,P.RightArm].forEach(function(A){B(.96,1.72,.96,o.suit,0,-.66,0,A);B(.98,.14,.98,0xf4f4f4,0,-1.56,0,A);B(.82,.36,.82,o.skin,0,-1.8,0,A)});
  var h=P.Head;B(.5,.2,.5,o.skin,0,.06,0,h);B(1.16,1.12,1.1,o.skin,0,.68,0,h);
  B(1.22,o.bald?.12:.3,1.16,o.hair,0,o.bald?1.28:1.3,-.02,h);B(1.22,.62,.26,o.hair,0,.98,-.47,h);[-1,1].forEach(function(sd){B(.08,.4,.5,o.hair,sd*.6,.92,-.25,h)});
  [-1,1].forEach(function(sd){B(.24,.16,.03,0xffffff,sd*.25,.76,.56,h);B(.12,.14,.03,0x1a1a1a,sd*.25,.75,.575,h);B(.3,.07,.03,o.brow||o.hair,sd*.25,.92,.565,h).rotation.z=sd*(o.mean?.22:-.08)});
  B(.36,.07,.03,0x6a2a2a,0,.38,.565,h);B(.14,.18,.08,o.skin,0,.56,.58,h);
  if(o.stache)B(.46,.1,.05,o.hair,0,.47,.575,h);
  if(o.glasses){[-1,1].forEach(function(sd){var f=new T.Mesh(new T.TorusGeometry(.15,.025,6,16),M(0x1a1a1a,{metalness:.6,roughness:.3}));f.position.set(sd*.25,.76,.6);h.add(f)});B(.2,.03,.03,0x1a1a1a,0,.78,.6,h)}
  return {h:5.32,min:0,wp:{LeftLeg:new T.Vector3(-.5,2,0),RightLeg:new T.Vector3(.5,2,0),Torso:new T.Vector3(0,2,0),Head:new T.Vector3(0,4,0),LeftArm:new T.Vector3(-1.48,3.8,0),RightArm:new T.Vector3(1.48,3.8,0)},parts:P}}
 // Marv: navy suit, red tie, gray hair and mustache, the coach's whistle. Farb: charcoal suit, gold tie, glasses. HR: gray suit, purple tie.
 marv.g.traverse(function(o){if(o.isMesh&&!o.userData.robo){var keep=false,q=o;while(q){if(q===marv.whistle||q===marv.cb)keep=true;q=q.parent}if(!keep)o.visible=false}});
 wearModel(marv,suitMan({suit:0x1b2a4a,lapel:0x15213b,tie:0xb3121b,skin:0xd99a72,hair:0x8e8e8e,stache:1,mean:1}));
 wearModel(farb,suitMan({suit:0x34373d,lapel:0x2a2c31,tie:0xd4af37,square:0xd4af37,skin:0xc98d68,hair:0x2b1d14,bald:1,glasses:1}));
 wearModel(hr,suitMan({suit:0x6b6f78,lapel:0x5a5e66,tie:0x7a4fd8,square:0x7a4fd8,skin:0x8d5a3b,hair:0x1a120c}));
 [marv,farb,hr].forEach(function(b){b.g.scale.multiplyScalar(1.12)});

 var vis=new T.Mesh(new T.BoxGeometry(.86,.08,.5),new T.MeshStandardMaterial({color:0x2f7a4d,transparent:true,opacity:.85}));vis.position.set(0,.58,.2);vis.rotation.x=.25;vis.userData.bot=2001;farb.head.add(vis);clickables.push(vis);
 function marvSays(v){if(v.hungK!=null){var hs=SH[v.hungK];return 'You went '+record(hs)+', '+fname(staff(hs)[0])+'. Hang there and think about it.'}
  var n=keyOf(v.x),s=(typeof STAFF!=='undefined'&&STAFF[n])||null,nm=fname(shown(n)),pick=function(a){return a[Math.floor(Math.random()*a.length)]};
  if(!s||!s.n)return pick([nm+', I need tape on you. Show me something this week.','Where are the results, '+nm+'? Nobody makes the team on potential.']);
  if(s.td)return s.hit<s.exp?pick(['Fewer touchdowns than you promised, '+nm+'. Back to the film room.']):pick(['Good eye, '+nm+'. Do it again.']);
  if(s.flat>0&&s.hit>=s.exp)return pick(['Good hustle, '+nm+'. Don\u2019t get comfortable.','That\u2019s how we practice, '+nm+'. Again.']);
  return pick([s.hit+' of '+s.legs+' legs, '+nm+'? The numbers said '+s.exp.toFixed(1)+'. Run it back.',nm+', you went '+s.won+'-'+s.lost+'. That\u2019s not a winning program.','Laps, '+nm+'! '+s.hit+' of '+s.legs+' is not good enough.'])}
 function badness(v){var s=(typeof STAFF!=='undefined'&&STAFF[keyOf(v.x)])||null;if(!s||!s.n)return 1;return 1+Math.max(0,(s.exp-s.hit))+(s.flat<0?2:0)}
 function roleTarget(b){if(b.role==='hr'){var inD=bots.filter(function(o){return o.dung!=null});if(inD.length&&Math.random()<.55){var w=rp('nba',(Math.random()-.5)*2,-1.6);b.target.set(w.x,0,w.z);return}var dueB=bots.filter(function(o){return o.x&&!o.role&&o.hung==null&&HRS[keyOf(o.x)]&&o.hrMode!=='airlock'&&o.i!==selected});if(dueB.length&&Math.random()<.5){var v2=dueB[Math.floor(Math.random()*dueB.length)],vp2=v2.g.position;b.target.set(vp2.x+.9,0,vp2.z-.9);return}var hv2=hung.filter(function(h){return h.piv.visible});if(hv2.length&&Math.random()<.3){var h3=hv2[Math.floor(Math.random()*hv2.length)],hp3=h3.piv.position;b.target.set(Math.sign(hp3.x||1)*(7.2+Math.random()*1.4),0,hp3.z+(Math.random()-.5)*2);return}b.target.set(HRD.x+(Math.random()-.5)*2,0,HRD.z+.6+Math.random()*.5);return}
  if(b.role==='farb'){if(b.asking)b.target.set(1.5,0,16.4);else b.target.set(FOFF.x+(Math.random()-.5)*1.4,0,FOFF.z+.2+Math.random()*.6);return}
  var hv=hung.filter(function(h){return h.piv.visible});if(hv.length&&Math.random()<.25){var hh=hv[Math.floor(Math.random()*hv.length)];b.visit={g:hh.piv,hungK:hh.k,x:hh.s};b.target.set(Math.sign(hh.piv.position.x||1)*7.6,0,hh.piv.position.z+1.2);return}
  var pool=bots.filter(function(o){return !o.role&&!o.lv&&!o.inPlay&&o.i!==selected});if(pool.length&&Math.random()<.85){var tot=0;pool.forEach(function(o){o._w=badness(o);tot+=o._w});var r=Math.random()*tot,v=pool[0];for(var q=0;q<pool.length;q++){r-=pool[q]._w;if(r<=0){v=pool[q];break}}
   b.visit=v;var vp=v.g.position,a=Math.atan2(PITCH.x-vp.x,PITCH.z-vp.z)+(Math.random()-.5)*1.2;b.target.set(vp.x+Math.sin(a)*1.15,0,vp.z+Math.cos(a)*1.15)}
  else{b.visit=null;b.target.set(MOFF.x+(Math.random()-.5)*1.6,0,MOFF.z+.2+Math.random()*.8)}}
 function roleTag(b){if(b.role==='hr')return '<b>HR</b><span>Human Resources · appraisals and discipline</span>';if(b.role==='marv')return '<b>MARV</b><span>Manager · tracking the staff</span>';var s=bookStats();return '<b>FARB</b><span>Accountant · '+money(s.bal)+(s.open.length?' · '+s.open.length+' open':'')+'</span>'}
 marv.el.innerHTML=roleTag(marv);farb.el.innerHTML=roleTag(farb);hr.el.innerHTML=roleTag(hr);hr.el.classList.add('mgr');marv.el.classList.add('mgr');farb.el.classList.add('acct');
 // ---- the core: a blue holographic matrix floating over the opening, built from rings, a wire globe, data rain and readouts

 // ---- TV studio set: light grids over every room, a video wall in each department, the big curved wall in management
 var STUDIO={walls:[]};
 (function(){var truss=M(0x1b1e26,{roughness:.4,metalness:.8});if(ENV)truss.envMap=ENV;var can=M(0x0c0d10,{roughness:.5,metalness:.6}),lens=new T.MeshBasicMaterial({color:0xfff4e6}),red=new T.MeshBasicMaterial({color:new T.Color(0xff2a2a).multiplyScalar(1.3)});
  function deptStats(k){var w=0,l=0,lh=0,ln=0;try{Object.keys(BOTHIST).forEach(function(b){BOTHIST[b].forEach(function(t){if((t.s==='college'?'cfb':t.s)!==k)return;if(t.r==='won')w++;else if(t.r==='lost')l++;(t.legs||[]).forEach(function(g){if(g.r==='won'||g.r==='hit'){lh++;ln++}else if(g.r==='lost'||g.r==='miss')ln++})})})}catch(e){}return {w:w,l:l,lh:lh,ln:ln}}
  Object.keys(ROOMS).forEach(function(k){var r=ROOMS[k],G=new T.Group(),c0=rp(k,0,0);G.position.set(c0.x,0,c0.z);G.rotation.y=r.a;scene.add(G);
   // overhead lighting grid
   var y=5.1,hw=r.W/2-.4,hd=r.D/2-.5;[[-hd],[hd]].forEach(function(z){box(r.W-.8,.08,.08,truss,0,y,z[0],G).castShadow=false});
   [[-hw*.55,-hd],[hw*.55,-hd],[-hw*.55,hd],[hw*.55,hd]].forEach(function(p,i){var cg=new T.Mesh(new T.CylinderGeometry(.16,.22,.42,10),can);cg.position.set(p[0],y-.3,p[1]);cg.rotation.x=(p[1]>0?-1:1)*.5;G.add(cg);var ln=new T.Mesh(new T.CircleGeometry(.15,10),i%2&&k!=='mgmt'?red:lens);ln.position.set(0,-.215,0);ln.rotation.x=Math.PI/2;cg.add(ln)});
   [-r.W/2+.4,r.W/2-.4].forEach(function(x){box(.07,y,.07,truss,x,y/2,-hd,G).castShadow=false;box(.07,y,.07,truss,x,y/2,hd,G).castShadow=false});
   if(k==='mgmt'||k==='nba')return;
   // department video wall on the left side wall
   var st=deptStats(k),L=r.D*.66,cv2=tex(1024,560,function(g,w,h){var gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#0a0f1c');gr.addColorStop(1,'#141a2b');g.fillStyle=gr;g.fillRect(0,0,w,h);
     g.fillStyle=r.c;g.fillRect(0,0,w,70);g.fillStyle='#0a0d14';g.font='600 58px '+DISP;g.textBaseline='middle';g.fillText(r.name,28,38);g.fillStyle='#ff2a2a';g.beginPath();g.arc(w-150,36,12,0,7);g.fill();g.fillStyle='#0a0d14';g.font='600 40px '+DISP;g.fillText('LIVE',w-128,38);
     g.fillStyle='#e8eefc';g.font='600 46px '+DISP;g.fillText('SINCE DEC 22',28,130);
     g.font='700 150px '+DISP;g.fillStyle='#ffffff';g.fillText(st.w+'-'+st.l,28,250);g.font='500 40px '+BODY;g.fillStyle='#b9c4dc';g.fillText('parlays won-lost',30,350);
     g.font='700 110px '+DISP;g.fillStyle=r.c;g.fillText(st.ln?Math.round(st.lh/st.ln*100)+'%':'—',w/2+40,245);g.font='500 40px '+BODY;g.fillStyle='#b9c4dc';g.fillText(st.ln?'of '+st.ln+' legs hit':'no legs graded yet',w/2+44,350);
     var mine=P.filter(function(x){return (x.sport==='college'?'cfb':x.sport)===k}).slice(0,2);g.fillStyle='rgba(255,255,255,.08)';g.fillRect(0,410,w,150);g.fillStyle='#e8eefc';g.font='500 36px '+BODY;
     mine.forEach(function(x,i){g.fillText((x.title||'').slice(0,40)+(x.book_am!=null?'   '+(x.book_am>0?'+':'')+x.book_am:''),28,455+i*60)});if(!mine.length)g.fillText('No tickets on the board',28,470)});
   var scr=new T.Mesh(new T.PlaneGeometry(L,L*560/1024),new T.MeshBasicMaterial({map:cv2,color:0xd8d8d8,toneMapped:false}));scr.position.set(-r.W/2+.3,1.55,0);scr.rotation.y=Math.PI/2;G.add(scr);
   var bez=box(.1,L*560/1024+.14,L+.14,M(0x07080b,{roughness:.3,metalness:.6}),-r.W/2+.24,1.55,0,G);bez.castShadow=false;box(.08,.95,.08,truss,-r.W/2+.24,.47,-L*.3,G);box(.08,.95,.08,truss,-r.W/2+.24,.47,L*.3,G);
   STUDIO.walls.push(scr)});
  // management: the big curved wall hanging over the door from the hub, like a studio's main set
  var r=ROOMS.mgmt,G=new T.Group(),c0=rp('mgmt',0,0);G.position.set(c0.x,0,c0.z);G.rotation.y=r.a;scene.add(G);
  var top=P.slice().sort(function(a,b){return (b.ev||0)-(a.ev||0)}).slice(0,4);
  var wt=tex(2048,512,function(g,w,h){g.fillStyle='#07090f';g.fillRect(0,0,w,h);var gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#b3121b');gr.addColorStop(.5,'#ff3b30');gr.addColorStop(1,'#b3121b');g.fillStyle=gr;g.fillRect(0,0,w,96);
    g.fillStyle='#ffffff';g.font='700 78px '+DISP;g.textBaseline='middle';g.textAlign='center';g.fillText('PARLAY PAL TONIGHT',w/2,52);g.textAlign='left';
    g.font='600 44px '+DISP;g.fillStyle='#9fb3d9';g.fillText('BEST VALUE ON THE BOARD',60,150);
    top.forEach(function(x,i){var yy=215+i*66;g.fillStyle=i%2?'rgba(255,255,255,.04)':'rgba(255,255,255,.09)';g.fillRect(40,yy-30,w-80,60);g.fillStyle='#ffffff';g.font='500 40px '+BODY;g.fillText((staff(x)[0]||'')+'  ·  '+(x.title||'').slice(0,46),60,yy);
     g.textAlign='right';g.fillStyle='#ffd36a';g.font='600 46px '+DISP;g.fillText((x.book_am!=null?(x.book_am>0?'+':'')+x.book_am:'')+(x.hit!=null?'   '+Math.round(x.hit*100)+'%':''),w-60,yy);g.textAlign='left'});
    g.fillStyle='#ff3b30';g.fillRect(0,h-30,w,30)});
  wt.wrapS=T.RepeatWrapping;wt.repeat.x=-1;
  var R0=9,arc=1.05,cw=new T.Mesh(new T.CylinderGeometry(R0,R0,2.1,48,1,true,Math.PI-arc/2,arc),new T.MeshBasicMaterial({map:wt,side:T.BackSide,color:0xdedede,toneMapped:false}));
  cw.position.set(0,3.55,-r.D/2+.35+R0);G.add(cw);STUDIO.main=cw;
  var rim2=new T.Mesh(new T.TorusGeometry(R0,.05,6,48,arc),red);rim2.rotation.x=Math.PI/2;rim2.rotation.z=Math.PI/2+Math.PI-arc/2+Math.PI;rim2.position.copy(cw.position);rim2.position.y=2.46;G.add(rim2);
  [-1,1].forEach(function(sd){var px=Math.sin(Math.PI+sd*arc/2)*R0,pz=cw.position.z+Math.cos(Math.PI+sd*arc/2)*R0;box(.12,4.7,.12,truss,px,2.35,pz,G).castShadow=false});
 })();
 var CORE=new T.Group();CORE.position.set(0,3.4,0);scene.add(CORE);
 {var cpick=new T.Mesh(new T.SphereGeometry(2.3,12,8),new T.MeshBasicMaterial({visible:false}));cpick.userData.bot=2003;CORE.add(cpick);clickables.push(cpick)}
 function hm(c,o){return new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(1.1),transparent:true,opacity:o==null?.85:o,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})}
 // dial textures: ticks, arcs and segments, drawn once
 function dial(seed,segs){return tex(1024,1024,function(g,w,h){var cx=w/2,cy=h/2;g.clearRect(0,0,w,h);g.strokeStyle='#9fe4ff';g.lineCap='butt';var rnd=function(){seed=(seed*9301+49297)%233280;return seed/233280};
  g.lineWidth=3;for(var k=0;k<180;k++){var a=k/180*Math.PI*2,l=k%10===0?34:k%5===0?22:12;g.globalAlpha=.85;g.beginPath();g.moveTo(cx+Math.cos(a)*(480-l),cy+Math.sin(a)*(480-l));g.lineTo(cx+Math.cos(a)*480,cy+Math.sin(a)*480);g.stroke()}
  for(var s=0;s<segs;s++){var r=300+rnd()*150,a0=rnd()*Math.PI*2,len=.3+rnd()*1.4;g.globalAlpha=.35+rnd()*.5;g.lineWidth=4+rnd()*16;g.beginPath();g.arc(cx,cy,r,a0,a0+len);g.stroke()}
  g.globalAlpha=.9;g.lineWidth=2;[440,400,260].forEach(function(r){g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.stroke()});
  g.font='600 26px '+DISP;g.fillStyle='#bfefff';for(var q=0;q<12;q++){var a2=q/12*Math.PI*2;g.save();g.translate(cx+Math.cos(a2)*360,cy+Math.sin(a2)*360);g.rotate(a2+Math.PI/2);g.fillText(String(Math.floor(rnd()*900+100)),-20,0);g.restore()}})}
 var D1=dial(7,26),D2=dial(31,18),D3=dial(83,12);
 function disc(t,r,y,rx){var m=new T.Mesh(new T.PlaneGeometry(r*2,r*2),new T.MeshBasicMaterial({map:t,color:new T.Color(0x4fb8ff).multiplyScalar(1.05),transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));m.rotation.x=rx;m.position.y=y;CORE.add(m);return m}
 var dA=disc(D1,4.6,-1.4,-Math.PI/2),dB=disc(D2,3.4,1.6,-Math.PI/2),dC=disc(D3,5.4,-3.2,-Math.PI/2);
 // gyroscope rings around the globe
 var GY=[[3.1,.035,.3,0],[3.5,.025,1.1,.7],[3.9,.02,-.6,1.9],[2.7,.03,1.57,.2]].map(function(p,k){var m=new T.Mesh(new T.TorusGeometry(p[0],p[1],6,160),hm(k%2?0x7fe0ff:0x3aa8ff,.9));m.rotation.set(p[2],p[3],0);CORE.add(m);return m});
 var arcs=[];for(var k=0;k<6;k++){var m=new T.Mesh(new T.TorusGeometry(4.3+k*.12,.06,4,60,.6+Math.random()*1.2),hm(0x9fe4ff,.7));m.rotation.set(Math.PI/2,0,Math.random()*6);m.position.y=-.6+k*.25;CORE.add(m);arcs.push(m)}
 // the wire globe and its glow
 var globe=new T.Mesh(new T.IcosahedronGeometry(2.1,3),new T.MeshBasicMaterial({color:new T.Color(0x4fc0ff),wireframe:true,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false}));CORE.add(globe);
 var globe2=new T.Mesh(new T.SphereGeometry(1.7,24,16),new T.MeshBasicMaterial({color:new T.Color(0x3aa8ff).multiplyScalar(1.2),wireframe:true,transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}));CORE.add(globe2);
 var coreGlow=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0x1f6fd0,transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}));coreGlow.scale.set(5.5,5.5,1);CORE.add(coreGlow);
 var heart=new T.Mesh(new T.IcosahedronGeometry(.5,1),new T.MeshBasicMaterial({color:new T.Color(0x6fd0ff),wireframe:true}));CORE.add(heart);
 // a beam rising from space through the core
 var beamT=tex(64,256,function(g,w,h){var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(120,210,255,0)');gr.addColorStop(.5,'rgba(120,210,255,.5)');gr.addColorStop(1,'rgba(120,210,255,.05)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
 var beam=new T.Mesh(new T.CylinderGeometry(1.1,2.2,14,32,1,true),new T.MeshBasicMaterial({map:beamT,color:0x3a90e0,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));beam.position.y=-1.2;CORE.add(beam);
 // matrix rain on a cylinder around the opening
 var rainT=tex(1024,1024,function(g,w,h){g.clearRect(0,0,w,h);g.font='600 26px monospace';var ch='0123456789ABCDEF+-$%';for(var c=0;c<64;c++){var x=c*16,len=8+Math.floor(Math.random()*26),y0=Math.random()*h;for(var r=0;r<len;r++){var y=(y0+r*28)%h,a=r===len-1?1:r/len*.8;g.fillStyle=r===len-1?'rgba(220,250,255,'+a+')':'rgba(70,190,255,'+a+')';g.fillText(ch[Math.floor(Math.random()*ch.length)],x,y)}}});
 rainT.wrapS=rainT.wrapT=T.RepeatWrapping;rainT.repeat.set(3,1);
 var rain=new T.Mesh(new T.CylinderGeometry(HUB-.4,HUB-.4,9,64,1,true),new T.MeshBasicMaterial({map:rainT,color:new T.Color(0x9fe4ff).multiplyScalar(1.3),transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));rain.position.y=1.6;scene.add(rain);
 // orbiting data motes
 var NM=(root.clientWidth||900)<700?160:320,mp=new Float32Array(NM*3),mv=[];for(var k2=0;k2<NM;k2++)mv.push([2.4+Math.random()*3.2,Math.random()*6.3,(Math.random()-.5)*6,.15+Math.random()*.5,(Math.random()-.5)*.6]);
 var mg2=new T.BufferGeometry();mg2.setAttribute('position',new T.BufferAttribute(mp,3));var motes=new T.Points(mg2,new T.PointsMaterial({map:glowT,color:0x8fe0ff,size:.22,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));CORE.add(motes);
 // floating readouts with the day's numbers
 function readout(title,lines,col){return tex(512,300,function(g,w,h){g.clearRect(0,0,w,h);g.fillStyle='rgba(10,40,70,.35)';g.fillRect(0,0,w,h);g.strokeStyle=col;g.lineWidth=4;g.strokeRect(2,2,w-4,h-4);g.beginPath();g.moveTo(0,64);g.lineTo(w,64);g.stroke();
  g.fillStyle=col;g.font='600 44px '+DISP;g.fillText(title,18,48);g.font='500 34px '+BODY;g.fillStyle='#dff6ff';lines.forEach(function(l,k){g.fillText(l,18,118+k*52)});
  g.strokeStyle='rgba(159,228,255,.6)';g.lineWidth=3;g.beginPath();for(var x=0;x<=10;x++){var y=h-30-Math.random()*50;x?g.lineTo(x*(w/10),y):g.moveTo(0,y)}g.stroke()})}
 var bs0=bookStats(),live0=P.filter(function(x){return x.legs&&x.legs.length&&x.kick&&Date.parse(x.kick)>Date.now()}).length;
 var RO=[readout('PITCHES',[P.filter(function(x){return x.legs&&x.legs.length}).length+' on the board',live0+' still to play'],'#7fe0ff'),readout('BANKROLL',[money(bs0.bal),bs0.won+'-'+bs0.lost+' settled'],'#9fffcf'),readout('OPEN BETS',[bs0.open.length+' riding',money(bs0.exposure)+' at stake'],'#ffd27f'),readout('STAFF',[bots.length+' analysts',hung.length+' on the hook'],'#c9b3ff')]
  .map(function(t,k){var s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}));s.scale.set(2.6,1.52,1);s.userData.a=k/4*Math.PI*2;CORE.add(s);return s});
 var coreLight=new T.PointLight(0x3aa8ff,2.2,26,1.6);coreLight.position.set(0,3.4,0);scene.add(coreLight);
 function holoTick(t,dt){dA.rotation.z+=dt*.18;dB.rotation.z-=dt*.32;dC.rotation.z+=dt*.08;
  GY.forEach(function(m,k){m.rotation.x+=dt*(.25+k*.07)*(k%2?1:-1);m.rotation.y+=dt*(.18+k*.05)});arcs.forEach(function(m,k){m.rotation.z+=dt*(.4+k*.15)*(k%2?1:-1)});
  globe.rotation.y+=dt*.22;globe.rotation.x=Math.sin(t*.3)*.2;globe2.rotation.y-=dt*.35;heart.rotation.y+=dt*1.2;heart.rotation.x+=dt*.7;var p=.85+Math.sin(t*2.4)*.15;heart.scale.setScalar(p);coreGlow.material.opacity=.3+Math.sin(t*2.4)*.08;
  rainT.offset.y=(rainT.offset.y-dt*.06)%1;beam.material.opacity=.45+Math.sin(t*3)*.08;coreLight.intensity=2+Math.sin(t*2.4)*.4;
  var q=motes.geometry.attributes.position;mv.forEach(function(m,k){m[1]+=dt*m[3];m[2]+=dt*m[4]*.3;if(m[2]>3)m[2]=-3;if(m[2]<-3)m[2]=3;q.setXYZ(k,Math.cos(m[1])*m[0],m[2],Math.sin(m[1])*m[0])});q.needsUpdate=true;
  RO.forEach(function(s,k){var a=s.userData.a+t*.12;s.position.set(Math.cos(a)*5.2,1.2+Math.sin(t*.8+k)*.25,Math.sin(a)*5.2)})}

 // ---- Human Resources: every analyst is appraised from their record since Dec 22 and from your money on them, and it shows
 var HRS={},HRSINCE='2026-12-22';
 function hrIcon(kind){return tex(128,128,function(g,w,h){g.clearRect(0,0,w,h);g.translate(64,64);g.shadowBlur=14;
  if(kind==='eotw'){g.shadowColor='#ffd36a';g.fillStyle='#ffd36a';g.beginPath();g.moveTo(-30,-40);g.lineTo(30,-40);g.quadraticCurveTo(30,10,0,14);g.quadraticCurveTo(-30,10,-30,-40);g.fill();g.fillRect(-6,12,12,18);g.fillRect(-22,30,44,10);g.lineWidth=6;g.strokeStyle='#ffd36a';g.beginPath();g.arc(-32,-22,12,1.6,4.7);g.stroke();g.beginPath();g.arc(32,-22,12,-1.6,1.6);g.stroke()}
  if(kind==='raise'){g.shadowColor='#7dff9a';g.fillStyle='#1f8f4a';g.beginPath();g.arc(0,0,44,0,7);g.fill();g.strokeStyle='#ffd36a';g.lineWidth=6;g.stroke();g.fillStyle='#ffffff';g.font='700 70px '+DISP;g.textAlign='center';g.textBaseline='middle';g.fillText('$',0,6)}
  if(kind==='streak'){g.shadowColor='#ff8a2a';g.fillStyle='#ff6a1a';g.beginPath();g.moveTo(0,-50);g.bezierCurveTo(34,-10,40,30,0,48);g.bezierCurveTo(-40,30,-30,-6,0,-50);g.fill();g.fillStyle='#ffd36a';g.beginPath();g.moveTo(2,-12);g.bezierCurveTo(20,10,20,32,0,40);g.bezierCurveTo(-20,32,-12,8,2,-12);g.fill()}
  if(kind==='star'){g.shadowColor='#ffd36a';g.fillStyle='#ffd36a';g.beginPath();for(var k=0;k<10;k++){var r=k%2?20:46,a=-Math.PI/2+k*Math.PI/5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill()}})}
 var ICET=(function(){var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d');g.fillStyle='#d9f3ff';g.fillRect(0,0,256,256);
  for(var q=0;q<900;q++){g.fillStyle='rgba(255,255,255,'+(Math.random()*.35)+')';var x=Math.random()*256,y=Math.random()*256,w=2+Math.random()*26;g.save();g.translate(x,y);g.rotate(Math.random()*3.14);g.fillRect(-w/2,-.7,w,1.4);g.restore()}
  g.strokeStyle='rgba(150,205,235,.55)';g.lineWidth=1;for(var q2=0;q2<26;q2++){g.beginPath();var x0=Math.random()*256,y0=Math.random()*256;g.moveTo(x0,y0);for(var s2=0;s2<5;s2++){x0+=(Math.random()-.5)*60;y0+=(Math.random()-.5)*60;g.lineTo(x0,y0)}g.stroke()}
  var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t})();
 var HRICON={eotw:hrIcon('eotw'),raise:hrIcon('raise'),streak:hrIcon('streak'),star:hrIcon('star')};
 var slipT=tex(128,96,function(g,w,h){g.fillStyle='#ff9fc3';g.fillRect(0,0,w,h);g.fillStyle='#7a1f3d';g.font='700 26px '+DISP;g.fillText('WRITE-UP',10,28);g.fillStyle='rgba(122,31,61,.6)';for(var k=0;k<4;k++)g.fillRect(10,42+k*12,w-20-(k%2)*30,4)});
 var duncT=tex(128,128,function(g,w,h){g.fillStyle='#f3f0e6';g.fillRect(0,0,w,h);g.fillStyle='#c0392b';g.fillRect(0,96,w,18);g.fillStyle='#1b1f1c';g.font='700 64px '+DISP;g.textAlign='center';g.fillText('D',w/2,80)});
 // the coffee machine in management, for whoever is on coffee duty
 var CM=rp('mgmt',9.4,-3.6);(function(){var mm=M(0x2b2f36,{metalness:.7,roughness:.35});box(1,1.6,.8,mm,CM.x,.8,CM.z+.2);box(.9,.06,.6,M(0x111316),CM.x,1.65,CM.z+.2);mesh(new T.CylinderGeometry(.12,.1,.2,12),M(0xf3ead6),CM.x,.95,CM.z-.25);
  var ct=tex(256,64,function(g,w,h){g.fillStyle='#0b0d12';g.fillRect(0,0,w,h);g.fillStyle='#ffb547';g.font='600 40px '+DISP;g.fillText('COFFEE',60,46)});var cp=new T.Mesh(new T.PlaneGeometry(.8,.2),new T.MeshBasicMaterial({map:ct}));cp.position.set(CM.x,1.35,CM.z-.21);cp.rotation.y=Math.PI;scene.add(cp)})();
 function hrCompute(){HRS={};var lead=(leaders()||[]).filter(function(r){return r.n||r.legs})[0];
  bots.forEach(function(b){if(b.role||b.hung!=null||!b.x)return;var n=keyOf(b.x);if(HRS[n]||/^TEMP/.test(n))return;
   var H=(typeof BOTHIST!=='undefined'&&BOTHIST[n])||[],g=H.filter(function(x){return (x.d||'')>=HRSINCE&&(x.r==='won'||x.r==='lost')}).sort(function(a,c){return a.d<c.d?1:-1});
   var par=g.filter(function(x){return x.k!=='value'}),lh=0,le=0,ln=0;g.forEach(function(x){x.legs.forEach(function(l){if(l.r===0||l.r===1){ln++;lh+=l.r;le+=l.pr||0}})});
   var st=0,sk=null;for(var q=0;q<par.length;q++){if(sk==null)sk=par[q].r;if(par[q].r===sk)st++;else break}
   var you=0,yb=0;Object.keys(BOOKS.w).forEach(function(k){var w=BOOKS.w[k];if(w.analyst!==n||w.shadow)return;var s=wStatus(w);if(s==='won'||s==='lost'){you+=wPL(w);yb++}});
   var R=null,X=null,last=par[0];
   if(lead&&lead.name===n&&(lead.won||lead.hit))R={id:'eotw',label:'Employee of the Week',why:'Top of the leaderboard since Dec 22.'};
   else if(you>0)R={id:'raise',label:'Got a raise',why:'Made you '+m0(you)+' on '+yb+' bet'+(yb>1?'s':'')+' you placed.'};
   else if(sk==='won'&&st>=2)R={id:'streak',label:'Hot streak',why:'Hit '+st+' parlays in a row.'};
   else if(ln>=4&&lh-le>=1)R={id:'star',label:'Gold star',why:'Hit '+lh+' of '+ln+' legs, '+(lh-le).toFixed(1)+' more than the numbers expected.'};
   if(sk==='lost'&&st>=4)X={id:'space',label:'Frozen in space',why:'Lost '+st+' parlays in a row. HR threw him out the airlock with no suit. He is frozen solid in a block of ice, orbiting the station until a parlay hits.'};
   else if(ln>=8&&le-lh>=2.5)X={id:'space',label:'Frozen in space',why:'Hit '+lh+' of '+ln+' legs, '+(le-lh).toFixed(1)+' fewer than the numbers said. HR threw him out the airlock with no suit. Frozen solid in orbit until he earns his way back.'};
   else if(sk==='lost'&&st>=3)X={id:'airlock',label:'Airlock timeout',why:'Lost '+st+' parlays in a row. Floating outside until one hits.'};
   else if(you<0)X={id:'coffee',label:'Coffee duty',why:'Lost you '+m0(-you)+' on bets you placed. Fetching coffee for management until that\u2019s paid back.'};
   else if(ln>=4&&le-lh>=1.5)X={id:'dunce',label:'Dunce corner',why:'Hit '+lh+' of '+ln+' legs, '+(le-lh).toFixed(1)+' fewer than the numbers said. Standing in the corner.'};
   else if(last&&last.r==='lost'&&last.legs.filter(function(l){return l.r===1}).length<=Math.max(0,last.legs.length-2))X={id:'writeup',label:'Written up',why:'Last parlay went '+last.legs.filter(function(l){return l.r===1}).length+' for '+last.legs.length+'.'};
   if(R||X)HRS[n]={reward:R,punish:X}})}
 function hrApply(){bots.forEach(function(b){if(b.role||b.hung!=null||!b.x)return;if(b.hrG){b.hrG.forEach(function(o){if(o.parent)o.parent.remove(o)})}b.hrG=[];b.hrMode=null;b.hrR=null;
   var s=HRS[keyOf(b.x)];if(!s)return;var sc=b.g.scale.x||1;
   b.joint=null;b.hrP=s.punish?s.punish.id:null;if(s.reward){b.hrR=s.reward.id;var jt=mkJoint();jt.position.set(0,-.82,.16);b.shR.add(jt);b.hrG.push(jt);b.joint=jt;if(!b.crown){var cr=crownMesh(s.reward.id==='eotw');if(b.headTop)cr.position.y=b.headTop;b.head.add(cr);b.hrG.push(cr)}var sp=new T.Sprite(new T.SpriteMaterial({map:HRICON[s.reward.id],transparent:true,depthWrite:false}));sp.scale.set(.75,.75,1);sp.position.set(0,3.75,0);b.g.add(sp);b.hrG.push(sp);b.hrBadge=sp;
    if(s.reward.id==='streak'){b.hrFlames=[0,1,2].map(function(k){var f=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xff7a2a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));f.position.set((k-1)*.22,.25,-.1);f.scale.set(.5,.8,1);b.g.add(f);b.hrG.push(f);return f})}}
   if(s.punish){var id=s.punish.id;b.hrMode=id;
    if(id==='writeup'){var sl=new T.Mesh(new T.PlaneGeometry(.42,.32),new T.MeshBasicMaterial({map:slipT,side:T.DoubleSide}));sl.position.set(.05,.78,.34);sl.rotation.z=-.15;b.torso.add(sl);b.hrG.push(sl)}
    if(id==='dunce'){var cn=new T.Mesh(new T.ConeGeometry(.26,.9,20),new T.MeshStandardMaterial({map:duncT,roughness:.8}));cn.position.set(0,b.headTop?b.headTop+.36:1.05,0);cn.rotation.z=.12;b.head.add(cn);b.hrG.push(cn)}
    if(id==='coffee'){var tr=new T.Group();tr.position.set(0,1.18,.62);b.g.add(tr);b.hrG.push(tr);box(.7,.04,.42,M(0x8a6a3a,{roughness:.6}),0,0,0,tr);[-.18,.18].forEach(function(x){mesh(new T.CylinderGeometry(.08,.065,.16,12),M(0xf3ead6),x,.1,0,tr);var stm=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xffffff,transparent:true,opacity:.25,depthWrite:false}));stm.position.set(x,.32,0);stm.scale.set(.18,.32,1);tr.add(stm)})}
    if(id==='space'){var ice=new T.Group();ice.position.y=1.05;b.g.add(ice);b.hrG.push(ice);
     var im=new T.MeshStandardMaterial({color:0xa8dcff,emissive:0x1a4a6a,emissiveIntensity:.6,map:ICET,roughness:.08,metalness:.15,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});if(ENV){im.envMap=ENV;im.envMapIntensity=1.4}
     var blk=new T.Mesh(new T.BoxGeometry(1.55,2.75,1.35),im);ice.add(blk);var edge=new T.LineSegments(new T.EdgesGeometry(blk.geometry),new T.LineBasicMaterial({color:0xe8fbff,transparent:true,opacity:0}));ice.add(edge);
     var icm=new T.MeshStandardMaterial({color:0xdff6ff,roughness:.1,metalness:.1,transparent:true,opacity:0});for(var q=0;q<7;q++){var cn=new T.Mesh(new T.ConeGeometry(.06+Math.random()*.05,.25+Math.random()*.35,6),icm);cn.rotation.x=Math.PI;cn.position.set(-.65+q*.22,-1.45-Math.random()*.1,(Math.random()-.5)*1.1);ice.add(cn)}
     var frost=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0x9fdcff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0}));frost.scale.set(4,4.6,1);ice.add(frost);
     b.spIce={g:ice,m:im,e:edge.material,c:icm,f:frost};b.spSlot=Object.keys(HRS).filter(function(k){return HRS[k].punish&&HRS[k].punish.id==='space'}).indexOf(keyOf(b.x));b.spT0=performance.now()/1000;b.spFrom=b.g.position.clone();b.spOut=new T.Vector3(b.g.position.x,0,b.g.position.z).normalize()}
    if(id==='airlock'){var bub=new T.Mesh(new T.SphereGeometry(1.7,24,18),new T.MeshStandardMaterial({color:0x9fe4ff,transparent:true,opacity:.16,roughness:.05,metalness:.2,depthWrite:false}));bub.position.y=1.1;b.g.add(bub);b.hrG.push(bub);
     var lg=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),teth=new T.Line(lg,new T.LineBasicMaterial({color:0xffd36a}));scene.add(teth);b.hrG.push(teth);b.tether=teth;b.airSlot=Object.keys(HRS).filter(function(k){return HRS[k].punish&&HRS[k].punish.id==='airlock'}).indexOf(keyOf(b.x))}}
   b.el.innerHTML=tagHtml(b)+(s.punish?'<em class="no">'+esc(s.punish.label.toUpperCase())+'</em>':'')+(s.reward?'<em class="yes">'+esc(s.reward.label.toUpperCase())+'</em>':'');
   if(b.hrMode&&b.i!==selected){newTarget(b);b.state='walk'}})}
 function hrPose(b,t,dt,walking){var g=b.g;
  if(b.hrMode==='writeup'&&!walking)b.head.rotation.x=.35;
  if(b.hrMode==='coffee'){b.shL.rotation.x=-1.15;b.shR.rotation.x=-1.15}
  if(b.hrMode==='dunce'&&!walking){var R0=ROOMS[b.x.sport||'nfl'];if(R0)g.rotation.y+=angTo(g.rotation.y,R0.a)*Math.min(1,dt*5);b.head.rotation.x=.25;b.shL.rotation.x=.1;b.shR.rotation.x=.1}
  if(b.hrFlames)b.hrFlames.forEach(function(f,k){var s=walking?1:.55;f.scale.set(.45*s,(.7+.3*Math.abs(Math.sin(t*14+k*2)))*s,1)});
  if(b.hrBadge)b.hrBadge.position.y=(b.crown?3.7:3.05)+Math.sin(t*2+b.seed)*.06}
 function hrTarget(b){var R0=ROOMS[b.x.sport||'nfl']||ROOMS.nfl,k=b.x.sport||'nfl';b.dung=null;
  if(b.hrP&&b.hrMode!=='space'&&b.hrMode!=='airlock'&&!b.locked){var bad=bots.filter(function(o){return o.hrP&&o.hrMode!=='space'&&o.hrMode!=='airlock'}),n=bad.indexOf(b);
   if(!(crafting(b)&&Math.random()<.35)){var w=dungSpot(n<0?0:n);b.target.set(w.x,0,w.z);b.dung=(n<0?0:n)%3;return true}return false}
  if(b.hrMode==='dunce'){var c=rp(ROOMS[k]?k:'nfl',(b.i%2?1:-1)*(R0.W/2-.75),R0.D/2-.75);b.target.set(c.x,0,c.z);return true}
  if(b.hrMode==='coffee'){b.cf=!b.cf;if(b.cf){b.target.set(CM.x,0,CM.z-.9);return true}var who=Math.random()<.5?marv:farb,wp=who.g.position;b.target.set(wp.x+(Math.random()-.5)*1.4,0,wp.z-1.1);return true}
  return false}
 // floating outside the station, tethered to the room
 function crownMesh(big){var cg=new T.Group(),cm=new T.MeshStandardMaterial({color:0xffd36a,emissive:0xe3b23c,emissiveIntensity:big?.9:.55,metalness:.9,roughness:.25}),sc=big?1.25:1;
  cg.add(new T.Mesh(new T.CylinderGeometry(.22*sc,.2*sc,.12*sc,18,1,true),cm));var n=big?8:5;for(var q=0;q<n;q++){var a=q/n*Math.PI*2,sp=new T.Mesh(new T.ConeGeometry(.05*sc,.16*sc,4),cm);sp.position.set(Math.cos(a)*.21*sc,.13*sc,Math.sin(a)*.21*sc);cg.add(sp);
   if(big){var gm=new T.Mesh(new T.OctahedronGeometry(.035),new T.MeshStandardMaterial({color:q%2?0xd8263a:0x2a6bff,emissive:q%2?0x6a0010:0x08205a,metalness:.2,roughness:.1}));gm.position.set(Math.cos(a)*.222*sc,.0,Math.sin(a)*.222*sc);cg.add(gm)}}
  cg.position.set(0,.86,0);cg.rotation.z=.08;return cg}
 function hrSpace(b,t,dt){b.wasUp=true;var g=b.g,now=performance.now()/1000,el=now-b.spT0,sl=Math.max(0,b.spSlot),dir=sl%2?-1:1,I=b.spIce;
  var a=b.seed*6.28+t*.035*dir,r=31+sl*5,tx=Math.sin(a)*r,tz=Math.cos(a)*r,ty=9+sl*1.5+Math.sin(t*.25+b.seed)*1.2;
  if(el<1.4){var o=b.spOut;g.position.x+=o.x*dt*14;g.position.z+=o.z*dt*14;g.position.y+=dt*(3+el*6);g.rotation.x+=dt*2.5*dir;
   b.shL.rotation.set(-2.6+Math.sin(t*20)*.6,0,-.6);b.shR.rotation.set(-2.6+Math.cos(t*19)*.6,0,.6);b.hipL.rotation.x=Math.sin(t*18)*.8;b.hipR.rotation.x=-Math.sin(t*18)*.8}
  else{var k=Math.min(1,dt*(el<9?.3:.8));g.position.x+=(tx-g.position.x)*k;g.position.y+=(ty-g.position.y)*k;g.position.z+=(tz-g.position.z)*k;g.rotation.x+=dt*.12*dir;g.rotation.z+=dt*.07;g.rotation.y+=dt*.05;
   b.shL.rotation.set(-2.5,0,-.7);b.shR.rotation.set(-2.3,0,.8);b.hipL.rotation.x=.35;b.hipR.rotation.x=-.25;b.head.rotation.set(-.25,.1,0)}
  if(I){var fz=Math.min(1,Math.max(0,(el-1.1)/2));I.g.scale.setScalar(.35+.65*fz);I.m.opacity=.6*fz;I.e.opacity=.7*fz;I.c.opacity=.85*fz;I.f.material.opacity=(.3+.08*Math.sin(t*1.7+b.seed))*fz}
  b.ring.visible=false}
 function hrAirlock(b,t,dt){var k=b.x.sport||'nfl',R0=ROOMS[k]||ROOMS.nfl,a=R0.a+(b.airSlot%2?.22:-.22)*(1+Math.floor(b.airSlot/2)),r=R0.R+R0.D/2+7+Math.floor(b.airSlot/2)*2.5,g=b.g;
  var tx=Math.sin(a)*r,tz=Math.cos(a)*r,ty=2.5+Math.sin(t*.7+b.seed)*.8;g.position.x+=(tx-g.position.x)*Math.min(1,dt*.6);g.position.z+=(tz-g.position.z)*Math.min(1,dt*.6);g.position.y+=(ty-g.position.y)*Math.min(1,dt*.6);
  g.rotation.y+=dt*.25;g.rotation.z=Math.sin(t*.5+b.seed)*.25;b.shL.rotation.set(-2.4+Math.sin(t*1.5)*.3,0,-.4);b.shR.rotation.set(-2.4+Math.cos(t*1.5)*.3,0,.4);b.hipL.rotation.x=Math.sin(t)*.3;b.hipR.rotation.x=-Math.sin(t)*.3;
  if(b.tether){var e=rp(ROOMS[k]?k:'nfl',0,R0.D/2),ps=b.tether.geometry.attributes.position;ps.setXYZ(0,e.x,.6,e.z);ps.setXYZ(1,g.position.x,g.position.y+1.1,g.position.z);ps.needsUpdate=true}b.ring.visible=false}
 hrCompute();hrApply();BOOKS.hooks.push(function(){try{hrCompute();hrApply()}catch(e){}});
 try{lockState()}catch(e){}BOOKS.hooks.push(function(){try{lockState()}catch(e){}});

 // ---- the dungeon (old NBA room): stocks, a cage and a zap rack. HR brings the bad bots here; a parlay that hits gets them out
 var DUNG={st:[[-3.6,.6],[0,1.6],[3.6,.6]],sparks:[],torches:[]};
 (function(){var r=ROOMS.nba,G=new T.Group(),c0=rp('nba',0,0);G.position.set(c0.x,0,c0.z);G.rotation.y=r.a;scene.add(G);DUNG.G=G;
  var stoneT=tex(256,256,function(g,w,h){g.fillStyle='#2a2626';g.fillRect(0,0,w,h);for(var y=0;y<8;y++)for(var x=0;x<5;x++){var ox=(y%2)*26;g.fillStyle='hsl(0,'+(4+Math.random()*6)+'%,'+(14+Math.random()*9)+'%)';g.fillRect(x*52+ox-26+2,y*32+2,48,28)}});stoneT.wrapS=stoneT.wrapT=T.RepeatWrapping;stoneT.repeat.set(3,2);
  var stone=new T.MeshStandardMaterial({map:stoneT,roughness:.95}),wood=M(0x4a2f1c,{roughness:.85}),iron=M(0x2c2c30,{roughness:.45,metalness:.85});
  var fl=new T.Mesh(new T.PlaneGeometry(r.W-.3,r.D-.3),stone);fl.rotation.x=-Math.PI/2;fl.position.y=.03;fl.receiveShadow=true;G.add(fl);
  var bw=new T.Mesh(new T.PlaneGeometry(r.W-.3,3.4),stone);bw.position.set(0,1.7,r.D/2-.2);bw.rotation.y=Math.PI;G.add(bw);
  // chains on the back wall
  for(var q=-2;q<=2;q++){for(var l=0;l<6;l++){var ln=new T.Mesh(new T.TorusGeometry(.07,.018,6,10),iron);ln.position.set(q*2.2,2.9-l*.13,r.D/2-.3);ln.rotation.y=l%2?Math.PI/2:0;G.add(ln)}}
  // torches
  [[-r.W/2+.4,-1.5],[-r.W/2+.4,2],[r.W/2-.4,-1.5],[r.W/2-.4,2]].forEach(function(p){box(.1,.5,.1,wood,p[0],1.9,p[1],G).castShadow=false;var f=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xff7a2a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));f.position.set(p[0],2.3,p[1]);f.scale.set(.6,.9,1);G.add(f);DUNG.torches.push(f)});
  var tl=new T.PointLight(0xff5a2a,1.4,12,2);tl.position.set(0,3,0);G.add(tl);DUNG.light=tl;
  // stocks
  var S=DUNG.st[0];box(.14,1.6,.14,wood,S[0]-.85,.8,S[1]+.35,G);box(.14,1.6,.14,wood,S[0]+.85,.8,S[1]+.35,G);box(1.9,.28,.16,wood,S[0],1.3,S[1]+.35,G);
  // cage
  S=DUNG.st[1];for(var q2=0;q2<10;q2++){var a=q2/10*Math.PI*2;var bar=new T.Mesh(new T.CylinderGeometry(.025,.025,2.9,6),iron);bar.position.set(S[0]+Math.cos(a)*.75,1.45,S[1]+Math.sin(a)*.75);G.add(bar)}
  [0.04,2.9].forEach(function(y){var rg=new T.Mesh(new T.TorusGeometry(.75,.04,6,24),iron);rg.rotation.x=Math.PI/2;rg.position.set(S[0],y,S[1]);G.add(rg)});
  var ch=new T.Mesh(new T.CylinderGeometry(.02,.02,1.2,6),iron);ch.position.set(S[0],3.5,S[1]);G.add(ch);
  // zap rack: two coils and a spark line between them through the bot
  S=DUNG.st[2];[-.8,.8].forEach(function(dx){var co=new T.Mesh(new T.CylinderGeometry(.12,.18,2.1,12),M(0x8a6a3a,{metalness:.6,roughness:.4}));co.position.set(S[0]+dx,1.05,S[1]);G.add(co);var tr=new T.Mesh(new T.TorusGeometry(.22,.07,8,18),iron);tr.rotation.x=Math.PI/2;tr.position.set(S[0]+dx,2.15,S[1]);G.add(tr)});
  for(var z2=0;z2<2;z2++){var sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(new Float32Array(10*3),3));var sl=new T.Line(sg,new T.LineBasicMaterial({color:0x9fe0ff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));sl.frustumCulled=false;sl.visible=false;G.add(sl);DUNG.sparks.push(sl)}
 })();
 function dungSpot(k){var st=(typeof DUNG!=='undefined'&&DUNG&&DUNG.st)||[[-3.6,.6],[0,1.6],[3.6,.6]],S=st[k%st.length];return rp('nba',S[0],S[1])}
 function dungTick(t){DUNG.torches.forEach(function(f,i){var k=.75+.25*Math.sin(t*13+i*2)+.1*Math.sin(t*31+i);f.scale.set(.55*k,.9*k,1)});if(DUNG.light)DUNG.light.intensity=1.2+.3*Math.sin(t*9);
  var zap=bots.some(function(b){return b.dung===2&&b.state==='idle'});DUNG.sparks.forEach(function(sl,j){sl.visible=zap&&Math.sin(t*20+j*3)>-.3;if(!sl.visible)return;var ps=sl.geometry.attributes.position,S=DUNG.st[2],x0=S[0]+(j?.8:-.8);
   for(var q=0;q<10;q++){var f=q/9;ps.setXYZ(q,x0+(S[0]-x0)*f+(Math.random()-.5)*.12,2.15-f*.9+(Math.random()-.5)*.15,S[1]+(Math.random()-.5)*.2)}ps.needsUpdate=true})}

 // ---- joints for the good bots: hold it, take a puff now and then, blow smoke
 var SMOKE=[];
 (function(){var smT=tex(64,64,function(g,w,h){var gr=g.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(230,230,230,.9)');gr.addColorStop(1,'rgba(230,230,230,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
  for(var q=0;q<36;q++){var sp=new T.Sprite(new T.SpriteMaterial({map:smT,transparent:true,depthWrite:false,opacity:0}));sp.visible=false;scene.add(sp);SMOKE.push({s:sp,life:0})}})();
 function puff(pos){for(var q=0;q<4;q++){var p=SMOKE.filter(function(o){return o.life<=0})[0];if(!p)return;p.life=2.6+Math.random();p.max=p.life;p.s.position.set(pos.x+(Math.random()-.5)*.15,pos.y+q*.05,pos.z+(Math.random()-.5)*.15);p.vx=(Math.random()-.5)*.15;p.vz=(Math.random()-.5)*.15;p.s.visible=true}}
 function smokeTick(dt){SMOKE.forEach(function(p){if(p.life<=0)return;p.life-=dt;var f=1-p.life/p.max;p.s.position.y+=dt*.45;p.s.position.x+=p.vx*dt;p.s.position.z+=p.vz*dt;var sc=.25+f*1.1;p.s.scale.set(sc,sc,1);p.s.material.opacity=Math.max(0,.55*(1-f));if(p.life<=0)p.s.visible=false})}
 function mkJoint(){var g=new T.Group(),pap=new T.Mesh(new T.CylinderGeometry(.028,.02,.26,8),M(0xf4efe4,{roughness:.9}));pap.rotation.x=Math.PI/2;g.add(pap);
  var em=new T.Mesh(new T.SphereGeometry(.03,8,6),new T.MeshBasicMaterial({color:0xff6a1a}));em.position.z=.14;g.add(em);
  var gl=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xff7a2a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));gl.position.z=.15;gl.scale.set(.18,.18,1);g.add(gl);g.userData.glow=gl;return g}
 var _hp=new T.Vector3();
 function smokePose(b,t,walking){if(!b.joint||!b.joint.userData.glow)return;var ph=(t+b.seed*9)%7;
  if(!walking&&ph<1.3){b.shR.rotation.x=-2.15;b.shR.rotation.z=.55;b.joint.userData.glow.scale.setScalar(.3+.1*Math.sin(t*20))}else b.joint.userData.glow.scale.setScalar(.16);
  if(!walking&&ph>=1.3&&ph<1.36&&!b.puffed){b.puffed=true;b.head.getWorldPosition(_hp);_hp.y+=(b.headTop||.5)*.4*b.g.scale.y;puff(_hp)}if(ph>2)b.puffed=false}
 // ---- Peter's own player models: each analyst wears the blocky 3D model of his athlete once it loads (the robot shows until then)
 var MFILE={'Justin Herbert':'Herbert','Patrick Mahomes':'Mahomes','LeBron James':'LeBron'},MODELS={},PARTS=['LeftLeg','RightLeg','Torso','Head','LeftArm','RightArm'];
 function modelFile(b){if(!b.x||b.x.role||b.x.id==='marv'||b.x.id==='farb')return null;var k=keyOf(b.x);if(/^TEMP-/.test(k))return null;var p=(typeof PERSONAS!=='undefined')&&PERSONAS[k];if(!p||!p.who)return null;return MFILE[p.who]||p.who.replace(/[^A-Za-z]/g,'')}
 function bakeModel(root){root.updateMatrixWorld(true);var box=new T.Box3().setFromObject(root),nodes={},wp={};PARTS.forEach(function(n){var o=root.getObjectByName(n);if(o){nodes[n]=o;wp[n]=o.getWorldPosition(new T.Vector3())}});
  if(!nodes.Torso||!nodes.Head)return null;var out={h:box.max.y-box.min.y,min:box.min.y,wp:wp,parts:{}};
  PARTS.forEach(function(n){var P=nodes[n];if(!P)return;var by={};P.traverse(function(o){if(!o.isMesh)return;var q=o.parent;while(q&&q!==P){if(PARTS.indexOf(q.name)>=0)return;q=q.parent}
    var g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.translate(-wp[n].x,-wp[n].y,-wp[n].z);var m=o.material,k=m.uuid;(by[k]=by[k]||{m:m,g:[]}).g.push(g)});
   var G=new T.Group();Object.keys(by).forEach(function(k){var gs=by[k].g,np=0;gs.forEach(function(g){np+=g.attributes.position.count});var pos=new Float32Array(np*3),nor=new Float32Array(np*3),uv=new Float32Array(np*2),o3=0,o2=0;
    gs.forEach(function(g){pos.set(g.attributes.position.array,o3);if(g.attributes.normal)nor.set(g.attributes.normal.array,o3);if(g.attributes.uv)uv.set(g.attributes.uv.array,o2);o3+=g.attributes.position.count*3;o2+=g.attributes.position.count*2});
    var mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(pos,3));mg.setAttribute('normal',new T.BufferAttribute(nor,3));mg.setAttribute('uv',new T.BufferAttribute(uv,2));mg.computeBoundingSphere();
    var mat=by[k].m;if(mat.isMeshStandardMaterial){mat.roughness=Math.max(.45,mat.roughness);if(ENV){mat.envMap=ENV;mat.envMapIntensity=.6}}var mesh=new T.Mesh(mg,mat);mesh.castShadow=true;mesh.receiveShadow=true;G.add(mesh)});out.parts[n]=G});return out}
 function wearModel(b,M0){if(b.mdl)return;var H=2.45,s=H/M0.h,wp=M0.wp,lift=function(v){return (v-M0.min)*s},bi=null;
  b.g.traverse(function(o){if(o.isMesh&&o.userData.robo){if(bi==null&&o.userData.bot!=null)bi=o.userData.bot;o.visible=false}});if(bi==null)bi=b.i;
  function put(n,piv,px,py,pz){if(!M0.parts[n]||!piv)return;piv.position.set(px,py,pz);var g=M0.parts[n].clone();g.scale.setScalar(s);g.traverse(function(o){if(o.isMesh){o.userData.bot=bi;clickables.push(o)}});piv.add(g)}
  put('Torso',b.torso,0,lift(wp.Torso.y),0);b.torsoY=lift(wp.Torso.y);
  put('LeftLeg',b.hipL,wp.LeftLeg?wp.LeftLeg.x*s:-.2,wp.LeftLeg?lift(wp.LeftLeg.y):.75,0);put('RightLeg',b.hipR,wp.RightLeg?wp.RightLeg.x*s:.2,wp.RightLeg?lift(wp.RightLeg.y):.75,0);
  put('Head',b.head,0,(wp.Head.y-wp.Torso.y)*s,0);
  if(wp.LeftArm)put('LeftArm',b.shL,wp.LeftArm.x*s,(wp.LeftArm.y-wp.Torso.y)*s,0);if(wp.RightArm)put('RightArm',b.shR,wp.RightArm.x*s,(wp.RightArm.y-wp.Torso.y)*s,0);
  b.headTop=(M0.h+M0.min-wp.Head.y)*s+.02;if(b.crown)b.crown.position.y=b.headTop;b.mdl=true;try{texturize(b.g)}catch(e){}}
 function loadModels(){if(!T.GLTFLoader)return;var all=bots.concat(hung),want={};all.forEach(function(b){var f=modelFile(b);if(f)(want[f]=want[f]||[]).push(b)});var ld=new T.GLTFLoader();
  Object.keys(want).forEach(function(f){if(MODELS[f]===null)return;var go=function(M0){want[f].forEach(function(b){try{wearModel(b,M0)}catch(e){console.warn('model',f,e)}});try{hrApply()}catch(e){}};
   if(MODELS[f]){go(MODELS[f]);return}ld.load('models/'+f+'.glb',function(gl){try{MODELS[f]=bakeModel(gl.scene)}catch(e){console.warn('bake',f,e);MODELS[f]=null}if(MODELS[f])go(MODELS[f])},undefined,function(){MODELS[f]=null})})}
 setTimeout(loadModels,300);
 if(typeof VIEW==='object'&&VIEW){}
 window.__hrState=function(){return HRS};

 // accessible staff list
 list.innerHTML=P.map(function(x,i){var st=staff(x);return '<button class="pill sbtn" data-i="'+i+'" aria-pressed="false" style="--c:'+CSSC[x.sport||'nfl']+'">'+st[0]+' <span class="note">'+esc(sub(x))+'</span></button>'}).join('');
 if(SH.length){var l2=SH.map(function(s,k){return '<button class="pill sbtn shamed" data-k="'+k+'" style="--c:#b03a28">'+staff(s)[0]+' <span class="note">hanging · '+record(s)+'</span></button>'}).join('');list.insertAdjacentHTML('afterbegin',l2)}
 list.insertAdjacentHTML('afterbegin','<button class="pill sbtn" data-role="hr" style="--c:#6b4fd8">HR <span class="note">human resources</span></button><button class="pill sbtn" data-role="marv" style="--c:#2b3a67">MARV <span class="note">manager</span></button><button class="pill sbtn" data-role="farb" style="--c:#d4af37">FARB <span class="note">accountant</span></button>');
 list.querySelectorAll('button').forEach(function(btn){if(btn.dataset.role){btn.onclick=btn.dataset.role==='marv'?marvMeet:btn.dataset.role==='hr'?hrMeet:farbMeet;return}if(btn.dataset.k!=null){var k=+btn.dataset.k;btn.onclick=function(){postmortem(k)};return}var i=+btn.dataset.i;btn.onclick=function(){pick(i,true)};btn.onmouseenter=btn.onfocus=function(){cap.innerHTML=msg(P[i])};btn.onmouseleave=btn.onblur=function(){cap.innerHTML=def}});

 var selected=-1;
 function lockedBet(b){if(!b.x||b.role||!b.x.id)return false;try{var x=b.x;return betsOn(x).some(function(w){return w.ref===x.id||(w.ref&&w.ref.indexOf(x.id+'~')===0)||(w.kick&&x.kick&&w.kick===x.kick)})}catch(e){return false}}
 function crafting(b){var x=b.x;if(!x||b.role||b.sleep||b.locked||!(x.legs&&x.legs.length))return false;return !x.kick||Date.parse(x.kick)>Date.now()}
 var LOCKT=null,HOLOT=null;function lockT(){return LOCKT||(LOCKT=tex(128,128,function(g,w,h){g.clearRect(0,0,w,h);g.strokeStyle='#ffd36a';g.lineWidth=12;g.beginPath();g.arc(64,52,24,Math.PI,0);g.stroke();g.fillStyle='#ffd36a';g.fillRect(28,52,72,56);g.fillStyle='#3a2a08';g.beginPath();g.arc(64,76,9,0,7);g.fill();g.fillRect(60,78,8,18)}))}
 function holoT(){return HOLOT||(HOLOT=tex(128,96,function(g,w,h){g.fillStyle='rgba(20,80,140,.55)';g.fillRect(0,0,w,h);g.strokeStyle='#7fd8ff';g.lineWidth=3;g.strokeRect(2,2,w-4,h-4);g.fillStyle='#bfeaff';for(var r=0;r<5;r++){g.fillRect(10,12+r*16,60+((r*37)%40),5);g.fillRect(w-34,12+r*16,22,5)}}))}
 function lockState(){bots.forEach(function(b){var was=b.locked;b.locked=lockedBet(b);if(b.lockSp)b.lockSp.visible=!!b.locked;if(b.locked&&!b.lockSp){var sp=new T.Sprite(new T.SpriteMaterial({map:lockT(),transparent:true,depthWrite:false}));sp.scale.set(.55,.55,1);sp.position.set(0,3.3,0);b.g.add(sp);b.lockSp=sp}
   if(b.locked!==was&&!b.role&&b.i!==selected){b.craft=false;newTarget(b);b.state='walk'}})}
 function craftFx(b,on,t){if(on&&!b.beam){var lg=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]);b.beam=new T.Line(lg,new T.LineBasicMaterial({color:0x7fd8ff,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false}));b.beam.frustumCulled=false;scene.add(b.beam);
   b.holo=new T.Mesh(new T.PlaneGeometry(.9,.68),new T.MeshBasicMaterial({map:holoT(),transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));b.holo.position.set(0,1.75,.75);b.holo.rotation.x=-.35;b.g.add(b.holo)}
  if(!b.beam)return;b.beam.visible=on;b.holo.visible=on;if(!on)return;var ps=b.beam.geometry.attributes.position,gp=b.g.position;ps.setXYZ(0,gp.x,1.6*b.g.scale.y,gp.z);ps.setXYZ(1,Math.sin(t*1.7+b.seed)*.6,3.4+Math.cos(t*2.1+b.seed)*.4,Math.cos(t*1.3+b.seed)*.6);ps.needsUpdate=true;
  b.beam.material.opacity=.45+.3*Math.sin(t*8+b.seed);b.holo.material.opacity=.6+.25*Math.sin(t*3+b.seed)}
 function newTarget(b){var z=b.zone;if(b.role){roleTarget(b);return}
  b.craft=false;b.dung=null;
  if(b.locked&&!b.inPlay&&b.i!==selected&&b.home){b.target.set(b.home.x,0,b.home.z);return}
  if(crafting(b)&&b.i!==selected&&!b.inPlay&&!b.hrMode&&Math.random()<.55){var a=Math.random()*Math.PI*2,r=4.4+Math.random()*.8;b.target.set(Math.sin(a)*r,0,Math.cos(a)*r);b.craft=true;return}
  if(b.inPlay)return;
  if(b.i===selected){b.target.copy(PITCH);return}
  if(b.hrMode&&typeof hrTarget==='function'&&hrTarget(b))return;
  b.jeerK=null;
  var vis=hung.filter(function(h){return h.piv.visible});if(!b.sleep&&vis.length&&Math.random()<.6){var hb=vis[Math.floor(Math.random()*vis.length)],side=Math.random()<.5?-1:1;b.jeerK=hb.k;b.target.set(Math.sign(hb.piv.position.x||1)*(7.1+Math.random()*2),0,hb.piv.position.z+side*(.6+Math.random()*1.8));return}
  if(!b.sleep&&Math.random()<.2){var rp2=ZONE.ring.rand();b.target.set(rp2.x,0,rp2.z);return}
  if(b.sleep){b.target.set(b.g.position.x+(Math.random()-.5)*.6,0,b.g.position.z+(Math.random()-.5)*.4);return}
  var zp=z.rand?z.rand():{x:z.x,z:z.z};b.target.set(zp.x,0,zp.z)}
 function angTo(a,b2){var d=b2-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d}

 // ---- picking and camera drag
 var ray=new T.Raycaster(),ptr=new T.Vector2(),down=null,hover=-1,cv=renderer.domElement;
 function hit(ev){var r=cv.getBoundingClientRect();ptr.x=((ev.clientX-r.left)/r.width)*2-1;ptr.y=-((ev.clientY-r.top)/r.height)*2+1;ray.setFromCamera(ptr,cam);var h=ray.intersectObjects(clickables,false).filter(function(x){var o=x.object;while(o){if(o.visible===false)return false;o=o.parent}return true});return h.length?h[0].object.userData.bot:-1}
 var ptrs={},pinch=null;cv.tabIndex=0;cv.setAttribute('aria-label','3D office. Drag to turn, scroll or pinch to zoom, right-drag or two fingers to slide, double-click to go somewhere.');
 cv.addEventListener('contextmenu',function(e){e.preventDefault()});
 cv.addEventListener('pointerdown',function(e){ptrs[e.pointerId]={x:e.clientX,y:e.clientY};engaged=true;
  var ids=Object.keys(ptrs);if(ids.length===2){var a=ptrs[ids[0]],c=ptrs[ids[1]];pinch={d:Math.hypot(a.x-c.x,a.y-c.y),mx:(a.x+c.x)/2,my:(a.y+c.y)/2,dist:CAM.dist,x:CAM.x,z:CAM.z};down=null;return}
  down={x:e.clientX,y:e.clientY,yaw:CAM.yaw,pitch:CAM.pitch,cx:CAM.x,cz:CAM.z,pan:e.button===2||e.shiftKey,touch:e.pointerType==='touch',moved:false};try{if(e.pointerType!=='touch')cv.setPointerCapture(e.pointerId)}catch(_){}});
 function endPtr(e){delete ptrs[e.pointerId];if(Object.keys(ptrs).length<2)pinch=null}
 cv.addEventListener('pointercancel',function(e){endPtr(e);down=null});
 var engaged=false;cv.addEventListener('pointerleave',function(){engaged=false});
 cv.addEventListener('wheel',function(e){if(!engaged&&!e.ctrlKey)return;e.preventDefault();CAM.dist*=Math.exp(e.deltaY*.0012);clampCam();touched=performance.now()/1000},{passive:false});
 cv.addEventListener('mouseenter',function(){engaged=true});
 function panBy(dx,dy){var k=CAM.dist*.0016,c=Math.cos(CAM.yaw),s2=Math.sin(CAM.yaw);CAM.x-=(dx*c+dy*s2)*k*1.4;CAM.z-=(-dx*s2+dy*c)*k*1.4;clampCam()}
 cv.addEventListener('dblclick',function(e){var r=cv.getBoundingClientRect();ptr.x=((e.clientX-r.left)/r.width)*2-1;ptr.y=-((e.clientY-r.top)/r.height)*2+1;ray.setFromCamera(ptr,cam);var p0=new T.Vector3();if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),p0)){CAM.x=p0.x;CAM.z=p0.z;CAM.dist=Math.min(CAM.dist,13);clampCam();touched=performance.now()/1000}});
 cv.addEventListener('keydown',function(e){var k=e.key,h=true;if(k==='ArrowLeft')CAM.yaw+=.12;else if(k==='ArrowRight')CAM.yaw-=.12;else if(k==='ArrowUp')CAM.pitch+=.08;else if(k==='ArrowDown')CAM.pitch-=.08;else if(k==='+'||k==='=')CAM.dist*=.85;else if(k==='-'||k==='_')CAM.dist/=.85;
  else if(k==='w'||k==='W')panBy(0,-40);else if(k==='s'||k==='S')panBy(0,40);else if(k==='a'||k==='A')panBy(-40,0);else if(k==='d'||k==='D')panBy(40,0);else if(k==='0'||k==='Home')goView(HOME);else h=false;if(h){e.preventDefault();clampCam();touched=performance.now()/1000}});
 window.addEventListener('pointerup',function(e){endPtr(e);if(down&&!down.moved&&e.target===cv){var i=hit(e);if(i===2000)marvMeet();else if(i===2001)farbMeet();else if(i===2003){if(window.openMatrix)window.openMatrix()}else if(i===2002)hrMeet();else if(i>=1000)postmortem(i-1000);else if(i>=0)pick(i,true);else{var rk=floorRoom(e);if(rk&&rk!==FOCUS)deptGo(rk)}}down=null});
 cv.addEventListener('pointermove',function(e){if(ptrs[e.pointerId]){ptrs[e.pointerId].x=e.clientX;ptrs[e.pointerId].y=e.clientY}
  if(pinch){var ids=Object.keys(ptrs);if(ids.length>=2){var a=ptrs[ids[0]],c=ptrs[ids[1]],d=Math.hypot(a.x-c.x,a.y-c.y);CAM.dist=pinch.dist*pinch.d/Math.max(20,d);CAM.x=pinch.x;CAM.z=pinch.z;panBy((a.x+c.x)/2-pinch.mx,(a.y+c.y)/2-pinch.my);clampCam();touched=performance.now()/1000}return}
  if(down){var dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)>5||(!down.touch&&Math.abs(dy)>5))down.moved=true;
   if(down.moved){if(down.pan){CAM.x=down.cx;CAM.z=down.cz;panBy(dx,dy)}else{CAM.yaw=down.yaw-dx*.005;if(!down.touch)CAM.pitch=down.pitch+dy*.004;clampCam()}touched=performance.now()/1000}return}
  var i=hit(e);if(i!==hover){hover=i;cv.style.cursor=i>=0?'pointer':'grab';cap.innerHTML=i===2003?'<b>The Matrix</b>: every prop hit rate, who covers, injuries, news and book prices the bots read. Click to open it.':i===2002?'<b>HR</b>, human resources: appraisals and discipline.':i===2000?'<b>MARV</b>, manager: click for his performance report on every analyst.':i===2001?'<b>FARB</b>, accountant: click for the books.':i>=1000?'<b>'+staff(SH[i-1000])[0]+'</b> went '+record(SH[i-1000])+' and is hanging from the ceiling. Click for the post-mortem.':(i>=0?msg(P[i]):def);bots.concat(hung).forEach(function(b){b.mats[0].emissive=new T.Color(b.i===i?0x333333:0x000000)})}});
 cv.addEventListener('pointerleave',function(){if(hover>=0){hover=-1;cap.innerHTML=def;bots.forEach(function(b){b.mats[0].emissive=new T.Color(0)})}});

 ctl.querySelectorAll('button').forEach(function(bt){bt.onclick=function(){var c=bt.dataset.c;if(c==='in')CAM.dist*=.78;else if(c==='out')CAM.dist/=.78;else if(c==='l')CAM.yaw+=.35;else if(c==='r')CAM.yaw-=.35;
  else if(c==='home'){goView(HOME);FOCUS=null;signs(null);if(cap)cap.innerHTML=def;dbar.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed','false')})}else if(c==='marv')goView({x:MOFF.x,z:MOFF.z,yaw:.5,pitch:.5,dist:11});else if(c==='farb')goView({x:FOFF.x,z:FOFF.z,yaw:-.5,pitch:.5,dist:11});clampCam();touched=performance.now()/1000}});
 // ---- grit: a mottled color map and a bump map on every solid surface, so nothing reads as flat plastic
 function noiseCanvas(lo,hi,seed){var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),id=g.createImageData(256,256),d=id.data,r=seed||1;function rnd(){r=(r*16807)%2147483647;return r/2147483647}
  var L=[[4,.45],[16,.3],[64,.15],[256,.1]],grids=L.map(function(l){var n=l[0],a=new Float32Array(n*n);for(var i=0;i<n*n;i++)a[i]=rnd();return a});
  for(var y=0;y<256;y++)for(var x=0;x<256;x++){var v=0;L.forEach(function(l,li){var n=l[0],gx=x/256*n,gy=y/256*n,x0=Math.floor(gx),y0=Math.floor(gy),fx=gx-x0,fy=gy-y0,A=grids[li];fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
    function at(i,j){return A[((j+n)%n)*n+((i+n)%n)]}v+=l[1]*((at(x0,y0)*(1-fx)+at(x0+1,y0)*fx)*(1-fy)+(at(x0,y0+1)*(1-fx)+at(x0+1,y0+1)*fx)*fy)});
   var q=Math.round(lo+(hi-lo)*v),p=(y*256+x)*4;d[p]=d[p+1]=d[p+2]=q;d[p+3]=255}
  g.putImageData(id,0,0);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=4;return t}
 var GRIT={col:noiseCanvas(200,255,7),bump:noiseCanvas(0,255,13),rough:noiseCanvas(150,255,29),done:new WeakSet()};GRIT.col.encoding=T.sRGBEncoding;
 function texturize(root){root.traverse(function(o){if(!o.isMesh||!o.material)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){if(!m.isMeshStandardMaterial||GRIT.done.has(m)||m.transparent)return;GRIT.done.add(m);
   if(!m.map)m.map=GRIT.col;if(!m.bumpMap){m.bumpMap=GRIT.bump;m.bumpScale=m.metalness>.5?.012:.03}if(!m.roughnessMap)m.roughnessMap=GRIT.rough;m.needsUpdate=true})})}
 try{texturize(scene)}catch(e){}
 BOOKS.hooks.push(function(){try{texturize(scene)}catch(e){}});
 // ---- bloom (falls back to a plain render if the effect scripts did not load)
 var composer=null,GRAIN=null;try{if(T.EffectComposer&&T.RenderPass&&T.UnrealBloomPass){composer=new T.EffectComposer(renderer);composer.addPass(new T.RenderPass(scene,cam));
  composer.addPass(new T.UnrealBloomPass(new T.Vector2(512,512),.6,.45,.9));if(T.ShaderPass&&T.GammaCorrectionShader)composer.addPass(new T.ShaderPass(T.GammaCorrectionShader));
  if(T.ShaderPass){GRAIN=new T.ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0},amt:{value:.055}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'uniform sampler2D tDiffuse;uniform float time;uniform float amt;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec4 c=texture2D(tDiffuse,vUv);float n=h(vUv*vec2(1731.0,977.0)+fract(time)*61.0)-.5;float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb+=n*amt*(1.0-l*.6);vec2 d=vUv-.5;c.rgb*=1.0-dot(d,d)*.55;gl_FragColor=c;}'});composer.addPass(GRAIN)}}}catch(e){composer=null}
 if(composer){renderer.toneMapping=T.NoToneMapping}
 // ---- size
 var W=0,H=0;
 function size(){var w=wrap.clientWidth||root.clientWidth||900;if(w===W)return;W=w;H=Math.round(Math.max(380,Math.min(660,w*.62)));renderer.setSize(W,H);if(composer){composer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));composer.setSize(W,H)}cam.aspect=W/H;cam.fov=W<560?56:(W<820?46:40);HOME.dist=W<560?64:58;if(touched<0){CAM.dist=HOME.dist;dist=HOME.dist};cam.updateProjectionMatrix();placeCam()}
 size();if(window.ResizeObserver)new ResizeObserver(size).observe(wrap);else window.addEventListener('resize',size);
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){redraws.forEach(function(r){r()})});

 // ---- loop
 var visible=true,last=performance.now(),tmp=new T.Vector3();
 if(window.IntersectionObserver)new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible)requestAnimationFrame(frame)}).observe(wrap);
 document.addEventListener('visibilitychange',function(){if(!document.hidden)requestAnimationFrame(frame)});
 var running=false;
 function frame(now){if(running)return;running=true;requestAnimationFrame(function(t){running=false;step(t)})}
 var perf={n:0,sum:0,lite:false};
 function goLite(){if(perf.lite)return;perf.lite=true;composer=null;renderer.shadowMap.enabled=false;scene.traverse(function(o){if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){m.needsUpdate=true})}});renderer.setPixelRatio(1);W=0;size()}
 cv.addEventListener('webglcontextlost',function(e){e.preventDefault();dead=true;try{root.innerHTML='';VIEW=svgOffice(root);if(typeof pick==='function'&&selected>=0)pick(selected)}catch(_){}} ,false);
 var dead=false;
 function step(now){if(dead)return;var dt=Math.min(.05,(now-last)/1000),raw=now-last;last=now;var t=now/1000;
  if(perf.n<90){perf.n++;if(perf.n>15){perf.sum+=raw;if(perf.n===90&&perf.sum/75>55)goLite()}}
  try{stepInner(dt,t)}catch(err){try{console.warn('frame skipped',err)}catch(_){}if(!perf.lite)goLite()}
  try{if(GRAIN&&!reduce)GRAIN.uniforms.time.value=t;try{dungTick(t);smokeTick(dt)}catch(e){}
   // keep bots from standing inside each other
   (function(){var L=bots.concat([marv,farb,hr]).filter(function(b){return b&&b.g&&b.g.visible!==false&&b.hrMode!=='space'&&b.hrMode!=='airlock'&&!b.wasUp});
    for(var a=0;a<L.length;a++)for(var c=a+1;c<L.length;c++){var A=L[a].g.position,C=L[c].g.position,dx=C.x-A.x,dz=C.z-A.z,d2=dx*dx+dz*dz,min=.8*Math.max(L[a].g.scale.x,L[c].g.scale.x);
     if(d2<min*min&&d2>1e-6){var d=Math.sqrt(d2),push=(min-d)/2,ux=dx/d,uz=dz/d;if(L[a].i!==selected){A.x-=ux*push;A.z-=uz*push}if(L[c].i!==selected){C.x+=ux*push;C.z+=uz*push}}}})();[marv,farb,hr].forEach(function(b){if(b&&b.sentEye){var k=.6+.25*Math.sin(t*2.4+(b.seed||0));b.sentEye.material.opacity=k;if(b.sentCore)b.sentCore.material.opacity=k*.8}});if(composer)composer.render();else renderer.render(scene,cam)}catch(err){composer=null;try{renderer.render(scene,cam)}catch(_){}}
  if(visible&&!document.hidden)frame()}
 function stepInner(dt,t){
  if(!reduce)powerTick(t,dt);
  if(!reduce){volTick(t,dt);holoTick(t,dt)}
  TICK.offset.x=(TICK.offset.x+dt*.03)%1;
  var idle=t-touched>10&&!down&&!pinch&&!reduce,sway=idle?Math.sin(t*.08)*.09:0,kk=Math.min(1,dt*7);
  LOOK.x+=(CAM.x-LOOK.x)*kk;LOOK.z+=(CAM.z-LOOK.z)*kk;yaw+=(CAM.yaw+sway-yaw)*kk;pitch0+=(CAM.pitch-pitch0)*kk;dist+=(CAM.dist-dist)*kk;placeCam();
  hung.forEach(function(h){if(!h.piv.visible)return;var sw=reduce?0:Math.sin(t*1.2+h.k)*.09;h.piv.rotation.z=sw;h.piv.rotation.y=reduce?0:Math.sin(t*.45+h.k)*.5;
   if(!reduce){h.shL.rotation.x=Math.PI+Math.sin(t*6+h.k)*.5;h.shR.rotation.x=Math.PI-Math.sin(t*6+h.k)*.5;h.hipR.rotation.x=.5+Math.sin(t*4)*.25}
   h.bulb.material.emissiveIntensity=.2+.2*Math.abs(Math.sin(t*8))});
  bots.forEach(function(b){var g=b.g;
   b.bulb.material.emissiveIntensity=b.sleep?.1:.55+.45*Math.sin(t*3+b.seed);
   if(b.lv){var bt=g.userData.battle,sl=bt.slot,side=sl%2?1:-1,row=Math.floor(sl/2),tx=side*(28+row*1.8),tz=-8+row*5+(sl%2?2:0),ty=8+row*.8+Math.sin(t*1.3+b.seed)*.35;
    g.position.x+=(tx-g.position.x)*Math.min(1,dt*.8);g.position.z+=(tz-g.position.z)*Math.min(1,dt*.8);g.position.y+=(ty-g.position.y)*Math.min(1,dt*.8);
    g.rotation.y+=angTo(g.rotation.y,Math.atan2(-side,.35))*Math.min(1,dt*3);var big=1+.35*b.lv.hits;g.scale.setScalar(g.scale.x+(big-g.scale.x)*Math.min(1,dt*1.5));
    b.shL.rotation.set(-1.1+Math.sin(t*3+b.seed)*.08,0,-.35);b.shR.rotation.set(-1.1+Math.cos(t*3+b.seed)*.08,0,.35);b.hipL.rotation.x=.25;b.hipR.rotation.x=-.1;b.torso.position.y=(b.torsoY||.75);b.head.rotation.y=Math.sin(t*.5+b.seed)*.2;
    bt.aura.material.opacity=(.14+.06*b.lv.hits)*(.8+.2*Math.sin(t*5+b.seed));bt.jets.forEach(function(f,k){f.scale.set(1,.8+.35*Math.abs(Math.sin(t*18+k)),1)});bt.rings.forEach(function(r,k){r.rotation.z+=dt*(1.2+k*.4)*(k%2?1:-1)});
    b.ring.visible=false;return}
   if(b.hrMode==='space'&&b.i!==selected&&!reduce){hrSpace(b,t,dt);return}
   if(b.wasUp){g.position.y+=(0-g.position.y)*Math.min(1,dt*1.5);g.rotation.x*=.9;g.rotation.z*=.9;if(g.position.y<.03){g.position.y=0;g.rotation.x=g.rotation.z=0;b.wasUp=false}}
   if(b.hrMode==='airlock'&&b.i!==selected&&!reduce){hrAirlock(b,t,dt);return}
   if(reduce){if(b.i===selected&&g.position.distanceTo(PITCH)>.1){g.position.copy(PITCH);g.rotation.y=0}return}
   var goal=b.target;if(!b._wp||b._gx!==goal.x||b._gz!==goal.z){b._gx=goal.x;b._gz=goal.z;b._wp=route(g.position,goal)}
   while(b._wp.length&&Math.hypot(b._wp[0].x-g.position.x,b._wp[0].z-g.position.z)<.35)b._wp.shift();
   var aimP=b._wp.length?b._wp[0]:goal,to=tmp.set(aimP.x-g.position.x,0,aimP.z-g.position.z),dd=to.length()+(b._wp.length?1:0);
   if(b.state==='walk'){if(dd<.15){b.state='idle';b.timer=(b.i===selected?999:b.craft?4+Math.random()*4:b.locked?8+Math.random()*8:1+Math.random()*(b.sleep?6:2.5));
     if(b.jeerK!=null&&b.i!==selected){var hb=hung.filter(function(h){return h.k===b.jeerK})[0];if(hb){b.jeering=hb;b.timer=3.2+Math.random()*1.5;b.el.innerHTML='<b>'+staff(b.x)[0]+'</b><span class="jeer">\u201c'+esc(hb.lines[Math.floor(Math.random()*hb.lines.length)])+'\u201d</span>';b.el.classList.add('jeering')}}
     if(b.role==='marv'&&b.visit){b.remark=true;b.timer=4;b.blow=0;var line=marvSays(b.visit),who=b.visit.hungK!=null?staff(SH[b.visit.hungK])[0]:staff(b.visit.x)[0];
      if(b.visit.state){b.visit.cower=4.2;b.visit.state='idle';b.visit.timer=Math.max(b.visit.timer,4.4)}
      if(hover<0&&cap){cap.innerHTML='<b>MARV</b> to <b>'+esc(who)+'</b>: \u201c'+esc(line)+'\u201d';b.capOn=true}}
     if(b.role==='farb'&&b.asking){b.timer=999}}
    else{var sp2=(b.i===selected?1.8:b.speed)*(b.sleep?.4:1);to.normalize();g.position.addScaledVector(to,Math.min(dd,sp2*dt));var want=Math.atan2(to.x,to.z);g.rotation.y+=angTo(g.rotation.y,want)*Math.min(1,dt*8);b.phase+=dt*sp2*5.5}}
   else{b.timer-=dt;if(b.i===selected){g.rotation.y+=angTo(g.rotation.y,0)*Math.min(1,dt*5)}
    if(b.role==='marv'&&b.remark&&b.visit){var vp=b.visit.g.position;g.rotation.y+=angTo(g.rotation.y,Math.atan2(vp.x-g.position.x,vp.z-g.position.z))*Math.min(1,dt*6)}
    if(b.role==='farb'&&b.asking){g.rotation.y+=angTo(g.rotation.y,0)*Math.min(1,dt*5)}
    if(b.jeering){var hp=b.jeering.piv.position;g.rotation.y+=angTo(g.rotation.y,Math.atan2(hp.x-g.position.x,hp.z-g.position.z))*Math.min(1,dt*6)}
 if(b.timer<=0&&b.remark){b.remark=false;if(b.capOn&&hover<0&&cap)cap.innerHTML=def;b.capOn=false}
    if(b.timer<=0){if(b.jeering){b.jeering=null;b.el.innerHTML=tagHtml(b);b.el.classList.remove('jeering')}newTarget(b);b.state='walk'}}
   // separation
   bots.forEach(function(o){if(o===b)return;var dx=g.position.x-o.g.position.x,dz=g.position.z-o.g.position.z,d2=dx*dx+dz*dz;if(d2<1.1&&d2>1e-4){var d=Math.sqrt(d2),push=(1.05-d)*dt*2;g.position.x+=dx/d*push;g.position.z+=dz/d*push}});
   var walking=b.state==='walk',sw=walking?Math.sin(b.phase):0;
   b.hipL.rotation.x=sw*.55;b.hipR.rotation.x=-sw*.55;b.shL.rotation.x=-sw*.45;b.shR.rotation.x=walking?sw*.2-.35:-.35+Math.sin(t*1.3+b.seed)*.05;
   if(b.jeering&&!walking){b.shR.rotation.x=-1.45+Math.sin(t*9+b.seed)*.12;b.shL.rotation.x=Math.sin(t*5)*.1}
   var atCore=b.craft&&!walking&&b.i!==selected;craftFx(b,atCore,t);
   if(atCore){g.rotation.y+=angTo(g.rotation.y,Math.atan2(-g.position.x,-g.position.z))*Math.min(1,dt*5);b.shL.rotation.x=-1.25+Math.sin(t*11+b.seed)*.12;b.shR.rotation.x=-1.25+Math.cos(t*12+b.seed)*.12;b.shL.rotation.z=-.15;b.shR.rotation.z=.15}
   else if(b.locked&&!walking){b.shL.rotation.x=-.9;b.shR.rotation.x=-.9;b.shL.rotation.z=.55;b.shR.rotation.z=-.55}
   else if(!b.hrMode){b.shL.rotation.z=0;b.shR.rotation.z=0}
   if(b.lockSp)b.lockSp.position.y=3.15+Math.sin(t*2+b.seed)*.06;
   if(b.dung!=null&&!walking&&b.i!==selected){g.rotation.y+=angTo(g.rotation.y,ROOMS.nba.a)*Math.min(1,dt*5);
    if(b.dung===0){b.torso.rotation.x=.45;b.shL.rotation.x=-1.5;b.shR.rotation.x=-1.5;b.shL.rotation.z=-.4;b.shR.rotation.z=.4;b.head.rotation.x=.2}
    else if(b.dung===1){b.shL.rotation.x=-2.7+Math.sin(t*9)*.15;b.shR.rotation.x=-2.7+Math.cos(t*9)*.15;b.shL.rotation.z=-.3;b.shR.rotation.z=.3;b.torso.rotation.z=Math.sin(t*8)*.06}
    else{var j=Math.sin(t*41)*.25;b.shL.rotation.set(-.3+j,0,-1.2);b.shR.rotation.set(-.3-j,0,1.2);b.torso.rotation.z=Math.sin(t*37)*.08;b.head.rotation.z=Math.sin(t*29)*.15}}
   else if(b.dung==null&&b.torso.rotation.x>.01&&!b.sleep)b.torso.rotation.x*=.8;
   smokePose(b,t,walking);
   b.torso.position.y=(b.torsoY||.75)+(walking?Math.abs(Math.sin(b.phase))*.06:Math.sin(t*1.6+b.seed)*.012);
   b.head.rotation.y=walking?0:Math.sin(t*.7+b.seed)*.35;b.torso.rotation.z=b.sleep?Math.sin(t*.6+b.seed)*.05:0;
   if(b.blink&&b.blink.length&&!b.sleep){b.bl-=dt;var sc=b.bl<0?.12:1;if(b.bl<-.13)b.bl=2.5+Math.random()*4;b.blink.forEach(function(m){m.scale.y=sc})}
   if(b.ball){if(walking){b.ball.position.y=.18+Math.abs(Math.cos(b.phase))*.62;b.ball.rotation.x+=dt*6}else{b.ball.position.y=.86+Math.sin(t*1.6+b.seed)*.012}}
   if(b.cower>0&&!walking){b.cower-=dt;var mv=marv.g.position;g.rotation.y+=angTo(g.rotation.y,Math.atan2(mv.x-g.position.x,mv.z-g.position.z))*Math.min(1,dt*6);b.head.rotation.x=.38;b.head.rotation.y=Math.sin(t*2)*.08;b.shL.rotation.x=.12;b.shR.rotation.x=.12;b.torso.rotation.x=.1}else{b.head.rotation.x=0;b.torso.rotation.x=0}
   if(b.role==='marv'&&b.whistle){var el2=b.remark&&!walking?4-b.timer:-1,blowing=el2>=0&&el2<1.4,wag=el2>=1.4;
    b.whistle.position.y+=((blowing?1.3:.66)-b.whistle.position.y)*Math.min(1,dt*10);b.whistle.position.z+=((blowing?.44:.36)-b.whistle.position.z)*Math.min(1,dt*10);
    if(blowing){b.shL.rotation.x=-2.55;b.shL.rotation.z=-.35;if(el2>.25&&b.blow<3&&el2>.25+b.blow*.3){var rg=b.rings[b.blow%3];rg.visible=true;rg.life=0;b.whistle.getWorldPosition(rg.position);var fw=new T.Vector3(0,0,1).applyQuaternion(b.g.quaternion);rg.position.addScaledVector(fw,.1);rg.quaternion.copy(b.g.quaternion);rg.dir=fw;b.blow++}}
    else if(wag){b.shL.rotation.x=-1.55;b.shL.rotation.z=Math.sin(t*14)*.28}else{b.shL.rotation.z=0}
    b.rings.forEach(function(rg){if(!rg.visible)return;rg.life+=dt;var k=rg.life/.7;if(k>=1){rg.visible=false;return}rg.scale.setScalar(1+k*3);rg.material.opacity=.9*(1-k);rg.position.addScaledVector(rg.dir,dt*.9)})}
   if(b.hrMode||b.hrFlames||b.hrBadge)hrPose(b,t,dt,walking);
   b.ring.visible=b.i===selected;if(b.ring.visible)b.ring.scale.setScalar(1+Math.sin(t*4)*.06)});
  }
 frame();
 return {board:function(){LB=leaders();lbDraw();wbDraw();fbDraw()},farb:function(on){farb.asking=!!on;roleTarget(farb);farb.state='walk'},books:function(){farb.el.innerHTML=roleTag(farb)},mail:function(n){MAILN=n;redraws.forEach(function(r){r()})},unhang:function(k){hung.forEach(function(h){if(h.k===k){h.piv.visible=false;h.el.style.display='none'}});var bt=list.querySelector('[data-k="'+k+'"]');if(bt)bt.remove();if(!hung.some(function(h){return h.piv.visible}))bots.forEach(function(b){b.jeering=null;b.jeerK=null})},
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
function kpiRefresh(){if(window.drawKpis){try{drawKpis()}catch(e){}return}var k=document.getElementById('kpis');if(!k)return;var n=k.children[2];if(n)n.querySelector('.n').textContent=P.filter(function(x){return DEC[x.id]==='yes'}).length}

// ---------------- Farb's books
function chart(b){var pts=[[0,BOOKS.bank]],bal=BOOKS.bank;b.sett.slice().sort(function(x,y){return (x.kick||x.placed)<(y.kick||y.placed)?-1:1}).forEach(function(w,i){bal+=wPL(w);pts.push([i+1,bal])});
 if(pts.length<2)return '';var W=600,H=150,mn=Math.min.apply(null,pts.map(function(p){return p[1]})),mx=Math.max.apply(null,pts.map(function(p){return p[1]}));if(mx===mn){mx+=1;mn-=1}
 var X=function(i){return 40+i*(W-60)/(pts.length-1)},Y=function(v){return 12+(mx-v)*(H-36)/(mx-mn)};
 var d=pts.map(function(p,i){return (i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)}).join(''),up=bal>=BOOKS.bank;
 return '<div class="tw"><svg viewBox="0 0 '+W+' '+H+'" class="bchart" role="img" aria-label="Bankroll after each settled bet, from '+money(BOOKS.bank)+' to '+money(bal)+'"><line x1="40" x2="'+(W-20)+'" y1="'+Y(BOOKS.bank).toFixed(1)+'" y2="'+Y(BOOKS.bank).toFixed(1)+'" stroke="var(--line)" stroke-dasharray="4 4"/><path d="'+d+'" fill="none" stroke="'+(up?'var(--turf)':'var(--bad)')+'" stroke-width="2.5"/>'+pts.map(function(p){return '<circle cx="'+X(p[0]).toFixed(1)+'" cy="'+Y(p[1]).toFixed(1)+'" r="3" fill="'+(up?'var(--turf)':'var(--bad)')+'"/>'}).join('')+'<text x="36" y="'+(Y(mx)+4).toFixed(1)+'" text-anchor="end" class="ax">'+money(mx)+'</text><text x="36" y="'+(Y(mn)+4).toFixed(1)+'" text-anchor="end" class="ax">'+money(mn)+'</text><text x="40" y="'+(H-4)+'" class="ax">start</text><text x="'+(W-20)+'" y="'+(H-4)+'" text-anchor="end" class="ax">bet '+(pts.length-1)+'</text></svg></div>'}
function farbLine(b){if(!b.ws.length)return 'Boss, the books are empty. When you actually place a bet on your app, tap I bet this on it and I\u2019ll log it.';
 var s='Boss, ';if(b.sett.length)s+='we’re '+(b.pl>=0?'up ':'down ')+money(Math.abs(b.pl))+' on '+b.sett.length+' settled bet'+(b.sett.length===1?'':'s')+' ('+b.won+'-'+b.lost+'), so the bankroll is '+money(b.bal)+'. ';else s+='nothing has settled yet. ';
 if(b.open.length)s+=money(b.exposure)+' is riding on '+b.open.length+' open bet'+(b.open.length===1?'':'s')+'.';if(b.sett.length&&b.pl>0)s+=' Keep stakes flat and bank some of it.';return s}
function drawBooks(){var el=document.getElementById('books');if(!el)return;var b=bookStats();var meta=document.getElementById('booksmeta');if(meta)meta.textContent=BOOKS.src==='account'?'Saved to your account':'Saved in this browser only';
 var h='<div class="meet" style="margin-bottom:10px"><div class="who">'+avatarC('#d4af37',true)+'<div><b class="sgt" style="margin:0">FARB</b><span class="note">Accountant</span></div></div><div class="say"><p class="quote">“'+farbLine(b)+'”</p></div></div>';
 h+='<div class="kpis kb"><div><div class="n">'+money(b.bal)+'</div><div class="l">bankroll now</div></div><div><div class="n '+(b.pl>=0?'g':'r')+'">'+money(b.pl,true)+'</div><div class="l">settled profit'+(b.roi!=null?' · '+(b.roi>=0?'+':'')+(b.roi*100).toFixed(1)+'% ROI':'')+'</div></div><div><div class="n">'+b.won+'-'+b.lost+'</div><div class="l">won-lost</div></div><div><div class="n">'+money(b.exposure)+'</div><div class="l">riding on '+b.open.length+' open bet'+(b.open.length===1?'':'s')+'</div></div></div>';
 h+=moneyBreakdown(b);h+='<h4 class="mh">Bankroll over time</h4>'+chart(b);
 if(b.ws.length){var rows=b.ws.slice().sort(function(x,y){return (y.placed||'')<(x.placed||'')?-1:1}).map(function(w){var s=wStatus(w),pl=wPL(w);
   return '<tr><td><b>'+esc(shown(w.analyst))+'</b> '+esc(tShown(w))+'<span class="note"> · '+(w.kind==='ticket'?w.legs.length+' legs':'single')+(w.kick?' · '+when(w.kick):'')+(w.custom?' · '+(w.custom===1?'your leg isn\u2019t':'your legs aren\u2019t')+' graded for you, set the result when it settles':'')+'</span></td><td>'+money(w.stake)+'</td><td>'+od(w.odds)+'</td><td>'+((w.custom||w.shadow)&&!w.manual&&s==='pending'?'<select class="wset" data-id="'+esc(w.id)+'" aria-label="Result"><option value="" selected>Open</option><option value="won">Won</option><option value="lost">Lost</option><option value="void">Void</option></select>':(s==='pending'?'Open':s.charAt(0).toUpperCase()+s.slice(1)))+'</td><td class="'+(pl>0?'pos':pl<0?'neg':'')+'">'+(s==='pending'?'open':money(pl,true))+'</td><td><button class="lnk wrm" data-id="'+esc(w.id)+'">Remove</button></td></tr>'}).join('');
  h+='<details class="ledgerd"><summary>Every bet we placed <span class="note">('+b.ws.length+')</span></summary><div class="tw"><table class="pk ledger"><thead><tr><th>Bet</th><th>Stake</th><th>Price</th><th>Result</th><th>P/L</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div></details>'}
 h+='<div class="bank"><label for="bankin">Starting bankroll $</label><input id="bankin" type="number" min="0" step="50" value="'+BOOKS.bank+'"><span class="note">Only bets you log with I bet this show up here. Results fill in from the box scores after each game. Logged one by mistake? Tap Remove on it.</span></div>';
 el.innerHTML=h;
 var bi=document.getElementById('bankin');if(bi)bi.onchange=function(){var v=Math.max(0,+bi.value||0);if(v!==BOOKS.bank)setBank(v)};
 el.querySelectorAll('.wset').forEach(function(s){s.onchange=function(){if(s.value)patchWager(s.dataset.id,{manual:s.value})}});
 el.querySelectorAll('.wrm').forEach(function(b){b.onclick=function(){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again: I didn\u2019t place this';return}dropWager(b.dataset.id)}});}

BOOKS.hooks.push(function(){drawBooks();kpiRefresh();drawLeader();if(VIEW&&VIEW.board)VIEW.board();if(VIEW&&VIEW.books)VIEW.books();if(typeof drawBoard==='function'&&document.getElementById('boardbody'))drawBoard();if(typeof drawMarv==='function')drawMarv();P.forEach(function(_,i){if(VIEW)VIEW.mark(i)})});

drawBooks();drawLeader();

// ---------------- the inbox: the staff writes to the boss
function mail(){var out=[],t0=(typeof BUILT!=='undefined'?BUILT:new Date().toISOString());
 SH.forEach(function(s,k){var st=staff(s),nm=fname(st[0]),miss=s.legs.filter(function(l){return l.r===0});
  out.push({id:'sorry-'+s.id,from:st[0],role:st[1],sp:s.sport,subj:'I’m sorry',kind:'shame',k:k,
   body:'Boss,\n\nI went '+record(s)+' on '+s.title.replace(/ \(.*\)/,'')+'. '+miss.map(function(l){return l.p+' needed '+needed(l)+' and got '+(+l.v)}).join('. ')+'.\n\nI said it would hit '+pc(s.hit)+' of the time, so it was always more likely to lose than win, but I know that is not what you want to hear from up here. I will do better next week. Please consider cutting me down.\n\n'+nm+'\n\nP.S. It is very drafty near the ceiling.'});
  var jeerer=P.filter(function(x){return x.legs.length&&!x.noprice})[k]||P[0];if(jeerer){var js=staff(jeerer),mz=miss[0];
   out.push({id:'re-'+s.id,from:js[0],role:js[1],sp:jeerer.sport||'nfl',subj:'Re: '+nm,kind:'gossip',
    body:'Boss,\n\nQuick one. '+(mz?mz.p.split(' ').slice(-1)[0]+' got '+(+mz.v)+'. ':'')+'I’m not saying '+nm+' should stay up there, but I’m not not saying it either. My ticket is on your desk whenever you’re ready.\n\n'+fname(js[0])})}});
 out.push({id:'ufc-shadow-1',from:'CAGE-1',role:'Fight desk',sp:'ufc',subj:'We\u2019re following you on UFC now',body:'Boss,\n\nYou\u2019re better at fights than our model, so the fight desk shadows you now. Log each UFC bet you place in my meeting (or tell Claude) and Vic and I will ride with it. Winners grade themselves off the results. Method and round bets you mark once in the books.\n\nCage'});
 P.forEach(function(x,i){var st=staff(x);if(x.sport==='ufc')return;
  if(x.kind==='value'&&x.legs.length)out.push({id:'pitch-'+x.id+'-'+x.legs.map(legText).join('|'),from:st[0],role:st[1],sp:x.sport||'nfl',i:i,kind:'pitch',subj:'Value singles: '+x.legs.length+' side'+(x.legs.length===1?'':'s'),
   body:'Boss,\n\nStraight bets, no parlay. Each one beats the book by +2 or more at a real DraftKings price.\n\n'+x.legs.map(function(l){return '\u2022 '+legText(l)+' '+od(l.odds)+', '+pc(l.prob)+' to win, edge '+ed(l.edge)+'. Take at '+od(l.take)+' or better.'}).join('\n')+'\n\n'+fname(st[0])});
  else if(x.kind==='td'&&x.legs.length)out.push({id:'pitch-'+x.id+'-'+x.legs.map(function(l){return l.p.split(' ').pop()}).join(''),from:st[0],role:st[1],sp:'nfl',i:i,kind:'pitch',subj:'My five anytime TDs this week',
   body:'Boss,\n\nHere are my five for the week. No prices from our feed, so each one comes with the worst price still worth taking.\n\n'+x.legs.map(function(l){return '\u2022 '+l.p+' ('+l.tm+') to score, '+pc(l.prob)+'. Take at '+od(l.take)+' or better.'+(l.flag?' '+l.flag:'')}).join('\n')+'\n\nFirst game '+when(x.kick)+'.\n\nTeddy'});
  else if(x.legs.length&&!x.noprice)out.push({id:'pitch-'+x.id,from:st[0],role:st[1],sp:x.sport||'nfl',i:i,kind:'pitch',subj:(x.ev>0?'Pitch: ':'Long shot: ')+x.legs.length+'-leg ticket, '+sub(x),
   body:pitch(x).replace(/^Boss, /,'Boss,\n\n')+'\n\nThe legs:\n'+x.legs.map(function(l){return '• '+(l.stat==='ml'||l.stat==='spread'?'':l.p+' ')+l.m+' at '+od(l.odds)+(l.est?' (est.)':'')+', '+pc(l.prob)+' to hit, edge '+ed(l.edge)}).join('\n')+'\n\nKickoff '+when(x.kick)+'.\n\n'+fname(st[0])});
  else if(!x.legs.length)out.push({id:'nothing-'+x.id,from:st[0],role:st[1],sp:x.sport||'nfl',i:i,kind:'quiet',subj:'Nothing from me today',body:'Boss,\n\n'+(x.why||'Nothing clears the +2 edge bar.')+' I’d rather send you nothing than a bad bet.\n\n'+fname(st[0])})});
 ['nba','nfl','ufc'].forEach(function(sp){var r=deptReview(sp);if(r!=null&&r<0){var lead=sp==='nba'?['HOOPS-7','Head of NBA nights']:(sp==='ufc'?['CAGE-1','Fight desk lead']:['NINA-3','Sunday night analyst']);
  out.push({id:'review-'+sp+'-'+Math.round(r*1000),from:lead[0],role:lead[1],sp:sp,kind:'review',subj:'About our numbers',body:'Boss,\n\nStraight talk. When we replayed our rules on '+((BOARD[sp].pbt.all||{}).n||'past')+' old '+SP[sp]+' bets at the real closing prices, we lost '+Math.abs(r*100).toFixed(1)+'%. Until that turns around, treat anything from the '+DEPT[sp]+' as small money or a pass.\n\n'+fname(lead[0])})}});
 try{var mr=marvRows();out.push({id:'marv-'+Object.keys(typeof STAFF!=='undefined'?STAFF:{}).map(function(k){return k+STAFF[k].n}).join(''),from:'MARV',role:'Manager',sp:'nfl',kind:'review',subj:'Performance report',color:'#2b3a67',
  body:'Boss,\n\n'+marvLine(mr).replace(/^Boss, /,'')+'\n\n'+mr.filter(function(r){return r.s.n}).map(function(r){return '\u2022 '+r.n+': '+r.s.won+'-'+r.s.lost+' on tickets, '+r.s.hit+'/'+r.s.legs+' legs. '+r.call[0]+'.'}).join('\n')+'\n\nMarv'})}catch(e){}
 try{var bs=bookStats();out.push({id:'farb-'+bs.ws.length+'-'+bs.sett.length,from:'FARB',role:'Accountant',sp:'nfl',kind:'review',subj:'The books',color:'#d4af37',body:farbLine(bs).replace(/^Boss, /,'Boss,\n\n')+'\n\nFarb'})}catch(e){}
 out.forEach(function(m){m.t=t0});return out}
var MAIL=mail(),READ=store.get('pp-read',{});
function unread(){return MAIL.filter(function(m){return !READ[m.id]}).length}
function drawInbox(){var el=document.getElementById('inbox');if(!el)return;var tm=document.getElementById('tabmail');if(tm)tm.textContent='';var cnt=document.getElementById('inboxmeta');if(cnt)cnt.textContent=unread()?unread()+' unread':'All caught up';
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
 h+='<h3 class="bh">Singles worth a yes</h3>'+(picks.length?table(picks,{approve:true,sport:cur}):'<p class="note">Nothing on this desk clears +2 against the price right now.</p>');
 if(chk.length)h+='<h3 class="bh">Check why</h3><p class="note" style="margin:0 0 6px">Big edges usually mean the model is missing something. Shrunk, flagged, size smaller or skip.</p>'+table(chk);
 if(cur==='ufc')h+='<h3 class="bh">The card</h3>'+ufcCard(b);
 else if(b.games&&b.games.length)h+='<h3 class="bh">Game lines</h3>'+table(b.games,{time:true,approve:true,sport:cur});
 if(ps.length)h+='<h3 class="bh">Pass</h3><ul class="plain">'+ps.map(function(l){return '<li>'+who(l)+' '+od(l.odds)+': '+esc(l.why||'')+'</li>'}).join('')+'</ul>';
 if(b.alts&&b.alts.length)h+='<details class="how" style="margin-top:12px"><summary>High-probability alts (70%+)</summary><p class="note">Deep alternate lines are usually priced worse than fair and work best as parlay legs. Only take them at the listed price or better.</p><ul class="plain">'+b.alts.map(function(l){return '<li>'+who(l)+vs(l)+': '+pc(l.prob)+', take at '+od(l.take)+' or better</li>'}).join('')+'</ul></details>';
 body.innerHTML=h;bindApprove(body,function(){drawBoard();if(typeof drawBooks==='function')drawBooks()})}
if(bar&&body)drawBoard();

// ---------------- model check
// ---------------- Marv, the manager
function marvRows(){var S=(typeof STAFF!=='undefined'?STAFF:{}),names={};Object.keys(S).forEach(function(k){names[k]=1});P.forEach(function(x){if(x.legs.length&&!x.noprice)names[keyOf(x)]=1});SH.forEach(function(s){names[keyOf(s)]=1});
 var mine={};Object.keys(BOOKS.w).forEach(function(k){var w=BOOKS.w[k];if(w.kind!=='ticket')return;var s=wStatus(w);if(s==='won'||s==='lost'){mine[w.analyst]=(mine[w.analyst]||0)+wPL(w)}});
 var hanging={};SH.forEach(function(s){hanging[keyOf(s)]=1});
 var rows=Object.keys(names).filter(function(n){return n.indexOf('TEMP')!==0}).map(function(n){var s=S[n]||{n:0,won:0,lost:0,legs:0,hit:0,exp:0,flat:0,expt:0};var call;
  if(hanging[n])call=['Hanging from the ceiling','tough'];else if(!s.n)call=['No graded tickets yet','mid'];else if(s.sg)call=s.flat>0?['Beating the price','soft']:(s.hit<s.exp-1?['Losing more sides than the numbers said','tough']:['About what the numbers said','mid']);else if(s.td)call=s.hit>=s.exp?['Finding the end zone','soft']:(s.hit<s.exp-1?['Fewer TDs than the numbers said','tough']:['About what the numbers said','mid']);else if(s.won&&s.flat>0)call=['Making us money','soft'];else if(s.legs&&s.hit<s.exp-1)call=['Missing more legs than the numbers said','tough'];else call=['About what the numbers said','mid'];
  var note=!s.n?'':s.sg?(s.hit+' of '+s.legs+' sides won, expected '+s.exp.toFixed(1)+'. $10 flat on each: '+money0(s.flat)+'.'):s.td?(s.hit+' of '+s.legs+' picks scored, expected '+s.exp.toFixed(1)+'. Judged as singles, so no ticket record.'):(s.hit+' of '+s.legs+' legs hit, expected '+s.exp.toFixed(1)+'. '+(s.won?s.won+' ticket'+(s.won===1?'':'s')+' cashed.':'No ticket has cashed yet; the numbers expected '+s.expt.toFixed(2)+'.'));
  return {n:n,s:s,call:call,note:note,mine:mine[n]}});
 rows.sort(function(a,b){return (b.s.flat-a.s.flat)||((b.s.hit-b.s.exp)-(a.s.hit-a.s.exp))||(b.s.n-a.s.n)});return rows}
function marvLine(rows){var g=rows.filter(function(r){return r.s.n});if(!g.length)return 'Boss, nobody has a graded ticket yet. I’ll have numbers after the first slate settles.';
 var t=g.reduce(function(a,r){return {n:a.n+r.s.n,w:a.w+r.s.won,h:a.h+r.s.hit,l:a.l+r.s.legs,e:a.e+r.s.exp,f:a.f+r.s.flat}},{n:0,w:0,h:0,l:0,e:0,f:0});
 var best=g[0],worst=g[g.length-1];
 return 'Boss, the staff is '+t.w+' for '+t.n+' on tickets and '+t.h+' for '+t.l+' on legs, against '+t.e.toFixed(1)+' legs the numbers expected. At a flat $10 a ticket we’d be '+(t.f>=0?'up ':'down ')+money(Math.abs(t.f))+'. '+(best!==worst&&best.s.flat!==worst.s.flat?fname(shown(best.n))+' is leading; '+fname(shown(worst.n))+' is last.':(best!==worst?'Closest to the numbers: '+fname(shown(best.n))+'. Furthest: '+fname(shown(worst.n))+'.':''))+' Parlays this long lose most weeks even when the reads are right, so I grade the legs as much as the tickets.'}
function marvTable(rows){return '<div class="tw"><table class="pk"><thead><tr><th>Analyst</th><th>Tickets</th><th>Legs hit</th><th>Flat $10</th><th>Your P/L</th></tr></thead><tbody>'+rows.map(function(r){var s=r.s;
  return '<tr><td><b>'+esc(shown(r.n))+'</b> <span class="mu '+r.call[1]+'">'+r.call[0]+'</span></td><td>'+(s.n&&!s.td&&!s.sg?s.won+'-'+s.lost:'—')+'</td><td>'+(s.legs?s.hit+'/'+s.legs+' <span class="note">exp '+s.exp.toFixed(1)+'</span>':'—')+'</td><td class="'+(s.flat>0?'pos':s.flat<0?'neg':'')+'">'+(s.n?money(s.flat,true):'—')+'</td><td class="'+(r.mine>0?'pos':r.mine<0?'neg':'')+'">'+(r.mine!=null?money(r.mine,true):'—')+'</td></tr>'+(r.note?'<tr class="why"><td colspan="5">'+esc(r.note)+'</td></tr>':'')}).join('')+'</tbody></table></div>'}
function marvCard(){var rows=marvRows();return '<div class="meet"><div class="who">'+avatarC('#2b3a67',false)+'<div><b class="sgt" style="margin:0">MARV</b><span class="note">Manager</span></div></div><div class="say"><p class="quote">“'+esc(marvLine(rows))+'”</p></div></div>'+marvTable(rows)+'<p class="note">Flat $10 is what every ticket would have made at a flat $10, whether you bet it or not. Your P/L comes from Farb’s books.</p>'}
function marvMeet(){showTab('office');if(VIEW&&VIEW.select)VIEW.select(-1);det.innerHTML='<h3 class="bh">Marv’s performance report</h3>'+marvCard();try{det.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}}
function hrMeet(){if(VIEW&&VIEW.select)VIEW.select(-1);var H=(typeof window.__hrState==='function')?window.__hrState():{},keys=Object.keys(H),rw=keys.filter(function(k){return H[k].reward}),pn=keys.filter(function(k){return H[k].punish});
 function row(k,s2,cls){return '<li><b>'+esc(shown(k))+'</b> <span class="lockd '+cls+'">'+esc(s2.label)+'</span><br><span class="note">'+esc(s2.why)+'</span></li>'}
 var h='<div class="meet"><div class="who">'+avatarC('#6b4fd8',false)+'<div><b class="sgt" style="margin:0">HR</b><span class="note">Human Resources</span></div></div><div class="say"><p class="quote">\u201cI appraise everyone from their record since Dec 22 and from the money you actually made or lost on them. Good work gets rewarded where everyone can see it. So does bad work.\u201d</p></div></div>';
 h+='<h3 class="bh">Appraisals</h3>'+(rw.length?'<ul class="plain hrl">'+rw.map(function(k){return row(k,H[k].reward,'yes')}).join('')+'</ul>':'<p class="note">Nobody has earned one yet.</p>');
 h+='<h3 class="bh">Discipline</h3>'+(pn.length?'<ul class="plain hrl">'+pn.map(function(k){return row(k,H[k].punish,'no')}).join('')+'</ul>':'<p class="note">Nobody is in trouble right now.</p>');
 if(typeof SHAME!=='undefined'&&SHAME.length)h+='<p class="note">Also hanging over the core: '+SHAME.map(function(s){return esc(staff(s)[0])+' ('+esc(record(s))+')'}).join(', ')+'.</p>';
 h+='<details class="hrhow"><summary>How HR decides</summary><ul class="plain">'+
  '<li><b>Crowns:</b> every analyst HR rewards gets a gold crown. Employee of the Week gets the big one with jewels.</li>'+
  '<li><b>Employee of the Week:</b> top of the leaderboard. Gets the gold aura, the cape and a trophy over his head.</li>'+
  '<li><b>Raise:</b> made you money on bets you actually placed. Wears a gold $ badge.</li>'+
  '<li><b>Hot streak:</b> hit 2 or more parlays in a row. Walks around with flames at his feet.</li>'+
  '<li><b>Gold star:</b> hit at least one more leg than the numbers expected, over 4 or more legs.</li>'+
  '<li><b>Written up:</b> his last parlay missed 2 or more legs. Pink slip on his chest, head down.</li>'+
  '<li><b>Dunce corner:</b> 1.5 or more legs short of what the numbers expected. Dunce cap, nose in the corner of his room.</li>'+
  '<li><b>Coffee duty:</b> lost you money on bets you placed. Carries a tray between the coffee machine and Marv and Farb.</li>'+
  '<li><b>Airlock timeout:</b> lost 3 parlays in a row. Floats outside the station in a bubble on a tether until one hits.</li>'+
  '<li><b>Frozen in space:</b> lost 4 or more in a row, or hit 2.5 or more legs fewer than the numbers said over 8 or more legs. HR throws him out the airlock with no suit. He freezes solid in a block of ice and drifts around the station until a parlay hits.</li>'+
  '<li><b>Hanging over the core:</b> the worst record on the staff, picked each week.</li></ul><p class="note">Each analyst gets at most one reward and one punishment, the strongest that applies. It all updates when results come in or you log a bet.</p></details>';
 det.innerHTML=h}
function farbMeet(){showTab('office');if(VIEW&&VIEW.select)VIEW.select(-1);var b=bookStats();det.innerHTML='<div class="meet"><div class="who">'+avatarC('#d4af37',true)+'<div><b class="sgt" style="margin:0">FARB</b><span class="note">Accountant</span></div></div><div class="say"><p class="quote">“'+farbLine(b)+'”</p></div></div><p><button class="act clr" id="tobooks">Open the books</button></p>';var t=document.getElementById('tobooks');if(t)t.onclick=function(){try{closeSheet()}catch(_){}showTab('metrics',true);setTimeout(function(){var e=document.getElementById('booksh')||document.getElementById('books');if(e)try{e.scrollIntoView({behavior:'smooth',block:'start'})}catch(_){e.scrollIntoView()}},80)}}
function drawMarv(){var el=document.getElementById('marv');if(el)el.innerHTML=marvCard()}
drawMarv();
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
// ---------------- the big refresh button: starts the "Parlay Pal refresh" task through Claude Code Remote, which rebuilds the data and updates this page
var REFRESH_TASK='trig_01B3p3NZCvGtLCCxpMjwQTrw';
(function(){var btn=document.getElementById('refresh'),st=document.getElementById('refreshst');if(!btn||!st)return;
 var built=typeof BUILT!=='undefined'?Date.parse(BUILT):0;
 function getT(){try{return +localStorage.getItem('pp-refresh')||0}catch(e){return 0}}
 function setT(v){try{if(v)localStorage.setItem('pp-refresh',String(v));else localStorage.removeItem('pp-refresh')}catch(e){}}
 function hm(t){return new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})}
 function idle(msg){btn.disabled=false;btn.textContent='Refresh all data';st.textContent=msg||('Data from '+(built?hm(built)+' ET':'the last build')+'.')}
 function show(){var t=getT();
  if(t&&built>t){setT(0);idle('Fresh data loaded at '+hm(built)+' ET.');return}
  if(t&&Date.now()-t<15*60e3){btn.disabled=true;btn.textContent='Refreshing\u2026';st.textContent='Started at '+hm(t)+'. New lines usually land in 5 to 8 minutes, and this page updates itself.';return}
  if(t){setT(0);idle('That refresh didn\u2019t come back in 15 minutes. Try again.');return}
  idle()}
 show();setInterval(show,30000);
 btn.onclick=function(){if(btn.disabled)return;btn.disabled=true;btn.textContent='Starting\u2026';st.textContent='';
  var u=window.claude&&typeof claude.use==='function'?claude.use('mcp'):Promise.resolve(null);
  u.then(function(mcp){if(!mcp)throw {code:'unavailable'};return mcp.callTool('Claude Code Remote','fire_trigger',{trigger_id:REFRESH_TASK})})
   .then(function(){setT(Date.now());show()})
   .catch(function(e){var c=e&&e.code;
    idle(c==='unavailable'?'Refresh works when this page is open in Claude. Open it there and try again.':
     c==='not_granted'||c==='permission_denied'||c==='denied'?'Refresh needs your OK to use Claude Code Remote. Tap the button again and choose Allow.':
     c==='server_not_connected'||c==='needs_reauth'?'Claude Code Remote isn\u2019t connected for you right now. Reconnect it in Claude settings, then try again.':
     c==='blocked_by_policy'?'Your account doesn\u2019t allow pages to start scheduled tasks, so refresh can\u2019t run from here.':
     'Couldn\u2019t start the refresh'+(e&&e.message?': '+String(e.message).slice(0,140):'.')+' Try again in a minute.')})}})();
// ---------------- Metrics: who is making you money (only bets you placed), and a spreadsheet of every bot's parlays and legs
var TRACK_FROM='2026-12-22';
function spn(k){return ({nfl:'NFL',nba:'NBA',ufc:'UFC',cfb:'College'})[k]||'Other'}
function roiTxt(pl,risk){return risk?(pl>=0?'+':'')+(pl/risk*100).toFixed(0)+'%':'\u2014'}
function m0(v){return v?money0(v).replace('.00',''):'$0'}
function plCell(v){return '<td class="num '+(v>0?'pos':v<0?'neg':'')+'">'+m0(v)+'</td>'}
function betType(w){return w.shadow?'Your own UFC picks':(w.legs&&w.legs.length>1)?'Parlays':'Straight bets'}
function moneyBoard(b){var ws=b.ws,g={};
 ws.forEach(function(w){var k=w.shadow?'_mine':w.analyst;var r=g[k]||(g[k]={k:k,n:0,won:0,lost:0,open:0,risk:0,pl:0,ty:{}});var s=wStatus(w),t=betType(w),ty=r.ty[t]||(r.ty[t]={n:0,won:0,pl:0});
  if(s==='pending'){r.open++;return}r.n++;r.risk+=w.stake;r.pl+=wPL(w);ty.n++;ty.pl+=wPL(w);if(s==='won'){r.won++;ty.won++}else if(s==='lost')r.lost++});
 var rows=Object.keys(g).map(function(k){return g[k]}).sort(function(a,c){return (c.pl-a.pl)||(c.won-a.won)});
 if(!rows.length)return '<p class="note">No bets placed yet. Tap a card on Picks and place one to start the scoreboard.</p>';
 return '<h4 class="mh">Who\u2019s making you money</h4><ol class="earners">'+rows.map(function(r,i){var nm=r.k==='_mine'?'You':shown(r.k);
   var what=Object.keys(r.ty).map(function(t){var y=r.ty[t];return y.n+' '+(t==='Parlays'?(y.n>1?'parlays':'parlay'):t==='Straight bets'?(y.n>1?'straight bets':'straight bet'):'own picks')+', '+y.won+' won: <b class="'+(y.pl>0?'pos':y.pl<0?'neg':'')+'">'+m0(y.pl)+'</b>'}).join(' \u00b7 ');
   return '<li class="earner'+(i===0&&r.pl>0?' top':'')+'">'+(r.k==='_mine'?'<span class="pbadge" style="background:#d9a21b;color:#111">ME</span>':badge(r.k))+'<div class="e-who"><b>'+esc(nm)+(i===0&&r.pl>0?' <span class="topchip">Top earner</span>':'')+'</b><span>'+(r.n?r.won+'-'+r.lost+' on '+money(r.risk)+' bet':'')+(r.open?(r.n?' \u00b7 ':'')+r.open+' still open':'')+'</span>'+(what?'<span class="e-what">'+what+'</span>':'')+'</div><div class="e-pl '+(r.pl>0?'pos':r.pl<0?'neg':'')+'">'+m0(r.pl)+'<small>'+(r.risk?roiTxt(r.pl,r.risk)+' return':'')+'</small></div></li>'}).join('')+'</ol>'}
function moneyBreakdown(b){if(!b.sett.length)return '';
 function group(keyf){var g={};b.sett.forEach(function(w){var k=keyf(w);var r=g[k]||(g[k]={k:k,n:0,won:0,risk:0,pl:0});r.n++;if(wStatus(w)==='won')r.won++;r.risk+=w.stake;r.pl+=wPL(w)});return Object.keys(g).map(function(k){return g[k]}).sort(function(a,c){return c.pl-a.pl})}
 function tbl(title,first,rows){return '<div><h4 class="mh">'+title+'</h4><div class="tw"><table class="pk mt"><thead><tr><th>'+first+'</th><th class="num">Won-lost</th><th class="num">Profit</th><th class="num">Return</th></tr></thead><tbody>'+rows.map(function(r){return '<tr><td>'+esc(r.k)+'</td><td class="num">'+r.won+'-'+(r.n-r.won)+'</td>'+plCell(r.pl)+'<td class="num">'+roiTxt(r.pl,r.risk)+'</td></tr>'}).join('')+'</tbody></table></div></div>'}
 return moneyBoard(b)+'<div class="mgrid">'+tbl('By kind of bet','Kind',group(betType))+tbl('By sport','Sport',group(function(w){return spn(w.sport)}))+'</div>'}
// every ticket the bots pitched since tracking restarted, flattened into spreadsheet rows
function botRows(){var P2=[],L2=[],mine=Object.keys(BOOKS.w).map(function(k){return BOOKS.w[k]});
 if(typeof BOTHIST!=='undefined')Object.keys(BOTHIST).forEach(function(nm){BOTHIST[nm].forEach(function(x){if((x.d||'')<TRACK_FROM)return;
  var st=x.r||(Date.parse(x.d)<Date.now()?'live':'pending'),hit=x.legs.filter(function(l){return l.r===1}).length,ws=mine.filter(function(w){return w.ref===x.id||(w.ref&&w.ref.indexOf(x.id+'~')===0)}),you=ws.reduce(function(a,w){return a+wPL(w)},0),ys=ws.reduce(function(a,w){return a+w.stake},0);
  var kind=x.k==='value'?'Straight':x.k==='td'?'TD parlay':x.k==='family'?'Long shot':'Parlay';
  if(x.k!=='value')P2.push({d:x.d,bot:shown(nm),n:nm,s:spn(x.s),t:x.t,kind:kind,legs:x.legs.length,hit:hit,ch:x.h,am:x.am,res:st,flat:x.r==='won'&&x.am?10*payout(x.am):x.r==='lost'?-10:0,ys:ys,you:you});
  x.legs.forEach(function(l){var lr=l.r===1?'won':l.r===0?'lost':st==='live'||st==='won'||st==='lost'?'live':'pending';L2.push({d:x.d,bot:shown(nm),n:nm,s:spn(x.s),kind:kind,p:l.p||'',bet:plainLeg({p:l.p,m:l.m,stat:l.st}).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&'),o:l.o,ch:l.pr,res:lr,v:l.v,flat:x.k==='value'?(l.r===1?10*payout(l.o||-110):l.r===0?-10:0):null,pres:x.k==='value'?'':st})})})});
 return {par:P2,leg:L2}}
var SHEET={view:'par',bot:'',sport:'',res:'',sort:'d',dir:-1};
function sheetCols(v){return v==='par'?[['d','Date'],['bot','Bot'],['s','Sport'],['t','Ticket'],['legs','Legs'],['hit','Legs hit'],['ch','Chance'],['am','Price'],['res','Result'],['flat','$10 bet'],['you','You']]:
 [['d','Date'],['bot','Bot'],['s','Sport'],['kind','Type'],['bet','Leg'],['o','Price'],['ch','Chance'],['res','Result'],['v','Actual'],['pres','Parlay']]}
function cellTxt(k,r){var v=r[k];if(k==='d')return hDay(v).replace(/^\w+, /,'');if(k==='ch')return v?Math.round(v*100)+'%':'';if(k==='am'||k==='o')return v!=null?od(v):'';if(k==='hit')return r.res==='pending'?'':v+' of '+r.legs;
 if(k==='flat')return r.res==='won'||r.res==='lost'||v?m0(v):'';if(k==='you')return r.ys?m0(v)+' on '+money(r.ys):'';if(k==='res'||k==='pres')return v?({won:'Won',lost:'Lost',live:'Live',pending:'Upcoming',void:'Void'})[v]||v:'';if(k==='v')return v!=null?String(v):'';return v==null?'':String(v)}
function drawRecord(){var el=document.getElementById('record');if(!el)return;var R=botRows(),rows=SHEET.view==='par'?R.par:R.leg,all=rows;
 rows=rows.filter(function(r){return (!SHEET.bot||r.n===SHEET.bot)&&(!SHEET.sport||r.s===SHEET.sport)&&(!SHEET.res||(SHEET.res==='open'?(r.res==='pending'||r.res==='live'):r.res===SHEET.res))});
 var k=SHEET.sort;rows.sort(function(a,b){var x=a[k],y=b[k];if(x==null)x='';if(y==null)y='';return (x<y?-1:x>y?1:0)*SHEET.dir});
 var gp=R.par.filter(function(r){return r.res==='won'||r.res==='lost'}),gw=gp.filter(function(r){return r.res==='won'}).length,ge=gp.reduce(function(a,r){return a+(r.ch||0)},0),gl=R.leg.filter(function(r){return r.res==='won'||r.res==='lost'}),glw=gl.filter(function(r){return r.res==='won'}).length,gf=gp.reduce(function(a,r){return a+r.flat},0);
 var bots={},sports={};all.forEach(function(r){bots[r.n]=r.bot;sports[r.s]=1});
 var h='<div class="kpis kb"><div><div class="n">'+gw+' of '+gp.length+'</div><div class="l">parlays hit since Dec 22'+(gp.length?' (expected '+ge.toFixed(1)+')':'')+'</div></div><div><div class="n">'+glw+' of '+gl.length+'</div><div class="l">legs hit</div></div><div><div class="n '+(gf>=0?'g':'r')+'">'+m0(gf)+'</div><div class="l">if you\u2019d put $10 on every parlay</div></div><div><div class="n">'+R.par.filter(function(r){return r.res==='pending'||r.res==='live'}).length+'</div><div class="l">parlays still to play</div></div></div>';
 h+='<div class="sheetbar"><div class="seg" role="tablist"><button data-v="par" class="'+(SHEET.view==='par'?'on':'')+'">Parlays ('+R.par.length+')</button><button data-v="leg" class="'+(SHEET.view==='leg'?'on':'')+'">Every leg ('+R.leg.length+')</button></div>'+
  '<label>Bot <select data-f="bot"><option value="">All bots</option>'+Object.keys(bots).sort(function(a,b){return bots[a]<bots[b]?-1:1}).map(function(n){return '<option value="'+esc(n)+'"'+(SHEET.bot===n?' selected':'')+'>'+esc(bots[n])+'</option>'}).join('')+'</select></label>'+
  '<label>Sport <select data-f="sport"><option value="">All</option>'+Object.keys(sports).sort().map(function(s){return '<option'+(SHEET.sport===s?' selected':'')+'>'+esc(s)+'</option>'}).join('')+'</select></label>'+
  '<label>Result <select data-f="res">'+[['','All'],['won','Won'],['lost','Lost'],['open','Not played yet']].map(function(o){return '<option value="'+o[0]+'"'+(SHEET.res===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
  '<button class="csv" type="button">Download CSV</button></div>';
 var cols=sheetCols(SHEET.view);
 if(!rows.length)h+='<p class="note sheetempty">'+(all.length?'Nothing matches those filters.':'Tracking started Dec 22. Rows fill in as the bots pitch and the games finish, every time the page refreshes.')+'</p>';
 else h+='<div class="sheetwrap"><table class="bsheet"><thead><tr>'+cols.map(function(c){return '<th data-k="'+c[0]+'" class="'+(SHEET.sort===c[0]?'sorted':'')+'">'+c[1]+(SHEET.sort===c[0]?(SHEET.dir>0?' \u25b2':' \u25bc'):'')+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr class="r-'+r.res+'">'+cols.map(function(c){var t=cellTxt(c[0],r),cls=(c[0]==='res'||c[0]==='pres')?'res '+(r[c[0]]||''):(c[0]==='flat'||c[0]==='you')?(r[c[0]]>0?'pos':r[c[0]]<0?'neg':''):'';return '<td class="'+cls+'">'+(c[0]==='bot'?'<button class="lnk hbtn" data-n="'+esc(r.n)+'">'+esc(t)+'</button>':esc(t))+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>';
 h+='<p class="note">Every parlay and leg the bots pitched since Dec 22, bet or not. Older tickets are archived. "$10 bet" is what a $10 bet would have made at the pitched price. "You" is what you actually made when you bet it. Tap a column to sort, or a bot to see its history.</p>';
 el.innerHTML=h;
 el.querySelectorAll('.seg button').forEach(function(b){b.onclick=function(){SHEET.view=b.dataset.v;SHEET.sort='d';SHEET.dir=-1;drawRecord()}});
 el.querySelectorAll('select[data-f]').forEach(function(s){s.onchange=function(){SHEET[s.dataset.f]=s.value;drawRecord()}});
 el.querySelectorAll('th[data-k]').forEach(function(th){th.onclick=function(){var k2=th.dataset.k;if(SHEET.sort===k2)SHEET.dir=-SHEET.dir;else{SHEET.sort=k2;SHEET.dir=k2==='d'?-1:1}drawRecord()}});
 el.querySelectorAll('.hbtn').forEach(function(b){b.onclick=function(){openHist(b.dataset.n)}});
 var cb=el.querySelector('.csv');if(cb)cb.onclick=function(){var q=function(t){t=String(t==null?'':t);return /[",\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
  var csv=[cols.map(function(c){return c[1]}).join(',')].concat(rows.map(function(r){return cols.map(function(c){return q(c[0]==='d'?(r.d||'').slice(0,10):cellTxt(c[0],r))}).join(',')})).join('\n');
  var fn='parlay-pal-'+(SHEET.view==='par'?'parlays':'legs')+'-'+new Date().toISOString().slice(0,10)+'.csv';
  var u=window.claude&&typeof claude.use==='function'?claude.use('downloads'):Promise.resolve(null);
  u.then(function(d){if(!d)throw {code:'unavailable'};return d.save({filename:fn,data:csv})}).catch(function(e){if(e&&e.code==='cancelled')return;cb.textContent=e&&e.code==='unavailable'?'Download works in the Claude app':'Couldn\u2019t save, try again'})}}
BOOKS.hooks.push(drawRecord);drawRecord();
// ---------------------------------------------------------------- the Matrix
var MXS={tab:'props',sp:'nfl'};var MX_NBA=false;
function drawMatrix(){var el=document.getElementById('matrix');if(!el)return;var X=(typeof MATRIX!=='undefined'&&MATRIX)||{};
 var meta=document.getElementById('matrixmeta');if(meta&&X.built)meta.textContent='Updated '+when(X.built);
 if(!X.built){el.innerHTML='<p class="mxnote">The Matrix fills in on the next refresh.</p>';return}
 var tabs=[['props','Props'],['teams','Teams'],['inj','Injuries + news'],['hits','What hits'],['books','Books']];
 var h='<div class="mxbar"><div class="seg" role="group" aria-label="Matrix view">'+tabs.map(function(t){return '<button data-t="'+t[0]+'" class="'+(MXS.tab===t[0]?'on':'')+'">'+t[1]+'</button>'}).join('')+'</div>';
 if(MX_NBA&&MXS.tab!=='hits')h+='<div class="seg" role="group" aria-label="League">'+[['nfl','NFL'],['nba','NBA']].map(function(t){return '<button data-s="'+t[0]+'" class="'+(MXS.sp===t[0]?'on':'')+'">'+t[1]+'</button>'}).join('')+'</div>';
 h+='</div>';var sp=MXS.sp;
 function tbl(head,rows){return '<div class="tw"><table class="bsheet"><thead><tr>'+head.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'}
 function fr(a){return a&&a[1]?a[0]+'/'+a[1]:'—'}
 if(MXS.tab==='props'){var R=(X.props||{})[sp]||[];
  h+='<p class="mxnote">Every prop on the board, sorted by how often the player cleared this line in his last 10. Chance is the bots\u2019 blended number after the Matrix adjusts it. Edge is that chance minus the breakeven of the price.</p>';
  h+=R.length?tbl(['Pick','Price','Last 10','Last 5','Vs opp','Def rank','Chance','Edge'],R.map(function(r){var e=r.edge;return '<tr><td>'+esc(r.p)+' <span class="muted">'+esc(r.m)+'</span>'+(r.inj?' <span class="mxrisk">'+esc(r.inj)+'</span>':'')+(r.news?' <span class="muted" title="'+esc(r.news)+'">· in the news</span>':'')+'</td><td>'+od(r.odds)+'</td><td>'+fr(r.l10)+'</td><td>'+fr(r.l5)+'</td><td>'+fr(r.vs)+'</td><td>'+(r.drk?r.drk+' of '+r.dn:'—')+'</td><td>'+pc(r.prob)+'</td><td>'+(e==null?'—':(e>0?'+':'')+(e*100).toFixed(1))+'</td></tr>'})):'<p class="mxnote">No props on the board for this league right now.</p>'}
 else if(MXS.tab==='teams'){var T2=((X.teams||{})[sp]||[]).slice();
  h+='<p class="mxnote">Against the spread this season using the closing line ESPN carried. Margin is how many points a team beats the spread by on average; a negative number means they fall short.</p>';
  h+=T2.length?tbl(['Team','Record','ATS','Cover %','Over/under','Margin vs spread','Last 5 ATS'],T2.map(function(r){return '<tr><td>'+esc(r.tm)+'</td><td>'+r.su.join('-')+'</td><td>'+r.ats.join('-')+'</td><td>'+(r.cov==null?'—':Math.round(r.cov*100)+'%')+'</td><td>'+r.ou.join('-')+'</td><td>'+(r.mvs>0?'+':'')+r.mvs+'</td><td>'+esc(r.last||'')+'</td></tr>'})):'<p class="mxnote">No team records yet.</p>'}
 else if(MXS.tab==='inj'){var I=(X.inj||{})[sp]||{},N=(X.news||{})[sp]||[];
  h+='<p class="mxnote">Players listed Out or Doubtful, by team, and the last three days of league news. A leg whose player shows up in injury news is held out of parlays until the status is clear.</p><div class="mxgrid"><div class="mxcard"><h4>Out or doubtful</h4>'+(Object.keys(I).length?'<ul>'+Object.keys(I).sort().map(function(k){return '<li><b>'+esc(k)+'</b>: '+I[k].map(esc).join(', ')+'</li>'}).join('')+'</ul>':'<p class="mxnote">Nobody of note listed.</p>')+'</div>';
  h+='<div class="mxcard"><h4>News</h4>'+(N.length?'<ul>'+N.map(function(a){var t=esc(a.h);if(a.url&&/^https:\/\//.test(a.url))t='<a href="'+esc(a.url)+'" target="_blank" rel="noopener">'+t+'</a>';return '<li>'+(a.risk?'<span class="mxrisk">Injury</span> ':'')+t+' <span class="muted">'+when(a.t)+'</span></li>'}).join('')+'</ul>':'<p class="mxnote">No recent headlines.</p>')+'</div></div>'}
 else if(MXS.tab==='hits'){var W=X.hits||{};
  function hrows(a,ex,nm){return (a||[]).map(function(r){var d=r.exp!=null?r.rate-r.exp:null;return '<tr><td>'+esc(nm?shown(r.k):r.k)+'</td><td>'+r.hit+'/'+r.n+'</td><td>'+Math.round(r.rate*100)+'%</td>'+(ex?'<td>'+(r.exp!=null?Math.round(r.exp*100)+'%':'—')+'</td><td>'+(d==null?'—':(d>0?'+':'')+Math.round(d*100))+'</td>':'')+'</tr>'})}
  h+='<p class="mxnote">Every graded leg and parlay the bots have ever made, archive included ('+(W.n||0)+' legs). Expected is what the bots said the chance was. A type that keeps beating its expected number gets nudged up in the model, one that keeps missing gets nudged down.</p>';
  h+='<div class="mxgrid"><div><h3 class="bh">By prop type</h3>'+tbl(['Type','Hit','Rate','Expected','Diff'],hrows(W.type,1))+'</div><div><h3 class="bh">By bot</h3>'+tbl(['Bot','Hit','Rate','Expected','Diff'],hrows(W.bot,1,1))+'</div>';
  h+='<div><h3 class="bh">Parlays by size</h3>'+tbl(['Legs','Won','Rate'],hrows(W.size,0))+'</div><div><h3 class="bh">Matrix adjustments now in the model</h3>'+((X.cal||[]).length?tbl(['Bet type','Adjustment'],X.cal.filter(function(c){return Math.abs(c.f-1)>=.005}).map(function(c){var p=Math.round((c.f-1)*100);return '<tr><td>'+esc(c.k.replace(/ other$/,'').replace(/^ml\b/,'moneyline').replace(/^pra\b/,'pts+reb+ast').replace(/^reb\b/,'rebounds').replace(/^ast\b/,'assists').replace(/^pts\b/,'points'))+'</td><td>'+(p>0?'+':'\u2212')+Math.abs(p)+'% to the chance</td></tr>'})):'<p class="mxnote">Not enough graded legs yet.</p>')+'</div></div>'}
 else if(MXS.tab==='books'){var B=X.books||{};
  if(!B.key)h+='<p class="mxnote">Only DraftKings lines (through ESPN) are coming in right now. To pull every US book on each refresh, add an <b>ODDS_API_KEY</b> secret to the GitHub repo (Settings, Secrets and variables, Actions) with a key from the-odds-api.com. You have to add the key yourself.</p>';
  else{var G=B[sp]||[];h+='<p class="mxnote">Best available price per side across every book The Odds API carries, so you know where to place the bet.</p>';
   h+=G.length?tbl(['Game','Away ML','Home ML','Away spread','Home spread','Over','Under','Books'],G.map(function(g){var b=g.best||{};function c(k){var v=b[k];return v?(v[1]!=null&&k.indexOf('ml')<0?v[1]+' ':'')+od(v[0])+' <span class="muted">'+esc(v[2]||'')+'</span>':'—'}
    return '<tr><td>'+esc(g.away)+' at '+esc(g.home)+' <span class="muted">'+when(g.kick)+'</span></td><td>'+c('mla')+'</td><td>'+c('mlh')+'</td><td>'+c('spa')+'</td><td>'+c('sph')+'</td><td>'+c('toto')+'</td><td>'+c('totu')+'</td><td>'+(g.books||[]).length+'</td></tr>'})):'<p class="mxnote">No games priced right now.</p>'}}
 el.innerHTML=h;
 el.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){MXS.tab=b.dataset.t;drawMatrix()}});
 el.querySelectorAll('[data-s]').forEach(function(b){b.onclick=function(){MXS.sp=b.dataset.s;drawMatrix()}});
}
try{drawMatrix()}catch(e){console.error(e)}
window.openMatrix=function(){showTab('metrics',true);var s=document.getElementById('matrixsec');if(s)setTimeout(function(){s.scrollIntoView({behavior:'smooth',block:'start'})},60)};

// ---------------- the Picks home: sport, then slate, then one plain card per bet
var DIVS=[['nfl','NFL'],['ufc','UFC'],['cfb','College football']];
function plainLeg(l){var m=String(l.m||''),p=l.p||'';
 if(l.stat==='ml')return esc(p)+' to win the game';
 if(l.stat==='spread'){var n=parseFloat(m.replace(/^[A-Z]{2,4}\s*/,''));if(isNaN(n))return esc(m);return n<0?esc(p)+' wins by '+Math.ceil(-n)+' or more <span class="note">('+esc(m)+')</span>':esc(p)+' wins, or loses by '+Math.floor(n)+' or less <span class="note">('+esc(m)+')</span>'}
 var t=m.replace(/^Over /,'over ').replace(/^Under /,'under ');
 [[/pts \+ reb \+ ast/,'points + rebounds + assists'],[/pass \+ rush yds/,'passing + rushing yards'],[/rush \+ rec yds/,'rushing + receiving yards'],[/rec yds/,'receiving yards'],[/rush yds/,'rushing yards'],[/pass yds/,'passing yards'],[/pass TDs?/,'passing TDs'],[/rush att/,'carries'],[/\brec\b/,'catches'],[/\bpts\b/,'points'],[/\breb\b/,'rebounds'],[/\bast\b/,'assists'],[/threes/,'3-pointers made'],[/Anytime TD/i,'scores a touchdown']].forEach(function(r){t=t.replace(r[0],r[1])});
 return '<b>'+esc(p)+'</b> '+esc(t)}
function oneIn(p){if(!p)return '';if(p>=.5)return 'about '+Math.round(p*10)+' in 10';var n=1/p;return 'about 1 in '+(n<10?(Math.round(n*2)/2).toString().replace('.5','\u00bd'):Math.round(n))}
function slateOf(x){var s=x.sport||'nfl',t=x.title||'';
 if(x.kind==='value')return ['zz','Straight bets','One team or fighter at a time, no parlay'];
 if(s==='nfl'){if(x.kind==='td'||x.kind==='family')return ['zy','Weekly specials','Teddy and Pops, one ticket each for the whole week'];
  var sl=/Thursday/.test(t)?'Thursday night':/Friday/.test(t)?'Friday':/Saturday/.test(t)?'Saturday':/1 PM/.test(t)?'Sunday early games':/4 PM/.test(t)?'Sunday late games':/Sunday Night/.test(t)?'Sunday night':/Monday/.test(t)?'Monday night':'This week';return [x.kick||'',sl,'']}
 if(s==='nba'){var dk=x.kick?new Date(x.kick).toLocaleDateString('en-CA',{timeZone:'America/New_York'}):'',td=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});return [dk,dk===td?'Tonight':x.kick?new Date(x.kick).toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric',timeZone:'America/New_York'}):'Upcoming','']}
 if(s==='ufc')return [x.kick||'',t.replace(/^UFC /,'UFC '),''];
 var c=/Friday/.test(t)?'Friday night':/noon/.test(t)?'Saturday noon':/afternoon/.test(t)?'Saturday afternoon':/night/i.test(t)?'Saturday night':'Upcoming';return [x.kick||'',c,'']}
function shortWhen(k){try{var d=new Date(k),td=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'}),dk=d.toLocaleDateString('en-CA',{timeZone:'America/New_York'}),t=d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'});return (dk===td?'Today ':d.toLocaleDateString('en-US',{weekday:'short',timeZone:'America/New_York'})+' ')+t}catch(e){return ''}}
function ticketState(x){var L=x.legs||[];if(L.some(function(l){return l.r===0}))return 'lost';if(L.length&&L.every(function(l){return l.r===1}))return 'won';if(x.kick&&Date.parse(x.kick)<Date.now())return 'live';return 'up'}
function badge(n){var p=(typeof PERSONAS!=='undefined'&&PERSONAS[n])||{},c1=p.c1||'#444',c2=p.c2||'#fff';return '<span class="pbadge" style="background:'+esc(c1)+';color:'+esc(c2)+'">'+esc(p.num!=null?p.num:String(shown(n)).slice(0,2))+'</span>'}
// a placed bet is shown exactly as you placed it: your legs, your stake, your price. The bot's newer version, if any, is a separate pitch.
function placedCard(x,i,bets){var st=staffRaw(x),nm=st[0],w=bets[0],r=(typeof RESULTS!=='undefined'&&RESULTS[w.ref])||null,ws=wStatus(w),s=ws==='won'||ws==='lost'?ws:(x.kick&&Date.parse(w.kick||x.kick)<Date.now()?'live':'up');
 var legs=(w.legs||[]).map(function(t,k){var sn=(w.snap||[]).filter(function(q){return q&&(q.p+' '+q.m===t||q.m===t||(q.stat==='ml'||q.stat==='spread')&&q.m===t)})[0],g=legRes(r,t),rr=g&&(g.r===0||g.r===1)?g.r:null;
  return '<li><span class="lg">'+(sn?plainLeg(sn):esc(t.replace(/ \(yours\)$/,'')))+(/ \(yours\)$/.test(t)?' <span class="note">(your leg)</span>':'')+'</span>'+(rr===1?'<b class="pos">\u2713</b>':rr===0?'<b class="neg">\u2717</b>':'')+'</li>'}).join('');
 var pl=ws==='won'?w.stake*payout(w.odds):ws==='lost'?-w.stake:null,changed=x.legs&&x.legs.length&&!sameLegs(w,x);
 return '<article class="pcard placed '+s+'"><div class="pc-h">'+badge(nm)+'<div class="pc-who"><b>'+esc(shown(nm))+'</b><span>'+esc(st[1])+'</span></div><span class="hc '+(s==='up'?'pending':s)+'">'+({up:'Your bet',live:'Live',won:'Won',lost:'Lost'})[s]+'</span></div>'+
  '<h4>Your '+(w.legs.length>1?w.legs.length+'-leg parlay':'bet')+' <span class="lockd">Placed \u00b7 locked</span></h4><ul class="pc-legs">'+legs+'</ul>'+
  '<div class="pc-n"><div><b>'+money(w.stake)+'</b><span>you bet</span></div><div><b>'+od(w.odds)+'</b><span>price you got</span></div><div><b class="'+(pl>0?'pos':pl<0?'neg':'')+'">'+(pl!=null?m0(pl):money(w.stake*payout(w.odds)))+'</b><span>'+(pl!=null?(pl>0?'you won':'you lost'):'you win if it hits')+'</span></div></div>'+
  (bets.length>1?'<p class="pc-mine">Plus '+(bets.length-1)+' more bet'+(bets.length>2?'s':'')+' on this game. Tap below to see them.</p>':'')+

  '<button class="pc-go" data-i="'+i+'">See details</button></article>'}
// ---------------- how much to bet: quarter Kelly off the bankroll you have right now
function bankNow(){try{return Math.max(0,bookStats().bal)}catch(e){return BOOKS.bank||100}}
function legStake(l,bank){if(l.kelly==null||(l.edge!=null&&l.edge<.02))return 0;bank=bank==null?bankNow():bank;return Math.max(1,Math.round(l.kelly*bank))}
function recStake(x){var bank=bankNow(),L=x.legs||[];if(!L.length)return null;
 if(x.kind==='value'){var t=0;L.forEach(function(l){t+=legStake(l,bank)});return {amt:t,each:true}}
 if(x.kind==='family'||x.kind==='td')return {amt:1,why:'Lottery ticket. Picks we love this week, not an edge play.'};
 var p=x.hit,dec=x.kind==='td'&&x.take_am!=null?(x.take_am>0?1+x.take_am/100:1+100/-x.take_am):(x.book||(x.book_am!=null?(x.book_am>0?1+x.book_am/100:1+100/-x.book_am):null));
 if(!p||!dec)return null;var b=dec-1,f=(b*p-(1-p))/b;if(f<=0)return {amt:0,why:'Pass. It pays less than the risk.'};
 var amt=Math.max(1,Math.round(Math.min(.25*f,.025)*bank));return {amt:amt,why:x.kind==='td'?'Only if your app pays '+od(x.take_am)+' or more.':'Parlay, so kept small.'}}
function valueMine(x){var out=[];Object.keys(BOOKS.w).forEach(function(k){var w=BOOKS.w[k];if(w&&(w.vt===x.id||w.ref===x.id))out.push(w)});return out}
function valueCard(x,i,mine){var st=staffRaw(x),nm=st[0],tot=0,pl=0,open=0;
 var rows=mine.sort(function(a,b){return (a.kind==='ticket')-(b.kind==='ticket')}).map(function(w){var ws=wStatus(w),n=w.kind==='ticket'?'All '+w.legs.length+' parlayed':(w.title||w.legs[0]);tot+=w.stake;if(ws==='won'||ws==='lost')pl+=wPL(w);else open++;
  return '<li><span class="lg">'+esc(n)+' <span class="note">'+money(w.stake)+' at '+od(w.odds)+'</span></span>'+(ws==='won'?'<b class="pos">\u2713 '+m0(wPL(w))+'</b>':ws==='lost'?'<b class="neg">\u2717 '+m0(wPL(w))+'</b>':'<span class="note">open</span>')+'</li>'}).join('');
 return '<article class="pcard placed"><div class="pc-h">'+badge(nm)+'<div class="pc-who"><b>'+esc(shown(nm))+'</b><span>'+esc(st[1])+'</span></div><span class="hc pending">Your bets</span></div>'+
  '<h4>Your straight bets <span class="lockd">Placed \u00b7 locked</span></h4><ul class="pc-legs">'+rows+'</ul>'+
  '<div class="pc-n"><div><b>'+money(tot)+'</b><span>you bet</span></div><div><b>'+(mine.length-open)+'/'+mine.length+'</b><span>settled</span></div><div><b class="'+(pl>0?'pos':pl<0?'neg':'')+'">'+m0(pl)+'</b><span>so far</span></div></div>'+
  '<button class="pc-go" data-i="'+i+'">See details</button></article>'}
function pickCard(x,i){if(x.kind==='value'){var vm=valueMine(x);if(vm.length)return valueCard(x,i,vm)}var st=staffRaw(x),nm=st[0],L=x.legs||[],s=ticketState(x),bets=betsOn(x).filter(function(w){return w.ref===x.id||(w.ref&&w.ref.indexOf(x.id+'~')===0)}),h;if(bets.length)return placedCard(x,i,bets);
 var head='<div class="pc-h">'+badge(nm)+'<div class="pc-who"><b>'+esc(shown(nm))+'</b><span>'+esc(st[1])+'</span></div><span class="hc '+(s==='up'?'pending':s)+'">'+({up:x.kick?shortWhen(x.kick):'Soon',live:'Live',won:'Won',lost:'Lost'})[s]+'</span></div>';
 if(!L.length){var why=x.sport==='ufc'&&x.kind!=='value'?'Shadows your own UFC picks. Tell me what you bet and it follows you.':'No pitch yet. The lines for this slate aren\u2019t out.';return '<article class="pcard quiet">'+head+'<p class="pc-empty">'+why+'</p><button class="pc-go" data-i="'+i+'">Open</button></article>'}
 var title=x.kind==='value'?L.length+' straight bet'+(L.length>1?'s':''):x.kind==='td'?L.length+'-leg touchdown parlay':x.kind==='family'?L.length+'-leg long shot':L.length+'-leg parlay';
 function ordn(n){var s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])}
 function whyLove(l){if(x.kind==='td'&&l.rzd&&l.rzd.rk)return '<span class="lwhy">'+esc(l.opp)+' red zone D: '+(l.rzd.rk<=16?ordn(l.rzd.rk)+' worst':ordn(33-l.rzd.rk)+' best')+(l.rzs?' \u00b7 '+Math.round(l.rzs*100)+'% of red-zone touches':'')+'</span>';
  if(x.kind==='family'){var mf=l.mf||1,mu=(l.side||'over')==='over'?mf:1/mf,f=(l.mx||{}).l10;var r=[];if(mu>=1.05)r.push('soft matchup');if(f&&f[1]>=5&&f[0]/f[1]>=.7)r.push('hit '+f[0]+' of last '+f[1]);return r.length?'<span class="lwhy">'+r.join(' \u00b7 ')+'</span>':''}return ''}
 var legs='<ul class="pc-legs">'+L.map(function(l){return '<li><span class="lg">'+plainLeg(l)+whyLove(l)+'</span>'+(l.r===1?'<b class="pos">\u2713</b>':l.r===0?'<b class="neg">\u2717</b>':x.kind==='value'?'<span class="note">'+(legStake(l)?'<b class="lstake">$'+legStake(l)+'</b> · ':'')+pc(l.prob)+'</span>':'')+'</li>'}).join('')+'</ul>';
 var nums='';
 if(x.kind==='value'){var best=L.slice().sort(function(a,b){return (b.edge||0)-(a.edge||0)})[0];var rv=recStake(x);nums='<div class="pc-n"><div class="stake"><b>$'+(rv?rv.amt:0)+'</b><span>total, split as shown on each pick</span></div><div><b>'+L.length+'</b><span>'+(L.length>1?'picks, bet each on its own':'pick')+'</span></div><div><b>'+pc(best.prob)+'</b><span>best one wins</span></div></div>'}
 else{var hit=x.hit,pay=x.book_am!=null?x.book_am:(x.take_am!=null?null:null),fair=hit?toAm(1/hit):null,ok=x.ev!=null?x.ev>0:null;
  var rs=recStake(x);nums='<div class="pc-n">'+(rs?'<div class="stake'+(rs.amt?'':' pass')+'"><b>'+(rs.amt?'Bet $'+rs.amt:'$0')+'</b><span>'+esc(rs.why)+'</span></div>':'')+'<div><b>'+(hit?oneIn(hit).replace('about ',''):'\u2014')+'</b><span>chance it hits</span></div>'+(pay!=null?'<div><b>'+od(pay)+'</b><span>'+(x.est?'about what it pays':'DraftKings pays')+'</span></div>':'')+(x.kind==='td'&&x.take_am?'<div><b>'+od(x.take_am)+'</b><span>about what it pays</span></div>':'')+(ok!=null&&!(x.kind==='td'||x.kind==='family')?'<div><b class="'+(ok?'pos':'neg')+'">'+(ok?'Good':'Short')+'</b><span>'+(ok?'pays more than the risk':'pays less than the risk')+'</span></div>':'')+'</div>'}
 var mine=bets.length?'<p class="pc-mine">You bet '+bets.map(function(w){var r=wStatus(w);return money(w.stake)+' at '+od(w.odds)+(r==='won'?' \u00b7 <b class="pos">won</b>':r==='lost'?' \u00b7 <b class="neg">lost</b>':'')}).join(', ')+'</p>':'';
 return '<article class="pcard '+s+'">'+head+'<h4>'+title+'</h4>'+legs+nums+mine+'<button class="pc-go" data-i="'+i+'">'+(s==='up'&&!bets.length?'See why':'See details')+'</button></article>'}
// ---------------- Picks: a calendar by the day each bet is for (ET), tap a day to see what to place
var PKS={day:store.get('pp-cal-day',null),sp:store.get('pp-cal-sp','all'),mo:null};
function dkey(k){try{return new Date(k).toLocaleDateString('en-CA',{timeZone:'America/New_York'})}catch(e){return ''}}
function spOf(v){v=v||'nfl';return v==='college'?'cfb':v}
function calData(){var D={};function day(k){return D[k]||(D[k]={picks:[],bets:[],done:[]})}
 P.forEach(function(x,i){if(x._shame||x.sport==='nba')return;var k=x.kick?dkey(x.kick):'later';day(k).picks.push([x,i])});
 Object.keys(BOOKS.w).forEach(function(id){var w=BOOKS.w[id],k=dkey(w.kick||w.placed);if(k)day(k).bets.push(w)});
 if(typeof BOTHIST!=='undefined')Object.keys(BOTHIST).forEach(function(n){BOTHIST[n].forEach(function(t){if((t.r==='won'||t.r==='lost')&&t.d&&!P.some(function(x){return x.id===t.id}))day(dkey(t.d)).done.push([n,t])})});
 return D}
function drawPicks(){var el=document.getElementById('picks');if(!el)return;var D=calData(),today=dkey(new Date().toISOString()),sp=PKS.sp;
 function keep(x){return sp==='all'||spOf(x.sport)===sp}
 function has(k){var d=D[k];return d&&(d.picks.some(function(it){return keep(it[0])})||d.bets.some(keep)||d.done.some(function(p){return sp==='all'||spOf(p[1].s)===sp}))}
 if(!PKS.day||!D[PKS.day]&&PKS.day!==today){var fut=Object.keys(D).filter(function(k){return k!=='later'&&k>=today&&D[k].picks.length}).sort();PKS.day=has(today)?today:(fut[0]||today)}
 if(!PKS.mo)PKS.mo=PKS.day.slice(0,7);
 var y=+PKS.mo.slice(0,4),m=+PKS.mo.slice(5,7),first=new Date(Date.UTC(y,m-1,1)).getUTCDay(),nd=new Date(Date.UTC(y,m,0)).getUTCDate();
 var MN=new Date(Date.UTC(y,m-1,15)).toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
 var B=window.BRIEF,h='';if(B&&B.md&&B.date===today)h+='<details class="brief" open><summary>Morning briefing</summary><div class="brief-b"></div></details>';
 h+='<div class="calbar"><div class="seg" role="group" aria-label="Sport">'+[['all','All']].concat(DIVS.map(function(d){return [d[0],d[0]==='cfb'?'College':d[1]]})).map(function(d){return '<button data-sp="'+d[0]+'" class="'+(sp===d[0]?'on':'')+'" aria-pressed="'+(sp===d[0])+'">'+d[1]+'</button>'}).join('')+'</div>'
  +'<button class="caltoday" data-go="today">Today</button></div>';
 h+='<div class="cal" role="grid" aria-label="Picks calendar"><div class="cal-h"><button class="calnav" data-mo="-1" aria-label="Previous month">\u2039</button><b>'+MN+'</b><button class="calnav" data-mo="1" aria-label="Next month">\u203a</button></div>';
 h+='<div class="cal-w" role="row">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(function(w){return '<span role="columnheader">'+w+'</span>'}).join('')+'</div><div class="cal-g">';
 var cells=[],wk0=new Date(today+'T12:00:00Z');wk0.setUTCDate(wk0.getUTCDate()-wk0.getUTCDay());wk0=wk0.toISOString().slice(0,10);
 for(var b=0;b<first;b++)cells.push(['','<span class="cal-x" aria-hidden="true"></span>']);
 for(var dd=1;dd<=nd;dd++){var k=PKS.mo+'-'+(dd<10?'0':'')+dd,d=D[k]||{picks:[],bets:[],done:[]},cnt={};
  d.picks.forEach(function(it){var x=it[0];if(!keep(x))return;var q=spOf(x.sport);cnt[q]=(cnt[q]||0)+1});
  var bets=d.bets.filter(keep),stake=0,pl=0,graded=0,open=0;bets.forEach(function(w){stake+=w.stake||0;var st=wStatus(w);if(st==='pending')open++;else{graded++;pl+=wPL(w)}});
  var dn=d.done.filter(function(p){return sp==='all'||spOf(p[1].s)===sp}),dw=dn.filter(function(p){return p[1].r==='won'}).length;
  var dots=Object.keys(cnt).map(function(q){return '<i style="background:'+DCOL[q]+'">'+cnt[q]+'</i>'}).join('');
  var money_=bets.length?'<em class="'+(graded&&!open?(pl>=0?'pos':'neg'):'in')+'">'+(graded&&!open?money(pl,true):money(stake)+' in')+'</em>':'';
  var lbl=new Date(Date.UTC(y,m-1,dd)).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'})+': '+(Object.keys(cnt).length?Object.keys(cnt).reduce(function(a,q){return a+cnt[q]},0)+' picks':'no picks')+(bets.length?', '+bets.length+' placed':'');
  var hc='<button class="cal-d'+(k===today?' today':'')+(k===PKS.day?' sel':'')+(k<today?' past':'')+(!dots&&!bets.length&&!dn.length?' empty':'')+'" data-day="'+k+'" aria-label="'+esc(lbl)+'" aria-pressed="'+(k===PKS.day)+'" tabindex="'+(k===PKS.day?0:-1)+'"><span class="n">'+dd+'</span><span class="dots">'+dots+'</span>'+money_+(dn.length?'<span class="bh2">'+dw+'/'+dn.length+'</span>':'')+'</button>';cells[cells.length]=[k,hc];hc=''}
 var hid=0;for(var r0=0;r0<cells.length;r0+=7){var row=cells.slice(r0,r0+7),ks=row.map(function(c){return c[0]}).filter(Boolean),old=ks.every(function(q){return q<wk0})&&!ks.some(function(q){return has(q)||q===PKS.day});if(old){hid++;continue}row.forEach(function(c){h+=c[1]})}
 h+='</div></div>';
 // the selected day
 var k=PKS.day,d=D[k]||{picks:[],bets:[],done:[]},items=d.picks.filter(function(it){return keep(it[0])}).sort(function(a,b){return (a[0].kick||'')<(b[0].kick||'')?-1:1});
 var bets=d.bets.filter(keep),dn=d.done.filter(function(p){return sp==='all'||spOf(p[1].s)===sp});
 var dl=new Date(k+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'});
 var stake=bets.reduce(function(a,w){return a+(w.stake||0)},0),pl=bets.reduce(function(a,w){return a+wPL(w)},0),open=bets.filter(function(w){return wStatus(w)==='pending'}).length;
 var recT=0;items.forEach(function(it){var x=it[0];if(ticketState(x)!=='up'||(x.kind==='value'?valueMine(x).length:betsOn(x).some(function(w){return w.ref===x.id})))return;var r=recStake(x);if(r)recT+=r.amt});
 h+='<section class="calday" aria-live="polite"><h2 class="div-h">'+(k===today?'Today, ':'')+esc(dl)+'</h2><p class="calsum">'+(items.length?items.length+(items.length>1?' pitches':' pitch'):'No pitches')+(bets.length?' \u00b7 you placed '+money(stake)+' on '+bets.length+(bets.length>1?' bets':' bet')+(open<bets.length?' \u00b7 '+money(pl,true)+' so far':''):'')+(dn.length?' \u00b7 bots went '+dn.filter(function(p){return p[1].r==='won'}).length+' for '+dn.length:'')+'</p>'+(recT?'<p class="recday">Suggested bets today add up to <b>$'+recT+'</b>. Don\u2019t go over <b>$'+Math.round(bankNow()*.16)+'</b> in a day.</p>':'');
 var shownBets={};items.forEach(function(it){var x=it[0];Object.keys(BOOKS.w).forEach(function(k){var w=BOOKS.w[k];if(w&&(w.ref===x.id||(w.ref&&w.ref.indexOf(x.id+'~')===0)||w.vt===x.id))shownBets[w.id||w.ref]=1})});
 var loose=bets.filter(function(w){return !shownBets[w.id||w.ref]});
 if(loose.length)h+='<h3 class="slate-h">Your bets</h3><div class="plist">'+loose.map(function(w){var st=wStatus(w);return '<div class="prow mine"><span class="hday">'+(w.kick?shortWhen(w.kick):'')+'</span><span class="pt">'+esc(w.title||(w.legs||[]).join(', '))+' \u00b7 '+money(w.stake)+' at '+od(w.odds)+'</span><span class="hc '+st+'">'+(st==='pending'?'Open':st==='won'?money(wPL(w),true):st==='lost'?money(-w.stake):st)+'</span></div>'}).join('')+'</div>';
 if(items.length){var bySp={};items.forEach(function(it){var q=spOf(it[0].sport);(bySp[q]=bySp[q]||[]).push(it)});
  DIVS.forEach(function(dv){var L=bySp[dv[0]];if(!L)return;h+='<div class="slate"><h3 class="slate-h"><span class="dot" style="background:'+DCOL[dv[0]]+'"></span>'+dv[1]+'</h3><div class="cards">'+L.map(function(it){var x=it[0],ld=(x.legs||[]).map(function(l){return l.kick?dkey(l.kick):''}).filter(Boolean).sort(),last=ld[ld.length-1];
   var c=pickCard(x,it[1]);if(last&&last!==k&&c.indexOf('pcard placed')<0)c=c.replace(/(class="pcard[^>]*>)/,'$1<p class="spans">Place it before the first game. Legs run through '+new Date(last+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'})+'.</p>');return c}).join('')+'</div></div>'})}
 else if(!bets.length&&!dn.length)h+='<p class="note">Nothing for this day'+(sp!=='all'?' in this sport':'')+'. Pick a day with dots on it.</p>';
 if(dn.length){dn.sort(function(a,b){return a[1].d<b[1].d?-1:1});h+='<h3 class="slate-h">Finished</h3><div class="plist">'+dn.map(function(p){var t=p[1];return '<button class="prow" data-n="'+esc(p[0])+'"><span class="hday">'+shortWhen(t.d)+'</span><span class="pt">'+esc(shown(p[0]))+' \u00b7 '+esc(t.t)+'</span><span class="hc '+t.r+'">'+(t.r==='won'?'Won':'Lost')+'</span></button>'}).join('')+'</div>'}
 h+='</section>';
 var later=(D.later&&D.later.picks||[]).filter(function(it){return keep(it[0])});
 if(later.length)h+='<details class="slate past"><summary>No date yet <span class="note">('+later.length+')</span></summary><div class="cards">'+later.map(function(it){return pickCard(it[0],it[1])}).join('')+'</div></details>';
 el.innerHTML=h;
 var bb=el.querySelector('.brief-b');if(bb)bb.textContent=B.md.split('\n').slice(1).join('\n').trim();
 el.querySelectorAll('.pc-go').forEach(function(b){b.onclick=function(){pick(+b.dataset.i)}});
 el.querySelectorAll('button.prow').forEach(function(b){b.onclick=function(){openHist(b.dataset.n)}});
 el.querySelectorAll('[data-sp]').forEach(function(b){b.onclick=function(){PKS.sp=b.dataset.sp;store.set('pp-cal-sp',PKS.sp);drawPicks()}});
 el.querySelectorAll('.calnav').forEach(function(b){b.onclick=function(){var nm=new Date(Date.UTC(y,m-1+(+b.dataset.mo),1));PKS.mo=nm.toISOString().slice(0,7);drawPicks()}});
 el.querySelector('.caltoday').onclick=function(){PKS.day=today;PKS.mo=today.slice(0,7);store.set('pp-cal-day',null);drawPicks()};
 function go(k2,focus){PKS.day=k2;PKS.mo=k2.slice(0,7);store.set('pp-cal-day',k2);drawPicks();if(focus){var c=el.querySelector('.cal-d.sel');if(c)c.focus()}}
 el.querySelectorAll('.cal-d').forEach(function(b){b.onclick=function(){go(b.dataset.day,true);var s=el.querySelector('.calday');if(s&&window.innerWidth<700)try{s.scrollIntoView({behavior:'smooth',block:'start'})}catch(_){}};
  b.onkeydown=function(e){var st={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!st)return;e.preventDefault();var t=new Date(b.dataset.day+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+st);go(t.toISOString().slice(0,10),true)}})}
// ---------------- the detail sheet: every pitch, booking and history opens over whatever tab you are on
(function(){var sh=document.getElementById('sheet');if(!sh||!det)return;var body=sh.querySelector('.sheet-body');body.appendChild(det);
 function open(){if(!sh.classList.contains('open')){sh.classList.add('open');sh.setAttribute('aria-hidden','false');document.body.classList.add('noscroll')}}
 window.closeSheet=function(){sh.classList.remove('open');sh.setAttribute('aria-hidden','true');document.body.classList.remove('noscroll');try{if(VIEW&&VIEW.select)VIEW.select(-1);if(VIEW&&VIEW.farb)VIEW.farb(false)}catch(e){}};
 new MutationObserver(function(){if(det.innerHTML.trim())open()}).observe(det,{childList:true});
 sh.querySelector('.sheet-x').onclick=closeSheet;sh.querySelector('.sheet-bg').onclick=closeSheet;
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&sh.classList.contains('open'))closeSheet()})})();
BOOKS.hooks.push(drawPicks);drawPicks();
})();
