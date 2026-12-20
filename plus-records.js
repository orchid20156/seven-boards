/* Seven Boards: Game Records. Saves every finished game against the CPU or a friend, with stats and replay. Loaded after app.js. */
(function(){
'use strict';
if(typeof state==='undefined'||typeof render!=='function'||typeof renderPlaySection!=='function')return;
var KEY='tb-rec-v1',MAX=300;
var R={recs:[]};
try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&Array.isArray(o.recs))R.recs=o.recs;}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(R));}catch(e){}}
var AN={},ANB=null;
var V={on:false,g:'all',m:'all',open:-1,k:0,more:false,clear:false,seq:0};
var GAMES=[['chess','♟️','Chess'],['go','⚫','Go'],['xiangqi','🐘','Xiangqi'],['checkers','🔴','Chinese Checkers'],['gomoku','⚪','Gomoku'],['janggi','🏯','Janggi'],['shogi','⛩️','Shogi']];
function gname(g){for(var i=0;i<GAMES.length;i++)if(GAMES[i][0]===g)return GAMES[i];return[g,'🎲',g];}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

/* ---------- recording ---------- */
function add(rec){rec.id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);R.recs.unshift(rec);if(R.recs.length>MAX)R.recs.length=MAX;save();toast(rec);}
function toast(rec){try{var d=document.createElement('div');d.className='lm-toast rc-toast';d.setAttribute('role','status');
  var ic=rec.r==='win'?'🏆':rec.r==='loss'?'📕':rec.r==='draw'?'🤝':'📒';
  d.innerHTML='<span aria-hidden="true">'+ic+'</span> <span>Game saved to My Games</span>';document.body.appendChild(d);setTimeout(function(){d.remove();},2600);}catch(e){}}
function sq(r,c){return String.fromCharCode(97+c)+(8-r);}
function xsq(r,c){return String.fromCharCode(97+c)+(10-r);}
function gsq(r,c){return String.fromCharCode(65+c+(c>=8?1:0))+(19-r);}
function ksq(r,c){return String.fromCharCode(65+c)+(15-r);}
function mkCpu(g,force){
  var p=state.play,o=p[g],r=null,rec=null,N;
  if(g==='chess'){if(!o||!o.status||(!o.status.over&&!force))return null;
    r=force||(o.status.result==='w-wins-checkmate'?'win':o.status.result==='b-wins-checkmate'?'loss':'draw');
    var mv=(o.moveHistory||[]).map(function(m){return[m.from[0],m.from[1],m.to[0],m.to[1]];});
    rec={g:g,d:p.chessDifficulty,r:r,n:mv.length,mv:mv,tx:mv.map(function(m,i){return(i%2?'AI: ':'You: ')+sq(m[0],m[1])+' → '+sq(m[2],m[3]);})};}
  else if(g==='xiangqi'){if(!o||!o.status||(!o.status.over&&!force))return null;
    var s=String(o.status.result||'');r=force||(/^r-wins/.test(s)?'win':/^b-wins/.test(s)?'loss':'draw');
    var mx=(o.moveHistory||[]).map(function(m){return[m.from[0],m.from[1],m.to[0],m.to[1]];});
    rec={g:g,d:p.xiangqiDifficulty,r:r,n:mx.length,mv:mx,tx:mx.map(function(m,i){return(i%2?'AI: ':'You: ')+xsq(m[0],m[1])+' → '+xsq(m[2],m[3]);})};}
  else if(g==='go'){if(!o||(!o.gameOver&&!force))return null;
    var sc=o.scores||{black:0,white:0};r=force||(sc.black>sc.white?'win':sc.black<sc.white?'loss':'draw');
    var ml=o.moveLog||[];
    rec={g:g,d:'',r:r,n:ml.length,mv:ml.map(function(m){return m.r==null?null:[m.r,m.c];}),tx:ml.map(function(m){return(m.by==='you'?'You: ':'AI: ')+(m.r==null?'pass':gsq(m.r,m.c));}),sc:[Math.round(sc.black*10)/10,Math.round(sc.white*10)/10]};}
  else if(g==='checkers'){if(!o||(!o.winner&&!force))return null;
    var cl=o.moveLog||[];r=force||(o.winner==='red'?'win':'loss');
    rec={g:g,d:p.checkersDifficulty,r:r,n:cl.length,mv:null,tx:cl.map(function(m){return(m.by==='you'?'You: ':'AI: ')+m.text;})};}
  else if(g==='gomoku'){if(!o||(!o.over&&!force))return null;
    r=force||(o.result==='human'?'win':o.result==='ai'?'loss':'draw');
    var gl=o.moveLog||[];
    rec={g:g,d:p.gomokuDifficulty,r:r,n:gl.length,mv:gl.map(function(m){return[m.r,m.c,m.by==='you'?o.human:o.ai];}),tx:gl.map(function(m){return(m.by==='you'?'You: ':'AI: ')+ksq(m.r,m.c);})};}
  if(!rec)return null;rec.m='cpu';rec.t=Date.now();return rec;
}
function mkMg(g,force){
  var M=MG[g],a=M&&M.game;if(!a||(!a.over&&!force)||a.task||a.puz)return null;
  var res=a.result||{};var r=force||(res.draw?'draw':res.winner===a.human?'win':'loss');
  var rc=a.rec||[];
  return{g:g,m:'cpu',d:M.level||'',r:r,n:rc.length,mv:rc.map(function(x){return x.m;}),tx:rc.map(function(x,i){return((i%2===0)===(a.human===1)?'You: ':'AI: ')+x.x;}),h:a.human,t:Date.now()};
}
function over(g){var o=state.play[g];if(!o)return false;
  return g==='chess'||g==='xiangqi'?!!(o.status&&o.status.over):g==='go'?!!o.gameOver:g==='checkers'?!!o.winner:g==='gomoku'?!!o.over:false;}
var idleWas=true;
function check(){
  try{
    var friend=typeof DUEL!=='undefined'&&DUEL.state!=='idle';
    ['chess','go','xiangqi','checkers','gomoku'].forEach(function(g){
      var o=state.play[g];if(!o||o.__rec||!over(g))return;
      o.__rec=1;if(friend||o.duel)return;
      if(g==='gomoku'&&!o.moveLog)return;
      var rec=mkCpu(g);if(rec&&rec.n>0)add(rec);
    });
    ['janggi','shogi'].forEach(function(g){
      var a=MG[g]&&MG[g].game;if(!a||!a.over||a.__rec)return;
      a.__rec=1;if(friend||(typeof mgDuel==='function'&&mgDuel(g)))return;
      var rec=mkMg(g);if(rec&&rec.n>0)add(rec);
    });
  }catch(e){}
}
/* mg moves: keep a move list next to the engine's own history */
var mgApply0=mgApply;
mgApply=function(e,t,o){
  var a=MG[e]&&MG[e].game,txt='',n0=0;
  try{if(a&&!a.task&&!a.puz){n0=a.hist.length;txt=(e==='janggi'?jgMoveText:sgMoveText)(a.pos,t);}}catch(x){txt='?';}
  var out=mgApply0.apply(this,arguments);
  try{if(a&&!a.task&&!a.puz&&a.hist.length===n0+1){(a.rec=a.rec||[]).push({m:Array.prototype.slice.call(t),x:txt});}}catch(x){}
  return out;};
