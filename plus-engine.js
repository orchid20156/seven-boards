/* Seven Boards: stronger chess engine + win-chance bar.
   The search core lives in plus-engine-core.js (alpha-beta, transposition table, quiescence, pruning, mobility/outpost/pawn-structure evaluation).
   Here it drives the computer opponent, the move grading, and a live win-chance bar (analysed in a background worker, getting deeper as you watch). */
(function(){
'use strict';
if(typeof generateLegalMoves!=='function'||typeof initialChessGS!=='function'||typeof state==='undefined'||typeof SBCore!=='function')return;
var E=SBCore(),MATE=30000;
function toAppMove(from,to,gs){
  var list=generateLegalMoves(gs),i;
  for(i=0;i<list.length;i++){var a=list[i];if(a.from[0]===from[0]&&a.from[1]===from[1]&&a.to[0]===to[0]&&a.to[1]===to[1])return a;}
  return null;
}
function analyse(gs,opts){var r=E.analyse(gs,opts);r.move=r.from?toAppMove(r.from,r.to,gs):null;return r;}
function quickScore(gs,d){return E.quickScore(gs,d);}
function winPct(cp){return E.winPct(cp);}
function posKey(gs){var s='',r,c,p;for(r=0;r<8;r++)for(c=0;c<8;c++){p=gs.board[r][c];s+=p?p.c+p.t:'.';}return s+gs.turn+(gs.rights.wK?'K':'')+(gs.rights.wQ?'Q':'')+(gs.rights.bK?'k':'')+(gs.rights.bQ?'q':'');}
window.SBE={analyse:analyse,winPct:winPct,perft:E.perft,legalCount:E.legalCount,old:function(){return window.__oldChoose;}};

/* ================= hook the engine into the app ================= */
var origChoose=window.__oldChoose=window.chooseAIMove,origMinimax=window.minimax,origEval=window.evaluateBoard;
window.minimax=function(gs,depth){try{return quickScore(gs,depth);}catch(e){return origMinimax.apply(this,arguments);}};
window.chooseAIMove=function(gs,diff,hist){
  if(diff==='easy'||typeof SBE==='undefined')return origChoose(gs,diff,hist);
  var legal=generateLegalMoves(gs);if(!legal.length)return null;
  if(hist&&typeof getBookMove==='function'){var bk=getBookMove(hist,gs);if(bk)return bk;}
  try{
    var r=analyse(gs,{ms:diff==='hard'?1400:350,depth:diff==='hard'?12:5,hist:hist});
    if(r.move){var after=applyMove(gs,r.move);evalCache[posKey(after)]={cp:r.cp,depth:r.depth,mate:r.mate,final:r.depth>=12};return r.move;}
  }catch(e){}
  return origChoose(gs,diff,hist);
};

/* ================= win-chance bar ================= */
var evalCache={},worker=null,reqId=0,workerOK=typeof Worker!=='undefined'&&typeof Blob!=='undefined'&&typeof URL!=='undefined';
function killWorker(){if(worker){try{worker.terminate();}catch(e){}worker=null;}}
function startWorker(){
  try{
    var src='var E=('+SBCore.toString()+')();onmessage=function(e){var d=e.data;try{E.analyse(d.gs,{ms:d.ms,depth:d.depth,hist:null,onDepth:function(r){postMessage({id:d.id,p:r});}});}catch(x){}postMessage({id:d.id,done:1});};';
    var url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
    worker=new Worker(url);worker.onerror=function(){workerOK=false;killWorker();};return true;
  }catch(e){workerOK=false;worker=null;return false;}
}
// score a position: a quick answer at once, then deeper answers as the background search finishes each depth
function evalFor(gs,onUpdate){
  var k=posKey(gs),c=evalCache[k];
  if(c&&c.final){onUpdate(c);return;}
  if(c)onUpdate(c);
  function got(r,fin){var v={cp:r.cp,depth:r.depth,mate:r.mate,final:!!fin,best:r.from?{from:r.from,to:r.to}:null};var o=evalCache[k];if(!o||v.depth>=o.depth||fin){evalCache[k]=v;onUpdate(v);}}
  if(workerOK){
    killWorker();if(startWorker()){
      var id=++reqId,w=worker;
      w.onmessage=function(e){var d=e.data;if(d.id!==id)return;if(d.p)got(d.p,d.p.depth>=18||d.p.mate);else if(d.done){var o=evalCache[k];if(o)o.final=true;}};
      w.postMessage({id:id,gs:gs,ms:3500,depth:18});return;
    }
  }
  setTimeout(function(){var r;try{r=E.analyse(gs,{ms:600,depth:10});}catch(e){return;}got(r,true);},30);
}
function barFill(v){
  var el=document.getElementById('sb-wp');if(!el||!v)return;
  var w=winPct(v.cp),wn=Math.round(w);
  el.querySelector('[data-wp=w]').textContent=wn+'%';el.querySelector('[data-wp=b]').textContent=(100-wn)+'%';
  el.querySelector('.sb-wp-bar i').style.width=w.toFixed(1)+'%';
  var sc=v.mate?(v.cp>0?'M+':'M\u2212'):(v.cp>=0?'+':'\u2212')+(Math.abs(v.cp)/100).toFixed(1);
  el.querySelector('[data-wp=s]').textContent=sc;el.querySelector('[data-wp=d]').textContent=v.depth;
  el.classList.toggle('fast',!v.final);
}
function barHTML(){
  return '<div class="sb-wp" id="sb-wp"><div class="sb-wp-top"><span>White <b data-wp="w">\u2013</b></span><span class="sb-wp-note"><span>Engine estimate</span> <b data-wp="s"></b> <span>Depth</span> <b data-wp="d"></b></span><span>Black <b data-wp="b">\u2013</b></span></div><div class="sb-wp-bar"><i style="width:50%"></i><u></u></div></div>';
}
function styleOnce(){
  if(document.getElementById('sb-wp-css'))return;var s=document.createElement('style');s.id='sb-wp-css';
  s.textContent='.sb-wp{max-width:min(100%,520px);margin:8px 0 10px;font-size:13px}.sb-wp-top{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin-bottom:4px;flex-wrap:wrap}.sb-wp-note{opacity:.7;font-size:12px}.sb-wp-bar{position:relative;height:12px;border-radius:7px;background:#2b2522;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}.sb-wp-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#fffdf6,#e6dcc4);transition:width .45s ease}.sb-wp-bar u{position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(128,128,128,.7)}.sb-wp.fast{opacity:.8}'+
  '.sb-wg{max-width:min(100%,520px);margin:10px 0}.sb-wg svg{width:100%;height:auto;display:block;background:rgba(0,0,0,.04);border-radius:8px}.sb-wg-t{font-size:13px;margin-bottom:4px}';
  document.head.appendChild(s);
}
function updateBar(){
  var c=state.play&&state.play.chess;if(!c||!document.getElementById('sb-wp'))return;
  var gs=c.gs;
  if(c.status&&c.status.over){
    var res=c.status.result||'',cp=res.indexOf('w-wins')===0||res==='w-wins-checkmate'?MATE:res.indexOf('b-wins')===0?-MATE:0;
    barFill({cp:cp,depth:0,mate:Math.abs(cp)>0});return;}
  evalFor(gs,function(v){ // ignore stale answers
    var cur=state.play&&state.play.chess;if(!cur||cur.gs!==gs)return;barFill(v);});
}

/* ================= win-chance graph after the game ================= */
var wgBusy=0;
function graphFill(){
  var c=state.play&&state.play.chess,box=document.getElementById('sb-wg');
  if(!c||!box||!c.status.over||!c.moveHistory.length)return;
  var id=c.moveHistory.length+':'+(c.log&&c.log.length||0),tok=++wgBusy,gs=initialChessGS(),pts=[50],i=0,hist=c.moveHistory;
  function step(){
    if(tok!==wgBusy||!document.getElementById('sb-wg'))return;
    if(i>=hist.length){draw();return;}
    var mv=hist[i],lm=generateLegalMoves(gs).filter(function(x){return x.from[0]===mv.from[0]&&x.from[1]===mv.from[1]&&x.to[0]===mv.to[0]&&x.to[1]===mv.to[1];})[0];
    if(!lm){draw();return;}
    gs=applyMove(gs,lm);i++;
    var st=getGameStatus(gs);
    if(st.over){var r=st.result||'';pts.push(r.indexOf('w-wins')===0?100:r.indexOf('b-wins')===0?0:50);draw();return;}
    var k=posKey(gs),cc=evalCache[k];
    if(cc&&cc.depth>=7){pts.push(winPct(cc.cp));setTimeout(step,0);return;}
    var a=E.analyse(gs,{ms:130,depth:9});evalCache[k]={cp:a.cp,depth:a.depth,mate:a.mate};pts.push(winPct(a.cp));
    setTimeout(step,0);
  }
  function draw(){
    var el=document.getElementById('sb-wg');if(!el||tok!==wgBusy)return;
    var W=480,H=120,n=pts.length,pathD='',i2;
    for(i2=0;i2<n;i2++){var x=n>1?i2/(n-1)*W:0,y=H-pts[i2]/100*H;pathD+=(i2?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);}
    el.querySelector('.sb-wg-body').innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"><line x1="0" y1="'+H/2+'" x2="'+W+'" y2="'+H/2+'" stroke="#888" stroke-dasharray="4 4" stroke-width="1"/><path d="'+pathD+' L'+W+' '+H+' L0 '+H+'Z" fill="rgba(240,230,200,.55)"/><path d="'+pathD+'" fill="none" stroke="#7a4a21" stroke-width="2"/></svg>';
  }
  step();
}
function graphHTML(){return '<div class="sb-wg" id="sb-wg"><div class="sb-wg-t">White\u2019s winning chances through the game</div><div class="sb-wg-body"></div></div>';}

/* wrap the chess play screen */
var origRender=window.renderPlayChess;
if(typeof origRender==='function'){
  window.renderPlayChess=function(){
    styleOnce();
    var h=origRender.apply(this,arguments),c=state.play&&state.play.chess;
    h=h.replace('<div class="board-holder">',barHTML()+'<div class="board-holder">');
    if(c&&c.status&&c.status.over&&c.moveHistory&&c.moveHistory.length>1){
      var idx=h.indexOf('<div class="move-log');
      h=idx>0?h.slice(0,idx)+graphHTML()+h.slice(idx):h+graphHTML();
    }
    setTimeout(function(){updateBar();if(document.getElementById('sb-wg'))graphFill();},0);
    return h;
  };
}
})();
