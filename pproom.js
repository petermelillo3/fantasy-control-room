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
  var e=l.edge;return '<tr><td>'+who(l)+vs(l)+(opt.time?'<span class="note"> · '+when(l.kick)+'</span>':'')+'</td><td>'+od(l.odds)+(l.est?'<span class="est">EST</span>':'')+'</td><td>'+pc(l.prob)+'</td><td class="'+(e==null?'':(e>=0.02?'pos':(e<0?'neg':'')))+'">'+ed(e)+'</td></tr><tr class="why"><td colspan="4">'+why(l)+'</td></tr>'}).join('')+'</tbody></table></div>'}

// ---------------- floor
var root=document.getElementById('floorSvg');
var P=PARLAYS.slice();
var cols=['var(--turf)','var(--gold)','var(--a-dphi)','var(--a-eddie)','var(--bad)'];
function nm(x){var t=x.title;if(x.sport==='cfb'){if(/afternoon/.test(t))return 'AFTN-BOT';if(/noon/.test(t))return 'NOON-BOT';if(/Friday/.test(t))return 'FRI-BOT';return 'NIGHT-BOT'}
 if(x.sport==='nba')return x.kind==='game'?'HOOPS-SGP':'HOOPS-BOT';if(x.sport==='ufc')return 'CAGE-BOT';
 if(/Thursday/.test(t))return 'THURS-BOT';if(/Friday/.test(t))return 'FRI-BOT';if(/Saturday/.test(t))return 'SAT-BOT';if(/Monday/.test(t))return 'MONDAY-BOT';if(/Sunday Night/.test(t))return 'SUNDAY-BOT';if(/1 PM/.test(t))return 'EARLY-BOT';if(/4 PM/.test(t))return 'LATE-BOT';return 'BOT'}