if(typeof mgUndo==='function'){var mgUndo0=mgUndo;mgUndo=function(e){var out=mgUndo0.apply(this,arguments);try{var a=MG[e].game;if(a&&a.rec)a.rec.length=Math.min(a.rec.length,a.hist.length);}catch(x){}return out;};}
/* friends: the duel layer archives each finished game once */
if(typeof duelArchive==='function'){
  var arch0=duelArchive;
  duelArchive=function(){
    var go=typeof DUEL!=='undefined'&&!DUEL.archived&&!DUEL.replaying&&DUEL.hist&&DUEL.hist.length;
    var out=arch0.apply(this,arguments);
    if(go){try{addFriend();}catch(e){}}
    return out;};
}
function addFriend(){
  var g=DUEL.game,msg=String(DUEL.endMsg||''),r='other';
  var first=(DUEL.role==='host')===(DUEL.first==='host');
  if(/You resigned/i.test(msg))r='loss';
  else if(/friend resigned/i.test(msg))r='win';
  else if(/draw/i.test(msg))r='draw';
  else if(/left the duel|out of step/i.test(msg))r='other';
  else{
    var o=state.play[g];
    try{
      if(g==='chess'&&o&&o.status){var s=o.status.result;r=s==='w-wins-checkmate'?(first?'win':'loss'):s==='b-wins-checkmate'?(first?'loss':'win'):'draw';}
      else if(g==='xiangqi'&&o&&o.status){var s2=String(o.status.result||'');r=/^r-wins/.test(s2)?(first?'win':'loss'):/^b-wins/.test(s2)?(first?'loss':'win'):'draw';}
      else if(g==='go'&&o&&o.scores){var me=o.duel?o.duel.me:(first?'black':'white');var d=o.scores.black-o.scores.white;r=d===0?'draw':((d>0)===(me==='black')?'win':'loss');}
      else if(g==='checkers'&&o&&o.winner){r=((o.winner==='red')===first)?'win':'loss';}
      else if(g==='gomoku'&&o&&o.over){r=o.result==='draw'?'draw':o.result==='human'?'win':'loss';}
      else if(g==='janggi'||g==='shogi'){var a=MG[g].game;if(a&&a.over){var rs=a.result||{};r=rs.draw?'draw':rs.winner===a.human?'win':'loss';}}
    }catch(e){}
  }
  try{var st=state.play[g];if(st)st.__rec=1;var ga=MG[g]&&MG[g].game;if(ga)ga.__rec=1;}catch(e){}
  add({g:g,m:'friend',d:'',r:r,n:DUEL.hist.length,mv:null,tx:[],t:Date.now(),note:msg});
}
/* ---------- render hook ---------- */
var render0=render;
render=function(){var out=render0.apply(this,arguments);check();return out;};
var play0=renderPlaySection;
renderPlaySection=function(){
  var tabs='<div class="rc-tabs" role="group" aria-label="Play or records"><button type="button" class="game-tab'+(V.on?'':' active')+'" data-rc="play"><span aria-hidden="true">⚔️</span> <span>Play</span></button>'+
    '<button type="button" class="game-tab'+(V.on?' active':'')+'" data-rc="open"><span aria-hidden="true">📒</span> <span>My games</span> <span class="rc-count">'+R.recs.length+'</span></button></div>';
  if(!V.on)return tabs+play0.apply(this,arguments);
  return tabs+recsHTML();
};
/* ---------- stats + list ---------- */
function filt(){return R.recs.filter(function(r){return(V.g==='all'||r.g===V.g)&&(V.m==='all'||r.m===V.m);});}
function tally(list){var t={win:0,loss:0,draw:0,other:0};list.forEach(function(r){t[r.r]=(t[r.r]||0)+1;});return t;}
function pct(t){var n=t.win+t.loss+t.draw;return n?Math.round(100*t.win/n):0;}
function dateStr(t){try{var d=new Date(t);return d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' '+d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});}catch(e){return'';}}
function streak(){var s=0;for(var i=0;i<R.recs.length;i++){var r=R.recs[i].r;if(r==='win')s++;else if(r==='other')continue;else break;}return s;}
function badge(r){return r==='win'?['🏆','Win','win']:r==='loss'?['📕','Loss','loss']:r==='draw'?['🤝','Draw','draw']:['•','Ended','other'];}
function recsHTML(){
  var all=R.recs,t=tally(all),list=filt();
  if(!all.length)return'<div class="rc-box"><h2>My games</h2><p class="rc-empty"><span>No games saved yet.</span> <span>Finish a game against the computer or a friend and it will appear here.</span></p></div>';
  var h='<div class="rc-box"><h2>My games <small class="rc-dim" style="font-size:11px;font-weight:400">v105</small></h2>';
  h+='<div class="rc-stats">'+
    '<div class="rc-stat"><b>'+all.length+'</b><span>Games</span></div>'+
    '<div class="rc-stat"><b>'+t.win+'</b><span>Wins</span></div>'+
    '<div class="rc-stat"><b>'+t.loss+'</b><span>Losses</span></div>'+
    '<div class="rc-stat"><b>'+t.draw+'</b><span>Draws</span></div>'+
    '<div class="rc-stat"><b>'+pct(t)+'%</b><span>Win rate</span></div>'+
    '<div class="rc-stat"><b>'+streak()+'</b><span>Current streak</span></div></div>';
  /* per game bars */
  h+='<div class="rc-per">';
  GAMES.forEach(function(G){var tt=tally(all.filter(function(r){return r.g===G[0];}));var n=tt.win+tt.loss+tt.draw+tt.other;if(!n)return;
    var w=Math.round(100*tt.win/n),d=Math.round(100*tt.draw/n),l=Math.max(0,100-w-d);
    h+='<div class="rc-prow"><span class="rc-pn"><span aria-hidden="true">'+G[1]+'</span> <span>'+G[2]+'</span></span><span class="rc-bar" aria-hidden="true"><i class="w" style="width:'+w+'%"></i><i class="d" style="width:'+d+'%"></i><i class="l" style="width:'+l+'%"></i></span><span class="rc-pt"><span>'+tt.win+'</span>–<span>'+tt.loss+'</span>–<span>'+tt.draw+'</span></span></div>';});
  h+='</div>';
  /* filters */
  h+='<div class="rc-filters"><span class="rc-chips">'+chip('g','all','All games')+GAMES.map(function(G){return chip('g',G[0],G[1]+' '+G[2],1);}).join('')+'</span>'+
     '<span class="rc-chips">'+chip('m','all','Anyone')+chip('m','cpu','🤖 Computer',1)+chip('m','friend','👥 Friends',1)+'</span></div>';
  if(!list.length)h+='<p class="rc-empty"><span>No games match this filter.</span></p>';
  var shown=V.more?list:list.slice(0,25);
  h+='<ul class="rc-list">'+shown.map(function(r){var i=R.recs.indexOf(r);return rowHTML(r,i);}).join('')+'</ul>';
  if(list.length>25&&!V.more)h+='<button type="button" class="action-btn" data-rc="more"><span>Show all</span></button>';
  h+='<div class="rc-foot"><button type="button" class="action-btn" data-rc="export"><span>Export as text</span></button> '+
    (V.clear?'<button type="button" class="action-btn rc-danger" data-rc="clear2"><span>Yes, delete all records</span></button> <button type="button" class="action-btn" data-rc="clear0"><span>Keep them</span></button>':'<button type="button" class="action-btn" data-rc="clear1"><span>Clear records</span></button>')+'</div></div>';
  return h;
}
function chip(k,v,label,emoji){var on=V[k]===v;
  if(emoji){var p=label.indexOf(' ');return'<button type="button" class="px-lm-chip'+(on?' on':'')+'" data-rc="f" data-k="'+k+'" data-v="'+v+'" aria-pressed="'+on+'"><span aria-hidden="true">'+label.slice(0,p)+'</span> <span>'+label.slice(p+1)+'</span></button>';}
  return'<button type="button" class="px-lm-chip'+(on?' on':'')+'" data-rc="f" data-k="'+k+'" data-v="'+v+'" aria-pressed="'+on+'"><span>'+label+'</span></button>';}
function rowHTML(r,i){
  var b=badge(r.r),G=gname(r.g),open=V.open===i;
  var who=r.m==='friend'?'<span aria-hidden="true">👥</span> <span>Friend</span>':'<span aria-hidden="true">🤖</span> <span>Computer</span>';
  var dd=r.d?' <span class="rc-dim">· <span>'+({easy:'Easy',normal:'Normal',hard:'Hard'}[r.d]||esc(r.d))+'</span></span>':'';
  var h='<li class="rc-row rc-'+b[2]+'"><div class="rc-main"><span class="rc-res"><span aria-hidden="true">'+b[0]+'</span> <span>'+b[1]+'</span></span> '+
   '<span class="rc-g"><span aria-hidden="true">'+G[1]+'</span> <span>'+G[2]+'</span></span> <span class="rc-who">'+who+dd+'</span> '+
   (r.early?'<span class="rc-dim">'+(r.note==='resigned'?'<span>Resigned</span>':'<span>Left unfinished</span>')+'</span> ':'')+'<span class="rc-meta"><span>'+dateStr(r.t)+'</span> · <span>'+r.n+'</span> <span>'+(r.n===1?'move':'moves')+'</span>'+(r.sc?' · <span>'+r.sc[0]+'</span>–<span>'+r.sc[1]+'</span>':'')+'</span></div>'+
   '<div class="rc-act"><button type="button" class="action-btn" data-rc="open-row" data-i="'+i+'" aria-expanded="'+open+'"><span>'+(open?'Hide':'Review')+'</span></button> '+
   '<button type="button" class="action-btn" data-rc="del" data-i="'+i+'" aria-label="Delete this record"><span aria-hidden="true">🗑️</span></button></div>';
  if(open)h+=detailHTML(r,i);
  return h+'</li>';
}