function sub(x){var m=x.title.match(/: (.+)$/);if(m&&x.kind==='game')return m[1];if(x.sport==='nba'&&x.kind==='game')return x.title.replace('NBA ','');if(x.sport==='ufc')return x.title.replace(/^UFC Fight Night: /,'').slice(0,26);return x.title.replace(/ \(.*\)/,'').replace('College ','')}
if(root){
if(!P.length){root.innerHTML='<p class="note" style="padding:16px">No robots on shift yet. They clock in once the schedules load.</p>'}
else{
var per=5,rn=0,order=['nfl','nba','ufc','cfb'];
order.forEach(function(sp){var g=P.filter(function(x){return (x.sport||'nfl')===sp});for(var i=0;i<g.length;i+=per){g.slice(i,i+per).forEach(function(x,k){x._r=rn;x._k=k;x._n=Math.min(per,g.length-i)});rn++}});
P.sort(function(a,b){return a._r-b._r||a._k-b._k});
var H=420+250*(rn-1),o='<svg viewBox="0 0 960 '+H+'" role="group" aria-label="Trading floor with one robot per ticket">';
o+='<rect width="960" height="'+H+'" fill="var(--wall)"/><rect y="200" width="960" height="'+(H-200)+'" fill="var(--floor)"/><rect y="190" width="960" height="12" fill="var(--wall2)"/>';
var items=[];['nfl','nba','ufc'].forEach(function(sp){(BOARD[sp]&&BOARD[sp].picks||[]).slice(0,4).forEach(function(l){items.push((l.stat==='ml'||l.stat==='spread'?l.m:l.p+' '+l.m)+' '+od(l.odds)+' EDGE '+ed(l.edge))})});
if(!items.length)items=['No edges of +2 or more on the board right now','Props post Thursday and Friday for NFL Sunday, the morning of for NBA'];
var tk=items.join('     •     ');if(tk.length<90)tk=(tk+'     •     ').repeat(3);
o+='<rect x="30" y="22" width="900" height="44" rx="4" fill="var(--screen)" stroke="var(--ink3)" stroke-width="3"/>';
o+='<text x="46" y="51" font-family="var(--display)" font-size="22" fill="var(--gold)" style="letter-spacing:.1em">EDGE BOARD</text><clipPath id="tkc"><rect x="215" y="26" width="703" height="36"/></clipPath>';
o+='<g clip-path="url(#tkc)"><g class="tick"><text x="225" y="51" font-family="var(--body)" font-size="15" fill="#c9d6ce" xml:space="preserve">'+esc(tk)+'     •     '+esc(tk)+'</text></g></g>';
o+='<rect x="30" y="92" width="150" height="84" fill="var(--glass)" stroke="var(--line)" stroke-width="3"/><path d="M105 92V176M30 134H180" stroke="var(--line)" stroke-width="3"/>';
o+='<text class="tx" x="480" y="140" text-anchor="middle" font-size="34" style="letter-spacing:.28em;opacity:.55">PARLAY PAL TRADING</text>';
var lastR=-1;
P.forEach(function(x,i){var r=x._r,n=x._n,k=x._k,w=960/n,cx=w*k+w/2,y0=r*250,sp=x.sport||'nfl',c=sp==='cfb'?'var(--cfb)':(sp==='nba'?'var(--nba)':(sp==='ufc'?'var(--ufc)':cols[i%cols.length])),sleep=!x.legs.length;
 if(r!==lastR){lastR=r;o+='<text class="tx2" x="16" y="'+(y0+222)+'" style="letter-spacing:.14em;font-weight:700">'+SP[sp]+'</text>'}
 o+='<g class="bot" id="b'+i+'" role="button" tabindex="0" aria-pressed="false" aria-label="'+esc(x.title)+'"><g transform="translate(0,'+y0+')"><g class="lift">';
 o+='<ellipse cx="'+cx+'" cy="352" rx="84" ry="8" fill="#000" opacity=".18"/>';
 o+='<line x1="'+(cx-30)+'" y1="196" x2="'+(cx-30)+'" y2="180" stroke="var(--ink3)" stroke-width="3"/><circle class="bulb" cx="'+(cx-30)+'" cy="176" r="6" fill="'+(sleep?'var(--ink3)':c)+'"/>';
 if(sp==='cfb'){o+='<path d="M'+(cx-60)+' 196L'+(cx-30)+' 184L'+(cx)+' 196L'+(cx-30)+' 206Z" fill="var(--ink)"/><path d="M'+cx+' 196v12" stroke="var(--gold)" stroke-width="2"/>'}
 o+='<rect x="'+(cx-52)+'" y="196" width="44" height="36" rx="11" fill="'+c+'" opacity="'+(sleep?.45:1)+'"/>';
 if(sp==='nba'){o+='<rect x="'+(cx-53)+'" y="199" width="46" height="6" fill="var(--screen)" opacity=".85"/>'}
 if(sleep){o+='<path d="M'+(cx-43)+' 213h10M'+(cx-27)+' 213h10" stroke="var(--screen)" stroke-width="3" stroke-linecap="round"/><text x="'+(cx-4)+'" y="190" font-family="var(--display)" font-size="18" fill="var(--ink3)">z z</text>'}
 else{o+='<circle class="eye" cx="'+(cx-38)+'" cy="212" r="5" fill="var(--screen)"/><circle class="eye" cx="'+(cx-22)+'" cy="212" r="5" fill="var(--screen)"/><path d="M'+(cx-40)+' 224q10 6 20 0" stroke="var(--screen)" stroke-width="2.5" fill="none" stroke-linecap="round"/>'}
 o+='<rect x="'+(cx-48)+'" y="236" width="36" height="58" rx="8" fill="'+c+'" opacity="'+(sleep?.45:.85)+'"/><rect x="'+(cx-40)+'" y="248" width="20" height="8" rx="2" fill="var(--screen)" opacity=".6"/>';
 if(sp==='ufc'){o+='<circle cx="'+(cx-54)+'" cy="262" r="9" fill="var(--bad)"/><circle cx="'+(cx-6)+'" cy="262" r="9" fill="var(--bad)"/>'}
 if(sp==='nba'){o+='<circle cx="'+(cx-62)+'" cy="284" r="11" fill="var(--nba)" stroke="var(--screen)" stroke-width="2"/><path d="M'+(cx-73)+' 284h22M'+(cx-62)+' 273v22" stroke="var(--screen)" stroke-width="1.5"/>'}
 o+='<rect x="'+(cx-92)+'" y="294" width="190" height="14" fill="var(--deskt)"/><rect x="'+(cx-84)+'" y="308" width="10" height="42" fill="var(--deskc)"/><rect x="'+(cx+80)+'" y="308" width="10" height="42" fill="var(--deskc)"/>';
 o+='<rect x="'+(cx+2)+'" y="226" width="88" height="62" rx="3" fill="var(--screen)" stroke="var(--ink3)" stroke-width="3"/>';
 if(sleep){o+='<text x="'+(cx+46)+'" y="262" text-anchor="middle" font-family="var(--body)" font-size="10" fill="#9aa8a0">PASS</text>'}
 else if(x.noprice){o+='<text x="'+(cx+46)+'" y="252" text-anchor="middle" font-family="var(--body)" font-size="9" fill="#9aa8a0">NO PRICES</text><text x="'+(cx+46)+'" y="275" text-anchor="middle" font-family="var(--display)" font-size="20" fill="#c9d6ce">'+x.legs.length+' legs</text>'}
 else{o+='<text x="'+(cx+46)+'" y="244" text-anchor="middle" font-family="var(--body)" font-size="9" fill="#9aa8a0">HITS</text><text x="'+(cx+46)+'" y="270" text-anchor="middle" font-family="var(--display)" font-size="24" fill="'+(x.ev>0?'var(--turf)':'#c9d6ce')+'">'+pc(x.hit)+'</text><text x="'+(cx+46)+'" y="283" text-anchor="middle" font-family="var(--body)" font-size="9" fill="#9aa8a0">fair '+od(x.fair)+'</text>'}
 o+='</g><text class="tx" x="'+cx+'" y="378" text-anchor="middle" font-size="19">'+nm(x)+'</text><text class="tx2" x="'+cx+'" y="394" text-anchor="middle">'+esc(sub(x))+'</text>';
 o+='<rect class="ring" x="'+(cx-100)+'" y="168" width="204" height="238"/></g></g>'});
o+='</svg>';root.innerHTML=o;
var cap=document.getElementById('floorcap'),det=document.getElementById('floorDetail'),def=cap.innerHTML;
function card(x){var h='<div class="sg" style="max-width:720px"><b class="sgt">'+esc(x.title)+'</b><span class="note">'+when(x.kick)+'</span>';
 if(!x.legs.length)return h+'<p style="margin:8px 0 0"><b>Pass.</b> '+esc(x.why||'Nothing clears the bar.')+'</p></div>';
 if(x.noprice){return h+'<p class="note" style="margin:6px 0">College stat milestones. No lines are posted for these, so there is no edge to measure. Treat them as targets and check the price.</p><ul class="bbl1">'+x.legs.map(function(l){return '<li><b>'+esc(l.p)+'</b> '+esc(l.m)+' <span class="note">'+esc(l.tm)+(l.ha==='@'?' at ':' vs ')+esc(l.opp)+' · hit '+l.h+' of '+l.n+' · about '+pc(l.prob)+'</span></li>'}).join('')+'</ul></div>'}
 h+=table(x.legs);
 h+='<div class="sum"><span><b>'+pc(x.hit)+'</b>to hit</span><span><b>1 in '+(x.one_in||'—')+'</b></span><span><b>'+od(x.fair)+'</b>fair</span><span><b>'+od(x.book_am)+'</b>'+(x.sgp?'est. book (SGP)':'book')+'</span><span><b>$'+x.ret10+'</b>back on $10</span><span><b class="'+(x.ev>0?'pos':'neg')+'">'+(x.ev>=0?'+':'')+Math.round(x.ev*100)+'%</b>EV</span></div>';
 (x.corr||[]).forEach(function(c){h+='<div class="warn">Correlation: '+esc(c)+'</div>'});
 if(x.sgp)h+='<div class="warn">Same-game parlay: books trim these. The book number above is the multiplied price cut 20%. Check the real quote.</div>';
 (x.shared||[]).forEach(function(c){h+='<div class="warn bad">Shared leg: '+esc(c)+'</div>'});
 if(x.est)h+='<div class="warn">EST means DraftKings shows the line but ESPN does not show the price, so −110 is assumed. Each leg lists the worst price still worth taking.</div>';
 var rp=(BOARD[x.sport]||{}).pbt;if(rp&&rp.all&&rp.all.roi<0)h+='<div class="warn bad">Replaying these rules on '+rp.all.n+' past '+SP[x.sport]+' bets lost '+Math.abs(rp.all.roi*100).toFixed(1)+'% at the real prices. Small stakes or pass.</div>';
 h+='<p class="note" style="margin:8px 0 0">Stake it like a lottery ticket. Re-check inactives and line moves before it starts.</p></div>';return h}
function pick(i){P.forEach(function(_,j){document.getElementById('b'+j).setAttribute('aria-pressed',j===i)});det.innerHTML=card(P[i])}
function msg(x){return '<b>'+nm(x)+'</b> on '+esc(sub(x))+(x.legs.length?(x.noprice?': '+x.legs.length+' unpriced milestones.':': '+x.legs.length+' legs, hits '+pc(x.hit)+', fair '+od(x.fair)+'.')+' Click for the ticket.':': pass. '+esc(x.why||''))}
P.forEach(function(x,i){var n=document.getElementById('b'+i);
 ['mouseenter','focus'].forEach(function(e){n.addEventListener(e,function(){cap.innerHTML=msg(x)})});
 ['mouseleave','blur'].forEach(function(e){n.addEventListener(e,function(){cap.innerHTML=def})});
 n.addEventListener('click',function(){pick(i)});n.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(i)}})});