/* ---------- analysis (chess and xiangqi): how good was each of your moves? ---------- */
function analyzable(r){return r.m==='cpu'&&r.mv&&r.mv.length>1&&(r.g==='chess'||r.g==='xiangqi'||r.g==='janggi'||r.g==='shogi');}
function tierMg(l){return l>=1000?'blunder':l<=0?'best':l<=1?'good':l<=3?'inaccuracy':l<=7?'mistake':'blunder';}
/* ---- engine used for analysis: alpha-beta, capture-first ordering, quiescence, richer evaluation ---- */
var MV={p:1,n:3,b:3,r:5,q:9,k:50,s:1,a:2,e:2,h:4,c:4,g:50},DL=0,NODES=0;
function evC(b){
  var t=evaluateBoard(b),r,c,p,pf=[0,0],pw=[[],[]],wk=null,bk=null,bishops=[0,0],queens=0,rooks=[];
  for(c=0;c<8;c++){pw[0][c]=[];pw[1][c]=[];}
  for(r=0;r<8;r++)for(c=0;c<8;c++){p=b[r][c];if(!p)continue;var w=p.c==='w'?0:1;
    if(p.t==='p')pw[w][c].push(r);else if(p.t==='b')bishops[w]++;else if(p.t==='q')queens++;else if(p.t==='r')rooks.push([r,c,w]);else if(p.t==='k'){if(w)bk=[r,c];else wk=[r,c];}}
  for(c=0;c<8;c++){
    pw[0][c].forEach(function(r){var adv=6-r,pass=true,d,x;t+=adv*5;
      for(d=-1;d<=1;d++){x=c+d;if(x<0||x>7)continue;for(var q=0;q<pw[1][x].length;q++)if(pw[1][x][q]<r)pass=false;}
      if(pass)t+=15+adv*adv*3;});
    pw[1][c].forEach(function(r){var adv=r-1,pass=true,d,x;t-=adv*5;
      for(d=-1;d<=1;d++){x=c+d;if(x<0||x>7)continue;for(var q=0;q<pw[0][x].length;q++)if(pw[0][x][q]>r)pass=false;}
      if(pass)t-=15+adv*adv*3;});
    if(pw[0][c].length>1)t-=12*(pw[0][c].length-1);
    if(pw[1][c].length>1)t+=12*(pw[1][c].length-1);
  }
  if(bishops[0]>=2)t+=25;if(bishops[1]>=2)t-=25;
  rooks.forEach(function(x){var own=pw[x[2]][x[1]].length,opp=pw[1-x[2]][x[1]].length,v=own===0?(opp===0?14:8):0;t+=x[2]?-v:v;});
  if(queens){ // king safety while queens are on
    if(wk){var s0=0;for(var d=-1;d<=1;d++){var x=wk[1]+d;if(x<0||x>7)continue;if(b[wk[0]-1]&&b[wk[0]-1][x]&&b[wk[0]-1][x].t==='p'&&b[wk[0]-1][x].c==='w')s0++;}t+=s0*10;if(wk[0]<6)t-=25;if(wk[0]===7&&wk[1]>=3&&wk[1]<=4)t-=10;}
    if(bk){var s1=0;for(var d2=-1;d2<=1;d2++){var x2=bk[1]+d2;if(x2<0||x2>7)continue;if(b[bk[0]+1]&&b[bk[0]+1][x2]&&b[bk[0]+1][x2].t==='p'&&b[bk[0]+1][x2].c==='b')s1++;}t-=s1*10;if(bk[0]>1)t+=25;if(bk[0]===0&&bk[1]>=3&&bk[1]<=4)t+=10;}
  }else{ // endgame: the king should come to the centre
    if(wk)t+=(3-Math.max(Math.abs(3.5-wk[0]),Math.abs(3.5-wk[1])))*6;
    if(bk)t-=(3-Math.max(Math.abs(3.5-bk[0]),Math.abs(3.5-bk[1])))*6;
  }
  return t;
}
function evX(b){
  var t=xqEvaluateBoard(b),r,c,p;
  for(r=0;r<10;r++)for(c=0;c<9;c++){p=b[r][c];if(!p)continue;var sg=p.c==='r'?1:-1,v=0;
    if(p.t==='a'||p.t==='e')v=12;
    else if(p.t==='h')v=(4-Math.abs(c-4))*4+((r>=2&&r<=7)?6:0);
    else if(p.t==='c')v=(4-Math.abs(c-4))*3;
    else if(p.t==='r'){v=(p.c==='r'?r<=4:r>=5)?10:0;}
    t+=sg*v;}
  return t;
}
function ev(xq,b){return xq?evX(b):evC(b);}
function qs(xq,gs,a,b,mx,qd){
  var st=ev(xq,gs.board);
  if(qd<=0)return st;
  if(mx){if(st>=b)return st;if(st>a)a=st;}else{if(st<=a)return st;if(st<b)b=st;}
  var gen=xq?xqGenerateLegalMoves:generateLegalMoves,app=xq?xqApplyMove:applyMove,ms=gen(gs).filter(function(m){return!!gs.board[m.to[0]][m.to[1]];});
  ms.forEach(function(m){var t=gs.board[m.to[0]][m.to[1]];m.o=MV[t.t]*10-(MV[gs.board[m.from[0]][m.from[1]].t]||0);});
  ms.sort(function(x,y){return y.o-x.o;});
  var v=st,i,u;
  for(i=0;i<ms.length;i++){u=qs(xq,app(gs,ms[i]),a,b,!mx,qd-1);
    if(mx){if(u>v)v=u;if(v>a)a=v;}else{if(u<v)v=u;if(v<b)b=v;}
    if(b<=a)break;}
  return v;
}
function mmo(xq,gs,d,a,b,mx){
  if((++NODES&511)===0&&DL&&Date.now()>DL)throw 'timeout';
  var gen=xq?xqGenerateLegalMoves:generateLegalMoves,app=xq?xqApplyMove:applyMove,ms=gen(gs);
  if(d===0||!ms.length){
    if(!ms.length)return xq?(gs.turn==='r'?-1e5-d:1e5+d):(inCheck(gs.board,gs.turn)?(gs.turn==='w'?-1e5-d:1e5+d):0);
    return qs(xq,gs,a,b,mx,3);
  }
  ms.forEach(function(m){var t=gs.board[m.to[0]][m.to[1]];m.o=t?10+MV[t.t]-(MV[gs.board[m.from[0]][m.from[1]].t]||0)/10:(m.promotion?9:0);});
  ms.sort(function(x,y){return y.o-x.o;});
  var i,v;
  if(mx){v=-Infinity;for(i=0;i<ms.length;i++){v=Math.max(v,mmo(xq,app(gs,ms[i]),d-1,a,b,false));a=Math.max(a,v);if(b<=a)break;}}
  else{v=Infinity;for(i=0;i<ms.length;i++){v=Math.min(v,mmo(xq,app(gs,ms[i]),d-1,a,b,true));b=Math.min(b,v);if(b<=a)break;}}
  return v;
}
window.__mmo=mmo;
var AKEY='tb-an-v2';
function loadAN(){try{var o=JSON.parse(localStorage.getItem(AKEY)||'{}');if(o&&typeof o==='object')Object.keys(o).forEach(function(k){AN[k]=o[k];});}catch(e){}}
function saveAN(){try{var ids=R.recs.map(function(x){return x.id;}),keep={};
  ids.forEach(function(id){if(AN[id]&&Object.keys(keep).length<25)keep[id]=AN[id];});localStorage.setItem(AKEY,JSON.stringify(keep));}catch(e){}}
loadAN();
/* ---- win-chance based scoring ---- */
function wpOf(cp){cp=Math.max(-3000,Math.min(3000,cp));return 50+50*(2/(1+Math.exp(-0.00368208*cp))-1);}
function cpEq(v){return Math.abs(v)>=9e4?(v>0?3000:-3000):v;}
function tierW(w){return w<=2?'best':w<=5?'good':w<=10?'inaccuracy':w<=20?'mistake':'blunder';}
function accW(w){return Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*w)-3.1668));}
/* finish an entry from mover-perspective best/actual scores (raw engine units, cp-like) */
function fin(en,bestM,actM,i,scale){
  var b=cpEq(bestM)/scale,a=cpEq(actM)/scale,w=Math.max(0,wpOf(b)-wpOf(a));
  en.w=Math.round(w*10)/10;en.l=Math.max(0,Math.round(b-a));en.t=tierW(w);
  en.mt=(Math.abs(bestM)>=9e4||Math.abs(actM)>=9e4)?1:0;
  en.mm=(actM<=-9e4&&bestM>-9e4)?1:0;     // your move walked into a forced mate
  en.fm=(bestM>=9e4&&actM<9e4)?1:0;       // you had a forced mate and let it go
  var sg=(i%2===0?1:-1);en.e=Math.max(-1500,Math.min(1500,Math.round(sg*a)));en.wp=Math.round(wpOf(sg*a)*10)/10;
  en.k=kindOf(en,i);return en;
}
function kindOf(e,i){return e.mm?'matedby':e.fm?'fmate':e.bmate?'mate':(e.bcap&&!e.cap)?'win':e.allow?'hang':e.fork?'fork':e.bcastle?'castle':e.bpromo?'promo':(e.bchk&&!e.pchk)?'check':i<14?'open':'gen';}
var VAL={chess:{p:1,n:3,b:3,r:5,q:9,k:99},xiangqi:{s:1,a:2,e:2,h:4,c:4,r:9,g:99}};
function ctx(g){var xq=g==='xiangqi';return{xq:xq,chk:xq?xqInCheck:inCheck,gen:xq?xqGenerateLegalMoves:generateLegalMoves,app:xq?xqApplyMove:applyMove,mm:function(g,d,a,b,m){return mmo(xq,g,d,a,b,m);},nm:xq?xsq:sq,first:xq?'r':'w',
  pseudo:xq?function(b,t){return xqGeneratePseudoMoves({board:b,turn:t});}:function(b,t){return generatePseudoMoves({board:b,turn:t,rights:{wK:false,wQ:false,bK:false,bQ:false},ep:null});}};}
/* evaluate one move of a game at a given search depth */
function evalMove(g,gs,m,d,i){
  var C=ctx(g),L=C.gen(gs),act=null,sc=[];
  L.forEach(function(x){var ng=C.app(gs,x),v=C.mm(ng,d,-Infinity,Infinity,ng.turn===C.first);sc.push([x,v]);if(x.from[0]===m[0]&&x.from[1]===m[1]&&x.to[0]===m[2]&&x.to[1]===m[3])act=v;});
  if(act===null)return null;
  var max=gs.turn===C.first,best=sc[0];sc.forEach(function(p){if(max?p[1]>best[1]:p[1]<best[1])best=p;});
  var mv=L.filter(function(x){return x.from[0]===m[0]&&x.from[1]===m[1]&&x.to[0]===m[2]&&x.to[1]===m[3]});
  var pick=mv.filter(function(x){return x.promotion==='q';})[0]||mv[0];
  var bm=best[0],bg=C.app(gs,bm),pg=C.app(gs,pick),tg=gs.board[m[2]][m[3]],btg=gs.board[bm.to[0]][bm.to[1]],bp=gs.board[bm.from[0]][bm.from[1]];
  var ent={b:C.nm(bm.from[0],bm.from[1])+' → '+C.nm(bm.to[0],bm.to[1]),bm:[bm.from[0],bm.from[1],bm.to[0],bm.to[1]],
    pc:gs.board[m[0]][m[1]].t,cap:tg?tg.t:null,bcap:btg?btg.t:null,bpc:bp.t,
    bmate:C.gen(bg).length===0&&C.chk(bg.board,bg.turn),bchk:C.chk(bg.board,bg.turn),pchk:C.chk(pg.board,pg.turn),bcastle:!!bm.castle,bpromo:!!bm.promotion};
  var sgn=max?1:-1,loss=Math.max(0,sgn*(best[1]-act));
  if(loss>=150){
    var bs=null,bv=null;C.gen(pg).forEach(function(x){var q=C.app(pg,x),v=C.mm(q,1,-Infinity,Infinity,q.turn===C.first);if(bv===null||(pg.turn===C.first?v>bv:v<bv)){bv=v;bs=x;}});
    if(bs){var vt=pg.board[bs.to[0]][bs.to[1]];if(vt)ent.allow={p:vt.t,mv:C.nm(bs.from[0],bs.from[1])+' → '+C.nm(bs.to[0],bs.to[1])};}
  }
  try{var V0=VAL[g],me=gs.turn,att={};C.pseudo(bg.board,me).forEach(function(x){if(x.from[0]===bm.to[0]&&x.from[1]===bm.to[1]){var t=bg.board[x.to[0]][x.to[1]];if(t&&t.c!==me&&(V0[t.t]>V0[bp.t]||V0[t.t]>=99))att[x.to[0]+','+x.to[1]]=1;}});
    if(Object.keys(att).length>=2&&!ent.bcap)ent.fork=true;}catch(e){}
  fin(ent,sgn*best[1],sgn*act,i,1);
  return{ent:ent,pick:pick,pg:pg};
}
/* opening-theory positions (chess and xiangqi) */
var BOOK={};
function bkey(g,gs){return gs.turn+gs.board.map(function(r){return r.map(function(p){return p?p.c+p.t:'.';}).join('');}).join('/');}
function bookSet(g){
  if(BOOK[g])return BOOK[g];var set={};
  try{var list=g==='chess'?opnChessAll():OPN_XIANGQI;
    list.forEach(function(o){var ln=o[3];if(!ln)return;var pl=g==='chess'?opnChessPlay(ln):opnXqPlay(ln);(pl.states||[]).forEach(function(st,k){if(k>0)set[bkey(g,st)]=1;});});}catch(e){}
  return BOOK[g]=set;
}
async function analyzeMg(r){
  var jg=r.g==='janggi',E=mgEngine(r.g),pos=jg?jgNew():sgNew(),out=[],snaps=[],N=Math.min(r.mv.length,120),M=100000,S=jg?jgSearch:sgSearch,nm=jg?jgSquareName:sgSquareName,SC=jg?2:1;
  function txt(m){return m[0]>=100?'drop → '+nm(m[1]):nm(m[0])+' → '+nm(m[1]);}
  function scan(p,m,depth,ms){
    var st=E.status(p),L=st.moves||[],act=null,best=null,bm=null,info={nodes:0,abort:false,deadline:Date.now()+ms};
    if(!L.length)return null;
    for(var k=0;k<L.length;k++){var x=L[k],u=E.doM(p,x),v=-S(p,depth,-M*2,M*2,1,info);E.undo(p,u);
      if(best===null||v>best){best=v;bm=x;}
      if(x[0]===m[0]&&x[1]===m[1]&&(x[2]||0)===(m[2]||0))act=v;}
    if(act===null||info.abort)return null;
    return{best:best,act:act,bm:bm};
  }
  function ent(p,m,sc,i){
    var bm=sc.bm,tg=jg?p.b[m[1]]:(m[0]<100?p.b[m[1]]:0),btg=jg?p.b[bm[1]]:(bm[0]<100?p.b[bm[1]]:0);
    var c=E.clone(p);E.doM(c,bm);var s2=E.status(c);
    var en={b:txt(bm),cap:tg?1:null,bcap:btg?1:null,bmate:!!(s2.over&&s2.winner===p.turn)};
    return fin(en,sc.best,sc.act,i,SC);
  }
  for(var i=0;i<N;i++){
    var m=r.mv[i],sc=scan(pos,m,1,3000);if(!sc)break;
    snaps.push(E.clone(pos));out.push(ent(pos,m,sc,i));
    E.doM(pos,m);
    ANB={id:r.id,k:i+1,n:N};if(i%3===0){render();await new Promise(function(z){setTimeout(z,0);});}
  }
  /* second and third look: re-check the biggest slips with deeper searches */
  var par=(r.h===-1?1:0),flag=out.map(function(x,i){return[x,i];}).filter(function(p){return(p[1]%2)===par&&p[0].w>=5;}).sort(function(a,b){return b[0].w-a[0].w;}).slice(0,8);
  for(var f=0;f<flag.length;f++){
    ANB={id:r.id,k:f+1,n:flag.length,deep:1};render();await new Promise(function(z){setTimeout(z,0);});
    var ii=flag[f][1],sc2=scan(snaps[ii],r.mv[ii],2,2500);
    if(sc2){var e2=ent(snaps[ii],r.mv[ii],sc2,ii);e2.deep=1;out[ii]=e2;
      if(f<3&&e2.w>=5){var sc3=scan(snaps[ii],r.mv[ii],3,5000);if(sc3){var e3=ent(snaps[ii],r.mv[ii],sc3,ii);e3.deep=2;out[ii]=e3;}}}
  }
  return out;
}
async function analyze(r){
  if(r.g==='janggi'||r.g==='shogi')return analyzeMg(r);
  var C=ctx(r.g),gs=C.xq?initialXiangqiGS():initialChessGS(),out=[],snaps=[],N=Math.min(r.mv.length,120),book=bookSet(r.g),inBook=true;
  for(var i=0;i<N;i++){
    var m=r.mv[i],ev=null;
    if(inBook){ // still in opening theory? then the move is fine and needs no search
      var L0=C.gen(gs).filter(function(x){return x.from[0]===m[0]&&x.from[1]===m[1]&&x.to[0]===m[2]&&x.to[1]===m[3];});
      if(L0.length){var ng0=C.app(gs,L0.filter(function(x){return x.promotion==='q';})[0]||L0[0]);
        if(book[bkey(r.g,ng0)]){snaps.push(gs);out.push({l:0,w:0,t:'best',k:'book',e:0,wp:50,bk:1});gs=ng0;continue;}}
      inBook=false;
    }
    var dp=((i%2)===(r.h===-1?1:0))?2:1;DL=Date.now()+8000;try{ev=evalMove(r.g,gs,m,dp,i);}catch(x){ev=null;}DL=0;
    if(!ev){try{ev=evalMove(r.g,gs,m,1,i);}catch(x2){ev=null;}}
    if(!ev)break;
    snaps.push(gs);out.push(ev.ent);gs=ev.pg;
    ANB={id:r.id,k:i+1,n:N};if(i%3===0){render();await new Promise(function(z){setTimeout(z,0);});}
  }
  /* second look: re-check your biggest slips with a deeper search */
  var par=(r.h===-1?1:0),flag=out.map(function(x,i){return[x,i];}).filter(function(p){return(p[1]%2)===par&&p[0].w>=5&&!p[0].bk;}).sort(function(a,b){return b[0].w-a[0].w;}).slice(0,C.xq?1:4);
  for(var f=0;f<flag.length;f++){
    ANB={id:r.id,k:f+1,n:flag.length,deep:1};render();await new Promise(function(z){setTimeout(z,0);});
    var ii=flag[f][1],e3=null;
    DL=Date.now()+(C.xq?14000:9000);try{e3=evalMove(r.g,snaps[ii],r.mv[ii],3,ii);}catch(x){}DL=0;
    if(e3){e3.ent.deep=1;out[ii]=e3.ent;}
  }
  return out;
}
var TIERN={best:'Best move',good:'Good move',inaccuracy:'Inaccuracy',mistake:'Mistake',blunder:'Blunder'};
var PN={chess:{p:'a pawn',n:'a knight',b:'a bishop',r:'a rook',q:'a queen',k:'a king'},xiangqi:{g:'a general',a:'an advisor',e:'an elephant',h:'a horse',r:'a chariot',c:'a cannon',s:'a soldier'}};
function pn(g,t){return(PN[g]&&PN[g][t])||'a piece';}
function acc1(x){return accW(x.w||0);}
function sideAcc(a,par){
  var n=a.length,win=Math.max(2,Math.min(8,Math.floor(n/10))),wps=[50].concat(a.map(function(x){return x.wp===undefined?50:x.wp;})),sw=0,sa=0,sh=0,c=0;
  for(var i=0;i<n;i++){if((i%2)!==par)continue;
    var seg=wps.slice(i,i+win+1),mu=avg(seg),sd=Math.sqrt(avg(seg.map(function(v){return(v-mu)*(v-mu);}))),w=Math.max(1.5,Math.min(8,sd)),ac=accW(a[i].w||0);
    sw+=w;sa+=w*ac;sh+=1/Math.max(ac,8);c++;}
  return c?Math.round(((sa/sw)+(c/sh))/2):null;
}
function avg(a){return a.length?a.reduce(function(x,y){return x+y;},0)/a.length:0;}
var KINDN={mate:'Missed checkmates',win:'Missed captures',hang:'Pieces left unprotected',fork:'Missed forks',castle:'Late castling',promo:'Missed promotions',check:'Missed checks',open:'Opening play',gen:'Quiet positional moves'};
function mineOf(rec){var a=AN[rec.id];if(!a)return null;var par=(rec.h===-1?1:0);return a.filter(function(x,i){x.i=i;return(i%2)===par;});}
function accOf(rec){var a=AN[rec.id];return a&&a.length?sideAcc(a,(rec.h===-1?1:0)):null;}
function trendHTML(r){
  var rs=R.recs.filter(function(x){return x.g===r.g&&AN[x.id];}).sort(function(x,y){return(x.t||0)-(y.t||0);});
  if(rs.length<2)return'';
  var ac=rs.map(accOf),n=ac.length,last=ac[n-1],prev=ac[n-2],mean=Math.round(avg(ac)),W=240,H=50;
  var pts=ac.map(function(v,i){return[(n===1?W/2:6+i*(W-12)/(n-1)),H-4-(v/100)*(H-8)];});
  var kc={};rs.forEach(function(x){(mineOf(x)||[]).forEach(function(e){if(e.t==='mistake'||e.t==='blunder')kc[e.k||'gen']=(kc[e.k||'gen']||0)+1;});});
  var top=Object.keys(kc).sort(function(x,y){return kc[y]-kc[x];})[0];
  var h='<h4 class="rc-h"><span>Across your analysed games</span></h4><p><span>Average accuracy</span> <b>'+mean+'%</b> · <span>latest</span> <b>'+last+'%</b> · '+
    (last>prev?'<span>up</span> <b>'+(last-prev)+'</b> <span>points on the game before</span>':last<prev?'<span>down</span> <b>'+(prev-last)+'</b> <span>points on the game before</span>':'<span>level with the game before</span>')+'</p>'+
    '<svg viewBox="0 0 '+W+' '+H+'" class="rc-spark" role="img" aria-label="Accuracy trend"><polyline fill="none" stroke="#5b7f6a" stroke-width="2" points="'+pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1);}).join(' ')+'"/>'+
    pts.map(function(p,i){return'<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+(i===n-1?4:2.5)+'" fill="'+(i===n-1?'#2f5f46':'#5b7f6a')+'"/>';}).join('')+'</svg>';
  if(top)h+='<p><span>Your most common big mistake:</span> <b><span>'+KINDN[top]+'</span></b></p>';
  return h;
}
function textReport(r){
  var a=AN[r.id];if(!a)return'';var m=mineOf(r),acc=accOf(r),L=['Seven Boards — game report ('+gname(r.g)[2]+')','Your accuracy: '+acc+'%','Your moves: '+m.length];
  ['best','good','inaccuracy','mistake','blunder'].forEach(function(k){L.push(TIERN[k]+': '+m.filter(function(x){return x.t===k;}).length);});
  m.filter(function(x){return x.t==='mistake'||x.t==='blunder';}).sort(function(x,y){return y.l-x.l;}).slice(0,5).forEach(function(x){
    L.push('Move '+(Math.floor(x.i/2)+1)+' ('+TIERN[x.t]+'): better was '+x.b+(x.bmate?' (checkmate)':''));});
  return L.join('\n');
}
function withArrow(r,k,svg){
  try{if(!V.arrow||!AN[r.id]||(r.g!=='chess'&&r.g!=='xiangqi'))return svg;var e=AN[r.id][k];if(!e||!e.bm)return svg;
    var f,t;if(r.g==='chess'){var s=44;f=[e.bm[1]*s+s/2,e.bm[0]*s+s/2];t=[e.bm[3]*s+s/2,e.bm[2]*s+s/2];}
    else{var X=function(c){return 24+c*40;},Y=function(y){return 24+y*40;};f=[X(e.bm[1]),Y(e.bm[0])];t=[X(e.bm[3]),Y(e.bm[2])];}
    var dx=t[0]-f[0],dy=t[1]-f[1],len=Math.sqrt(dx*dx+dy*dy)||1,ux=dx/len,uy=dy/len,hx=t[0]-ux*10,hy=t[1]-uy*10;
    var arrow='<g opacity=".85" pointer-events="none"><line x1="'+f[0]+'" y1="'+f[1]+'" x2="'+hx+'" y2="'+hy+'" stroke="#1f8f4e" stroke-width="6" stroke-linecap="round"/>'+
      '<polygon fill="#1f8f4e" points="'+t[0]+','+t[1]+' '+(hx-uy*9)+','+(hy+ux*9)+' '+(hx+uy*9)+','+(hy-ux*9)+'"/></g>';
    var i=svg.lastIndexOf('</svg>');return svg.slice(0,i)+arrow+svg.slice(i);}catch(x){return svg;}
}
function resumeFrom(r,k){
  var xq=r.g==='xiangqi',gen=xq?xqGenerateLegalMoves:generateLegalMoves,app=xq?xqApplyMove:applyMove,gs=xq?initialXiangqiGS():initialChessGS();
  for(var i=0;i<k;i++){var m=r.mv[i],L=gen(gs).filter(function(x){return x.from[0]===m[0]&&x.from[1]===m[1]&&x.to[0]===m[2]&&x.to[1]===m[3];});if(!L.length)return;
    gs=app(gs,L.filter(function(x){return x.promotion==='q';})[0]||L[0]);}
  if(gs.turn!==(xq?'r':'w'))return;
  if(xq)initPlayXiangqi();else initPlayChess();
  state.play[r.g].gs=gs;state.play.game=r.g;state.section='play';V.on=false;render();window.scrollTo(0,0);
}
var LES={chess:{matedby:12,fmate:12,mate:12,win:8,hang:8,fork:14,castle:9,promo:19,check:11,open:24},xiangqi:{matedby:12,fmate:12,mate:12,win:8,hang:20,fork:19,check:12,open:25},janggi:{matedby:13,fmate:13,mate:13,win:22},shogi:{matedby:14,fmate:14,mate:14}};
function lessonFor(g,k){var n=LES[g]&&LES[g][k];return n?n-1:-1;}
function lessonBtn(g,k){var i=lessonFor(g,k);if(i<0)return'';var t='';try{var L=atlasLessons(g)[i];t=L&&(L.title||L.t||L.name||L[0])||'';}catch(e){}
  return t?' <button type="button" class="action-btn rc-study" data-rc="lesson" data-g="'+g+'" data-l="'+i+'"><span>Study:</span> <span>'+esc(String(t))+'</span></button>':'';}
function reasonHTML(r,x){
  var g=r.g,k=x.k||'gen',h='<span>Better was</span> <b>'+esc(x.b)+'</b>';
  if(k==='matedby')return'<span>Your move allowed a forced checkmate.</span> '+h;
  if(k==='fmate')return'<span>You had a forced checkmate here.</span> '+h;
  if(k==='mate')return h+' <span>— checkmate!</span>';
  if(k==='win')return h+', <span>winning</span> <span>'+pn(g,x.bcap)+'</span>';
  if(k==='hang'&&x.allow)return'<span>Your move let the opponent capture</span> <span>'+pn(g,x.allow.p).replace(/^an? /,'')+'</span> <b>'+esc(x.allow.mv)+'</b>. '+h;
  if(k==='fork')return h+', <span>which attacks two valuable pieces at once (a fork).</span>';
  if(k==='castle')return h+', <span>castling to tuck your king away safely.</span>';
  if(k==='promo')return h+', <span>promoting your pawn.</span>';
  if(k==='check')return h+' <span>(gives check)</span>';
  if(k==='open')return'<span>In the opening, develop your pieces and take the centre.</span> '+h;
  return h+', <span>which keeps a stronger position.</span>';
}
function anHTML(r){
  var a=AN[r.id];
  if(ANB&&ANB.id===r.id)return'<p class="rc-dim" role="status"><span>'+(ANB.deep?'Double-checking your biggest slips…':'Analyzing…')+'</span> <b>'+ANB.k+'</b> <span>of</span> <b>'+ANB.n+'</b></p>';
  if(!a)return'<p><button type="button" class="action-btn" data-rc="analyze" data-id="'+r.id+'"><span>Analyze my moves</span></button> <span class="rc-dim"><span>Checks each of your moves against the computer\'s best choice and writes a full game report.</span></span></p>';
  var par=(r.h===-1?1:0),g=r.g,mine=[],theirs=[];
  a.forEach(function(x,i){x.i=i;((i%2)===par?mine:theirs).push(x);});
  var cnt={best:0,good:0,inaccuracy:0,mistake:0,blunder:0};mine.forEach(function(x){cnt[x.t]++;});
  var myAcc=sideAcc(a,par),thAcc=sideAcc(a,1-par),bookN=mine.filter(function(x){return x.bk;}).length;
  var verdict=myAcc>=90?'Excellent game':myAcc>=75?'Strong game':myAcc>=55?'Decent game':myAcc>=35?'Plenty to learn from':'A rough game';
  var h='<div class="rc-an"><h4 class="rc-h"><span>Game report</span></h4>';
  h+='<div class="rc-acc"><div class="rc-acc-b"><b>'+myAcc+'%</b><span>Your accuracy</span></div>'+
     '<div class="rc-acc-b"><b>'+thAcc+'%</b><span>Computer accuracy</span></div>'+
     '<div class="rc-acc-b"><b>'+mine.length+'</b><span>Your moves</span></div></div>';
  h+='<p><b><span>'+verdict+'</span></b></p>';
  h+='<p class="rc-dim"><b>'+'<span>Your moves:</span></b> '+Object.keys(cnt).map(function(k){return'<span class="rc-t rc-t-'+k+'"><span>'+TIERN[k]+'</span> <b>'+cnt[k]+'</b></span>';}).join(' ')+'</p>';
  if(bookN>=2)h+='<p class="rc-dim"><b>'+bookN+'</b> <span>of your opening moves followed known opening theory.</span></p>';
  /* phases */
  if(mine.length>=6){
    var n3=Math.ceil(mine.length/3),ph=[['Early game',mine.slice(0,n3)],['Middle game',mine.slice(n3,2*n3)],['Late game',mine.slice(2*n3)]].filter(function(p){return p[1].length;});
    h+='<h4 class="rc-h"><span>By phase</span></h4><table class="rc-tab"><tbody>'+ph.map(function(p){
      var bad=p[1].filter(function(x){return x.t==='mistake'||x.t==='blunder';}).length;
      return'<tr><th scope="row"><span>'+p[0]+'</span></th><td><b>'+Math.round(avg(p[1].map(acc1)))+'%</b></td><td>'+
        '<span class="rc-bar"><i style="width:'+Math.round(avg(p[1].map(acc1)))+'%"></i></span></td><td class="rc-dim">'+(bad?'<b>'+bad+'</b> <span>big '+(bad===1?'mistake':'mistakes')+'</span>':'<span>No big mistakes</span>')+'</td></tr>';}).join('')+'</tbody></table>';
  }
  /* evaluation graph */
  if(a.length>=4&&a[0].e!==undefined){
    var sc=500,sgn=par===0?1:-1,W=320,H=90,pts=a.map(function(x,i){var v=Math.max(-1,Math.min(1,sgn*x.e/sc));return[(i+1)/a.length*(W-12)+6,H/2-v*(H/2-8)];});
    h+='<h4 class="rc-h"><span>How the game swung</span></h4><svg viewBox="0 0 '+W+' '+H+'" class="rc-graph" role="img" aria-label="Evaluation graph"><rect width="'+W+'" height="'+H+'" fill="#faf5e6"/>'+
      '<line x1="0" x2="'+W+'" y1="'+H/2+'" y2="'+H/2+'" stroke="#b9ad90" stroke-dasharray="3 3"/>'+
      '<polyline fill="none" stroke="#5b7f6a" stroke-width="2" points="'+pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1);}).join(' ')+'"/>'+
      a.map(function(x,i){var bad=(i%2)===par&&(x.t==='mistake'||x.t==='blunder');return(bad?'<circle cx="'+pts[i][0].toFixed(1)+'" cy="'+pts[i][1].toFixed(1)+'" r="3.5" fill="'+(x.t==='blunder'?'#c0392b':'#d98c2b')+'"/>':'')+'<circle data-rc="goto" data-k="'+(i+1)+'" cx="'+pts[i][0].toFixed(1)+'" cy="'+pts[i][1].toFixed(1)+'" r="6" fill="transparent" style="cursor:pointer"/>';}).join('')+'</svg>'+
      '<p class="rc-dim rc-gl"><span>Up is better for you, down is better for the computer. Orange and red dots are your mistakes and blunders; tap a dot to see the position.</span></p>';
  }
  /* key moments */
  var key=mine.filter(function(x){return x.t==='mistake'||x.t==='blunder'||x.t==='inaccuracy';}).sort(function(x,y){return y.l-x.l;}).slice(0,5);
  if(key.length){
    h+='<h4 class="rc-h"><span>Key moments</span></h4><ol class="rc-key">'+key.map(function(x){
      var played=r.tx&&r.tx[x.i]?esc(String(r.tx[x.i]).replace(/^(You|AI): /,'')):'';
      return'<li><p><span class="rc-t rc-t-'+x.t+'"><span>'+TIERN[x.t]+'</span></span> <span>Move</span> <b>'+(Math.floor(x.i/2)+1)+'</b>'+(played?' · <span>You played</span> <b>'+played+'</b>':'')+
        (x.l>=30&&!x.mt?' · <span>cost about</span> <b>'+(x.l/100).toFixed(1)+'</b> <span>pawns</span>':'')+'</p><p>'+reasonHTML(r,x)+
        ' <button type="button" class="action-btn" data-rc="goto" data-k="'+x.i+'"><span>Show the position</span></button>'+
        (g==='chess'||g==='xiangqi'?' <button type="button" class="action-btn" data-rc="resume" data-k="'+x.i+'"><span>Play on from here</span></button>':'')+lessonBtn(g,x.k)+
        (x.deep?' <span class="rc-dim rc-deep"><span>Confirmed by a deeper search</span></span>':'')+'</p></li>';}).join('')+'</ol>';
  }else h+='<p><span>No mistakes worth a closer look. Well played!</span></p>';
  /* advice */
  var tips=[],gave=mine.filter(function(x){return x.allow;}).length,missed=mine.filter(function(x){return x.bcap&&!x.cap&&x.w>=8;}).length,
      missMate=mine.filter(function(x){return(x.bmate||x.fm)&&x.w>=10;}).length,big=mine.filter(function(x){return x.t==='mistake'||x.t==='blunder';});
  if(missMate)tips.push('<span>You had a checkmate available</span> <b>'+missMate+'</b> <span>time(s). Before each move, look for checks first.</span>');
  if(gave)tips.push('<span>You left a piece to be captured</span> <b>'+gave+'</b> <span>time(s). Before you move, ask what the move leaves unprotected.</span>');
  if(missed)tips.push('<span>You passed up a free capture</span> <b>'+missed+'</b> <span>time(s). Check every capture the computer could make, and every one you can.</span>');
  if(mine.length>=6&&big.length){var cp={};big.forEach(function(x){var k=mine.indexOf(x)<mine.length/3?'Early game':mine.indexOf(x)<2*mine.length/3?'Middle game':'Late game';cp[k]=(cp[k]||0)+1;});
    var wk=Object.keys(cp).sort(function(x,y){return cp[y]-cp[x];})[0];tips.push('<span>Most of your big mistakes came in the</span> <b>'+wk+'</b>.');}
  if(!big.length&&mine.length>=6)tips.push('<span>No big mistakes: keep playing at a harder level to keep improving.</span>');
  if(cnt.best+cnt.good>=mine.length*0.7)tips.push('<span>Most of your moves matched the computer\'s choice. Nicely done.</span>');
  if(tips.length)h+='<h4 class="rc-h"><span>What to work on</span></h4><ul class="rc-tips">'+tips.map(function(t){return'<li>'+t+'</li>';}).join('')+'</ul>';
  var kc={};big.concat(mine.filter(function(x){return x.t==='inaccuracy';})).forEach(function(x){if(lessonFor(g,x.k)>=0)kc[x.k]=(kc[x.k]||0)+1;});
  var ks=Object.keys(kc).sort(function(x,y){return kc[y]-kc[x];}).slice(0,2);
  if(ks.length)h+='<p><b><span>Study next</span></b>'+ks.map(function(k){return lessonBtn(g,k);}).join('')+'</p>';
  h+=trendHTML(r);
  h+='<p><button type="button" class="action-btn" data-rc="copy" data-id="'+r.id+'"><span>Copy report as text</span></button></p>';
  h+='<p class="rc-dim"><span>Accuracy compares each move with the computer\'s best choice by how much it changes your winning chances. The computer searches several moves ahead, so treat the result as a guide, not a verdict.</span></p>';
  return h+'</div>';
}
/* ---------- replay ---------- */
function canBoard(r){return r.mv&&(r.g==='chess'||r.g==='xiangqi'||r.g==='go'||r.g==='gomoku'||r.g==='janggi'||r.g==='shogi');}
function detailHTML(r,i){
  var h='<div class="rc-detail">';
  if(r.m==='friend'){
    var idx=friendIdx(r);
    h+=(idx>=0?'<p><button type="button" class="action-btn" data-rc="friend-rep" data-i="'+i+'"><span>▶ Replay this game</span></button></p>':'<p class="rc-dim"><span>The replay of this friend game is no longer stored. Only the 12 most recent friend replays are kept.</span></p>');
    if(r.note)h+='<p class="rc-dim">'+esc(r.note)+'</p>';
    return h+'</div>';
  }
  var k=Math.max(0,Math.min(r.n,V.k));
  if(canBoard(r)){
    h+='<div class="rc-board">'+withArrow(r,k,boardAt(r,k))+'</div>'+
     '<div class="rc-ctl"><button type="button" class="action-btn" data-rc="step" data-d="-999" aria-label="Start">⏮</button><button type="button" class="action-btn" data-rc="step" data-d="-1" aria-label="Back">◀</button>'+
     '<span class="rc-pos"><span>Move</span> <b>'+k+'</b> <span>of</span> <b>'+r.n+'</b></span>'+
     '<button type="button" class="action-btn" data-rc="step" data-d="1" aria-label="Next">▶</button><button type="button" class="action-btn" data-rc="step" data-d="999" aria-label="End">⏭</button></div>';
  }
  if(AN[r.id]&&(r.g==='chess'||r.g==='xiangqi'))h+='<p><button type="button" class="action-btn" data-rc="arrow" aria-pressed="'+(!!V.arrow)+'"><span>'+(V.arrow?'Hide the best-move arrow':'Show the computer\'s best move')+'</span></button></p>';
  if(analyzable(r))h+=anHTML(r);
  if(r.tx&&r.tx.length){var an=AN[r.id];
    h+='<ol class="rc-moves">'+r.tx.map(function(t,j){var x=an&&an[j],mk=x&&j%2===0&&x.t!=='best'&&x.t!=='good'?(x.t==='inaccuracy'?' ?!':x.t==='mistake'?' ?':' ??'):'';return'<li class="'+(j+1===k?'cur':'')+'"><button type="button" class="rc-mv'+(mk?' rc-t-'+x.t:'')+'" data-rc="goto" data-k="'+(j+1)+'">'+esc(t+mk)+'</button></li>';}).join('')+'</ol>';
  }
  return h+'</div>';
}
function friendIdx(r){try{var L=duelHistList();for(var i=0;i<L.length;i++)if(L[i].game===r.g&&Math.abs((L[i].t||0)-r.t)<5000)return i;}catch(e){}return -1;}
var CG={w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
var XG={r:{g:'帥',a:'仕',e:'相',h:'傌',r:'俥',c:'炮',s:'兵'},b:{g:'將',a:'士',e:'象',h:'馬',r:'車',c:'砲',s:'卒'}};
function pawnSVG(cx,cy,s,white){
  var f=white?'#fff':'#111',st=white?'#111':'#f4ebd5',u=s/44;
  return '<g fill="'+f+'" stroke="'+st+'" stroke-width="'+(white?1.3:1)+'" stroke-linejoin="round">'
   +'<circle cx="'+cx+'" cy="'+(cy-8*u)+'" r="'+(5.2*u)+'"/>'
   +'<path d="M'+(cx-4*u)+' '+(cy-3*u)+'H'+(cx+4*u)+'L'+(cx+6.5*u)+' '+(cy+8*u)+'H'+(cx-6.5*u)+'Z"/>'
   +'<rect x="'+(cx-8.5*u)+'" y="'+(cy+8*u)+'" width="'+(17*u)+'" height="'+(4*u)+'" rx="'+(1.5*u)+'"/></g>';
}
function chessAt(r,k){
  var gs=initialChessGS(),last=null;
  for(var i=0;i<k;i++){var m=r.mv[i];var L=generateLegalMoves(gs).filter(function(x){return x.from[0]===m[0]&&x.from[1]===m[1]&&x.to[0]===m[2]&&x.to[1]===m[3];});
    if(!L.length)break;var pick=L.filter(function(x){return x.promotion==='q';})[0]||L[0];gs=applyMove(gs,pick);last=m;}
  var s=44,h='<svg viewBox="0 0 '+(s*8)+' '+(s*8)+'" class="rc-svg" role="img" aria-label="Chess board">';
  for(var y=0;y<8;y++)for(var x=0;x<8;x++){var hi=last&&((last[0]===y&&last[1]===x)||(last[2]===y&&last[3]===x));
    h+='<rect x="'+x*s+'" y="'+y*s+'" width="'+s+'" height="'+s+'" fill="'+((x+y)%2?'#A9784A':'#F4EBD5')+'"/>'+(hi?'<rect x="'+x*s+'" y="'+y*s+'" width="'+s+'" height="'+s+'" fill="#e8c33a" opacity=".45"/>':'');
    var p=gs.board[y][x];if(p)h+='<text x="'+(x*s+s/2)+'" y="'+(y*s+s*(p.t==='p'?0.73:0.76))+'" text-anchor="middle" font-family="\'Segoe UI Symbol\',\'DejaVu Sans\',\'Noto Sans Symbols 2\',serif" font-size="'+s*(p.t==='p'?0.68:0.8)+'" fill="'+(p.c==='w'?'#fff':'#111')+'" stroke="'+(p.c==='w'?'#111':'none')+'" stroke-width="'+(p.c==='w'?0.9:0)+'">'+CG.b[p.t]+'\uFE0E</text>';}
  return h+'</svg>';
}
function xqAt(r,k){
  var gs=initialXiangqiGS(),last=null;
  for(var i=0;i<k;i++){var m=r.mv[i];var L=xqGenerateLegalMoves(gs).filter(function(x){return x.from[0]===m[0]&&x.from[1]===m[1]&&x.to[0]===m[2]&&x.to[1]===m[3];});
    if(!L.length)break;gs=xqApplyMove(gs,L[0]);last=m;}
  var s=40,pad=24,W=pad*2+8*s,H=pad*2+9*s,h='<svg viewBox="0 0 '+W+' '+H+'" class="rc-svg" role="img" aria-label="Xiangqi board"><rect width="'+W+'" height="'+H+'" fill="#E2BE80" rx="6"/>';
  var X=function(c){return pad+c*s;},Y=function(y){return pad+y*s;},ln='stroke="#5a4a30" stroke-width="1"';
  for(var y=0;y<10;y++)h+='<line x1="'+X(0)+'" y1="'+Y(y)+'" x2="'+X(8)+'" y2="'+Y(y)+'" '+ln+'/>';
  for(var c=0;c<9;c++){if(c===0||c===8)h+='<line x1="'+X(c)+'" y1="'+Y(0)+'" x2="'+X(c)+'" y2="'+Y(9)+'" '+ln+'/>';else{h+='<line x1="'+X(c)+'" y1="'+Y(0)+'" x2="'+X(c)+'" y2="'+Y(4)+'" '+ln+'/><line x1="'+X(c)+'" y1="'+Y(5)+'" x2="'+X(c)+'" y2="'+Y(9)+'" '+ln+'/>';}}
  h+='<line x1="'+X(3)+'" y1="'+Y(0)+'" x2="'+X(5)+'" y2="'+Y(2)+'" '+ln+'/><line x1="'+X(5)+'" y1="'+Y(0)+'" x2="'+X(3)+'" y2="'+Y(2)+'" '+ln+'/><line x1="'+X(3)+'" y1="'+Y(7)+'" x2="'+X(5)+'" y2="'+Y(9)+'" '+ln+'/><line x1="'+X(5)+'" y1="'+Y(7)+'" x2="'+X(3)+'" y2="'+Y(9)+'" '+ln+'/>';
  if(last)[[last[0],last[1]],[last[2],last[3]]].forEach(function(q){h+='<circle cx="'+X(q[1])+'" cy="'+Y(q[0])+'" r="'+(s*0.46)+'" fill="#e8c33a" opacity=".55"/>';});
  for(var y2=0;y2<10;y2++)for(var c2=0;c2<9;c2++){var p=gs.board[y2][c2];if(!p)continue;var red=p.c==='r';
    h+='<circle cx="'+X(c2)+'" cy="'+Y(y2)+'" r="'+(s*0.42)+'" fill="#F7EBCF" stroke="'+(red?'#B22':'#222')+'" stroke-width="2"/><text x="'+X(c2)+'" y="'+(Y(y2)+s*0.16)+'" text-anchor="middle" font-size="'+s*0.46+'" font-weight="700" fill="'+(red?'#B22':'#222')+'">'+XG[p.c][p.t]+'</text>';}
  return h+'</svg>';
}
function stoneBoard(n,cells,last,label,star){
  var s=n>15?22:30,pad=s,W=pad*2+(n-1)*s,h='<svg viewBox="0 0 '+W+' '+W+'" class="rc-svg" role="img" aria-label="'+label+'"><rect width="'+W+'" height="'+W+'" fill="#DDB56A" rx="6"/>';
  for(var i=0;i<n;i++)h+='<line x1="'+pad+'" y1="'+(pad+i*s)+'" x2="'+(pad+(n-1)*s)+'" y2="'+(pad+i*s)+'" stroke="#5a4a30" stroke-width="1"/><line x1="'+(pad+i*s)+'" y1="'+pad+'" x2="'+(pad+i*s)+'" y2="'+(pad+(n-1)*s)+'" stroke="#5a4a30" stroke-width="1"/>';
  (star||[]).forEach(function(q){h+='<circle cx="'+(pad+q[1]*s)+'" cy="'+(pad+q[0]*s)+'" r="2.5" fill="#5a4a30"/>';});
  cells.forEach(function(c){h+='<circle cx="'+(pad+c[1]*s)+'" cy="'+(pad+c[0]*s)+'" r="'+(s*0.46)+'" fill="'+(c[2]==='black'?'#111':'#f6f6f2')+'" stroke="#333" stroke-width="1"/>';});
  if(last)h+='<circle cx="'+(pad+last[1]*s)+'" cy="'+(pad+last[0]*s)+'" r="'+(s*0.2)+'" fill="none" stroke="#e33" stroke-width="2"/>';
  return h+'</svg>';
}
function goAt(r,k){
  var b=emptyGoBoard(19),ko=null,last=null,col='black';
  for(var i=0;i<k;i++){var m=r.mv[i];if(m){var t=tryPlaceStone(b,m[0],m[1],col,ko);if(t&&t.legal){b=t.board;ko=t.koPoint;last=m;}}else{ko=null;}col=col==='black'?'white':'black';}
  var cells=[];for(var y=0;y<19;y++)for(var x=0;x<19;x++)if(b[y][x])cells.push([y,x,b[y][x]]);
  var st=[];[3,9,15].forEach(function(a){[3,9,15].forEach(function(c){st.push([a,c]);});});
  return stoneBoard(19,cells,last,'Go board',st);
}
function gomokuAt(r,k){
  var cells=[],last=null;for(var i=0;i<k;i++){var m=r.mv[i];cells.push([m[0],m[1],m[2]]);last=m;}
  return stoneBoard(15,cells,last,'Gomoku board',[[7,7]]);
}
function mgAt(r,k){
  var pos=r.g==='janggi'?jgNew():sgNew(),E=mgEngine(r.g),last=[];
  for(var i=0;i<k;i++){var m=r.mv[i];try{E.doM(pos,m);last=r.g==='janggi'?[m[0],m[1]]:[m[0]>=100?-1:m[0],m[1]];}catch(e){break;}}
  var o={last:last,flip:r.h===-1};
  return'<div class="rc-mgwrap">'+(r.g==='janggi'?jgBoardSVG(pos.b,o):sgBoardSVG(pos.b,o))+'</div>';
}
function boardAt(r,k){
  try{return r.g==='chess'?chessAt(r,k):r.g==='xiangqi'?xqAt(r,k):r.g==='go'?goAt(r,k):r.g==='gomoku'?gomokuAt(r,k):mgAt(r,k);}catch(e){return'';}
}
/* ---------- clicks ---------- */
function exportText(){
  var L=['Seven Boards — game records',''];
  R.recs.forEach(function(r){var G=gname(r.g);L.push('['+new Date(r.t).toISOString().slice(0,16).replace('T',' ')+'] '+G[2]+' · '+(r.m==='friend'?'friend':'computer'+(r.d?' ('+r.d+')':''))+' · '+badge(r.r)[1]+' · '+r.n+' moves');
    if(r.tx&&r.tx.length)L.push('  '+r.tx.join(' | '));});
  return L.join('\n');
}
function doExport(){
  try{var blob=new Blob([exportText()],{type:'text/plain'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='seven-boards-games.txt';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);}catch(e){}
}
var app=document.getElementById('app');
app.addEventListener('click',function(ev){
  var b=ev.target.closest&&ev.target.closest('[data-rc]');if(!b)return;
  ev.preventDefault();ev.stopPropagation();
  var a=b.dataset.rc;
  if(a==='open'){V.on=true;V.open=-1;}
  else if(a==='play'){V.on=false;}
  else if(a==='f'){V[b.dataset.k]=b.dataset.v;V.open=-1;V.more=false;}
  else if(a==='more'){V.more=true;}
  else if(a==='open-row'){var i=+b.dataset.i;V.open=V.open===i?-1:i;V.k=V.open>=0?R.recs[i].n:0;}
  else if(a==='step'){var r=R.recs[V.open];if(r){var d=+b.dataset.d;V.k=d<=-999?0:d>=999?r.n:Math.max(0,Math.min(r.n,V.k+d));}}
  else if(a==='goto'){V.k=+b.dataset.k;}
  else if(a==='del'){R.recs.splice(+b.dataset.i,1);V.open=-1;save();}
  else if(a==='clear1'){V.clear=true;}
  else if(a==='clear0'){V.clear=false;}
  else if(a==='clear2'){R.recs=[];V.clear=false;V.open=-1;save();}
  else if(a==='export'){doExport();return;}
  else if(a==='arrow'){V.arrow=!V.arrow;}
  else if(a==='lesson'){V.on=false;atlasOpenLesson(b.dataset.g,+b.dataset.l);return;}
  else if(a==='resume'){var rs0=R.recs[V.open];if(rs0){resumeFrom(rs0,+b.dataset.k);return;}}
  else if(a==='copy'){var rc0=R.recs.filter(function(x){return x.id===b.dataset.id;})[0],tx0=rc0?textReport(rc0):'';
    try{navigator.clipboard.writeText(tx0).then(function(){b.firstChild.textContent='Copied!';},function(){});}catch(e2){var ta=document.createElement('textarea');ta.value=tx0;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e3){}ta.remove();}
    return;}
  else if(a==='analyze'){var rr0=R.recs.filter(function(x){return x.id===b.dataset.id;})[0];if(rr0&&!ANB){analyze(rr0).then(function(o){AN[rr0.id]=o;ANB=null;saveAN();render();}).catch(function(){ANB=null;render();});}}
  else if(a==='friend-rep'){var rr=R.recs[+b.dataset.i],ix=rr?friendIdx(rr):-1;if(ix>=0){V.on=false;duelReplayOpen(ix);return;}}
  render();
},true);

/* a visible entry in the main menu */
(function(){
  var bar=document.querySelector('.area-bar');if(!bar||bar.querySelector('[data-rc-nav]'))return;
  var b=document.createElement('button');b.type='button';b.className='areabtn';b.setAttribute('data-rc-nav','1');
  b.innerHTML='<span aria-hidden="true">📒</span> <span>My games</span>';
  b.addEventListener('click',function(){if(state.mode==='adventure'&&typeof modeSwitch==='function')modeSwitch('learning');state.section='play';V.on=true;V.open=-1;render();window.scrollTo(0,0);});
  bar.appendChild(b);
})();
/* leaving the Play page and coming back should start on the game itself */
/* a game that ends early (resigned or left unfinished) */
function finishEarly(g,result,note){
  try{var o=state.play[g],a=MG[g]&&MG[g].game,rec=(g==='janggi'||g==='shogi')?(a&&!a.__rec?mkMg(g,result):null):(o&&!o.__rec?mkCpu(g,result):null);
    if(!rec||rec.n<1)return false;
    if(g==='janggi'||g==='shogi'){if(a)a.__rec=1;}else if(o)o.__rec=1;
    rec.note=note||'';rec.early=1;add(rec);return true;}catch(e){return false;}
}
window.tbRecords={finishEarly:finishEarly,all:function(){return R.recs.slice();},show:function(){state.section='play';V.on=true;render();}};
})();