var first=P.findIndex(function(x){return x.legs.length&&!x.noprice});pick(first<0?0:first);
}}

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
 h+='<h3 class="bh">Picks</h3>'+(picks.length?table(picks):'<p class="note">No leg clears +2 against the price right now.</p>');
 if(chk.length)h+='<h3 class="bh">Check why</h3><p class="note" style="margin:0 0 6px">Big edges usually mean the model is missing something. Shrunk, flagged, size smaller or skip.</p>'+table(chk);
 if(cur==='ufc')h+='<h3 class="bh">The card</h3>'+ufcCard(b);
 else if(b.games&&b.games.length)h+='<h3 class="bh">Game lines</h3>'+gtable(b.games);
 if(ps.length)h+='<h3 class="bh">Pass</h3><ul class="plain">'+ps.map(function(l){return '<li>'+who(l)+' '+od(l.odds)+': '+esc(l.why||'')+'</li>'}).join('')+'</ul>';
 if(b.alts&&b.alts.length)h+='<details class="how" style="margin-top:12px"><summary>High-probability alts (70%+)</summary><p class="note">Deep alternate lines are usually priced worse than fair and work best as parlay legs. Only take them at the listed price or better.</p><ul class="plain">'+b.alts.map(function(l){return '<li>'+who(l)+vs(l)+': '+pc(l.prob)+', take at '+od(l.take)+' or better</li>'}).join('')+'</ul></details>';
 body.innerHTML=h}
if(bar&&body)drawBoard();

// ---------------- model check
var mc=document.getElementById('modelcheck');
function calib(c){if(!c||!c.length)return '';return '<div class="tw"><table class="pk"><thead><tr><th>Predicted</th><th>Legs</th><th>Said</th><th>Hit</th></tr></thead><tbody>'+c.map(function(r){return '<tr><td>'+Math.round(r.lo*100)+'–'+Math.round(r.hi*100)+'%</td><td>'+r.n+'</td><td>'+pc(r.pred)+'</td><td>'+pc(r.hit)+'</td></tr>'}).join('')+'</tbody></table></div><p class="note" style="margin:0 0 6px">The calibration curve was fitted on these same predictions, so this table shows how well it fits, not a fresh test. The replays below are the out-of-sample check.</p>'}
function replay(p,price){if(!p||!p.all)return '<p class="note">Not enough past lines yet.</p>';var h='<p style="margin:0 0 6px">Replaying the rules on '+p.n+' past lines'+(price?'':' (−110 assumed)')+': <b>'+p.all.n+' bets, '+pc(p.all.rate)+' won, '+(p.all.roi>=0?'+':'')+(p.all.roi*100).toFixed(1)+'% ROI</b>.</p>';
 var bk=p.buckets||{};h+='<ul class="plain">'+['2-5','5-8','8+'].filter(function(k){return bk[k]}).map(function(k){var x=bk[k];return '<li>Edge +'+k+': '+x.n+' bets, '+pc(x.rate)+', '+(x.roi>=0?'+':'')+(x.roi*100).toFixed(1)+'% ROI</li>'}).join('')+'</ul>';
 if(p.w_fit!=null)h+='<p class="note">Fitted to these lines alone, the best weight on the model would be '+p.w_fit+' (the house rule uses 0.6).</p>';return h}
if(mc){var h='';var n=BOARD.nfl||{},a=BOARD.nba||{},u=BOARD.ufc||{};
 if(n.bt){h+='<h3 class="bh">NFL props</h3><p style="margin:0 0 6px">'+n.bt.n.toLocaleString()+' milestone predictions, weeks 5 to now. Brier score '+n.bt.brier+' vs '+n.bt.base+' for plain hit rates (lower is better). Settings the test picked: '+(n.bt.H?'recent games weighted with a '+n.bt.H+'-game half-life':'all games weighted equally')+', defense adjustment '+(n.bt.k?'on':'off')+', game script '+(n.bt.env?'on':'off')+'.</p>'+calib(n.bt.calib);
  h+=n.pbt&&n.pbt.n?'<p class="note" style="margin:6px 0">Against DraftKings main lines, weeks '+(n.pbt.weeks||[]).join(', ')+':</p>'+replay(n.pbt,false):''}
 if(a.bt){h+='<h3 class="bh">NBA props</h3><p style="margin:0 0 6px">'+a.bt.n.toLocaleString()+' predictions over '+(a.games||'')+' games. Brier '+a.bt.brier+' vs '+a.bt.base+' for hit rates. The test kept: '+(a.bt.H?a.bt.H+'-game half-life':'equal weights')+', defense adjustment '+(a.bt.k?'on':'off (it did not help)')+', pace and script '+(a.bt.env?'on':'off')+'.</p>'+calib(a.bt.calib);
  h+=a.pbt&&a.pbt.n?'<p class="note" style="margin:6px 0">Against DraftKings closing prices, last '+a.pbt.weeks+' days:</p>'+replay(a.pbt,true):''}
 if(u.bt){var f=u.bt;h+='<h3 class="bh">UFC</h3><p style="margin:0 0 6px">'+(u.nfights||'')+' fights since 2021. Elo K '+f.K+', finish bonus ×'+f.fin+'. Trained on '+f.train+' fights from 2023 to 2025, tested on '+f.test+' from 2026: accuracy '+pc(f.test_acc)+', Brier '+f.test_brier+'.</p>';
  if(u.pbt&&u.pbt.mkt_brier!=null)h+='<p style="margin:0 0 6px">On '+u.pbt.n+' of those fights with closing lines: model Brier '+u.pbt.model_brier+', market '+u.pbt.mkt_brier+', 60/40 blend '+u.pbt.blend_brier+'.</p>'+replay(u.pbt,true)}
 if(typeof RECORD!=='undefined'&&RECORD.n){h+='<h3 class="bh">Live record</h3><p style="margin:0">'+RECORD.hit+' of '+RECORD.n+' graded picks won (the model expected '+RECORD.exp+'), '+(RECORD.units>=0?'+':'')+RECORD.units+' units at 1 unit each. '+RECORD.pending+' waiting on games.</p>'}
 else if(typeof RECORD!=='undefined'){h+='<h3 class="bh">Live record</h3><p class="note" style="margin:0">Every pick is saved and graded against the box score after the game. '+(RECORD.pending||0)+' waiting on games.</p>'}
 if(typeof RECORD!=='undefined'&&RECORD.old&&RECORD.old.n)h+='<p class="note" style="margin:6px 0 0">For comparison, the old hit-rate legs (before this engine) went '+RECORD.old.hit+' for '+RECORD.old.n+' when they expected about '+RECORD.old.exp+'. Hit rates alone were overconfident, which is why chances are now calibrated and checked against the price.</p>';
 h+='<p class="note" style="margin:10px 0 0">Past results on a few weeks of lines are noisy. A few hundred bets can swing several points of ROI on luck alone.</p>';
 mc.innerHTML=h}
})();
