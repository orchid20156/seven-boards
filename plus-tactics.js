/* Seven Boards: Tactics trainer. A "Tactics" page with themed one-move exercises for every game.
   Positions live in plus-tactics-data.js (checked with the game engines before they were added). */
(function(){
'use strict';
if(typeof state==='undefined'||typeof render!=='function'||!window.TAC_DATA)return;
var KEY='tb-tac-v1';
var P={done:{}};
try{var z=JSON.parse(localStorage.getItem(KEY)||'null');if(z&&z.done)P=z;}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(P));}catch(e){}}
var GAMES=[['chess','Chess','♞'],['xiangqi','Xiangqi','🐴'],['janggi','Janggi','🛡️'],['shogi','Shogi','⛩️'],['go','Go','⚫'],['gomoku','Gomoku','🔴'],['cc','Chinese Checkers','🔷']];
var THEMES={
 fork:{t:'Fork (double attack)',i:'A fork is one move that attacks two enemy pieces at the same time. Your opponent can only save one of them, so you win the other. Look for a move where a single piece attacks two targets that are valuable or unprotected.',w:'One piece now attacks two targets at once. The opponent can only save one, so you win material.',h:'Look for a square where one piece can attack two enemy pieces at the same time.'},
 discovered:{t:'Discovered attack',i:'Move one piece out of the way so that the piece behind it suddenly attacks. The piece you moved can make a threat of its own, so your opponent faces two threats at once.',w:'Moving this piece uncovered an attack from the piece behind it, while the moved piece made a threat of its own.',h:'Look for a piece that is blocking a friendly piece, and move it with a threat.'},
 skewer:{t:'Skewer',i:'A skewer attacks a valuable piece along a line. When it has to move, the piece behind it is left to be captured.',w:'The valuable piece in front had to move away, so the piece behind it was captured.',h:'Look for a line where a valuable piece has another piece standing behind it.'},
 pin:{t:'Pin',i:'A pinned piece cannot move without exposing a more valuable piece behind it. Attack the pinned piece again and it is hard to defend.',w:'The pinned piece could not move without losing the piece behind it, so it was won.',h:'Look for a line where an enemy piece stands in front of a more valuable one.'},
 win:{t:'Win material',i:'Not every tactic has a name. Before you move, ask what the opponent cannot defend. A quiet move can create a threat that cannot be parried, and you pick up material a move later.',w:'The quiet move created a threat the opponent could not meet, so you win material next move.',h:'Look for a quiet move that attacks something the opponent cannot defend.'},
 backrank:{t:'Back-rank mate',i:'When a king is stuck behind its own pawns on the back rank, one rook or queen check along that rank can be checkmate. Check whether the king has any escape square first.',w:'The king was trapped behind its own pawns, so the check along the back rank could not be answered.',h:'Look for a check along the back rank where the king has no square to run to.'},
 hanging:{t:"Free piece",i:"Before anything fancy, check what is left unprotected. If an enemy piece has no defender, you can take it for free. Always ask: if I capture, can they capture back?",w:"That piece had no defender, so capturing it cost nothing.",h:"Look for an enemy piece that nothing else protects."},
 captureup:{t:"Trade up",i:"Capturing a more valuable piece with a less valuable one wins material, even if the opponent takes back. Compare what you win with what you lose.",w:"You gave up a less valuable piece for a more valuable one, so the trade won material.",h:"Look for a cheap piece of yours that can capture a stronger enemy piece."},
 capturecheck:{t:"Capture with check",i:"A capture that also gives check is hard to meet: the opponent must deal with the check first, so they usually cannot take back or save anything else.",w:"The capture also gave check, so the opponent had no time to answer the capture.",h:"Find a capture that also attacks the king."},
 checkwin:{t:"Winning check",i:"A check forces the opponent to respond. Choose a check that, after the reply, leaves another piece of theirs attacked and hanging.",w:"The check forced a reply, and then you could win material.",h:"Look for a check that also attacks something else."},
 promote:{t:"Promotion",i:"A piece that reaches the far side can be promoted into a much stronger piece. Look for a promotion that cannot be stopped, or one that wins material at once.",w:"Promoting made the piece far stronger, and it decided the position.",h:"Look for a piece that can reach the last rows and promote."},
 escape:{t:"Save your piece",i:"Tactics are also about not losing your own pieces. When one of your pieces is attacked, find the move that saves it and still keeps everything else safe.",w:"The attacked piece moved to safety, so nothing was lost.",h:"Check which of your pieces is attacked, then find a safe square for it."},
 stopmate:{t:"Stop the mate threat",i:"Before attacking, check what your opponent threatens. If they threaten checkmate next move, you must stop it first: capture, block, or give the king room.",w:"That move stopped the checkmate threat.",h:"If it were the opponent's turn, which move would checkmate you?"},
 dropwin:{t:"Drop a piece",i:"In Shogi, captured pieces can be dropped back onto the board anywhere. A good drop can attack two things at once or win material with a threat.",w:"Dropping the piece from your hand created a threat the opponent could not meet.",h:"Look at your hand. Which piece, dropped where, attacks something?"},
 capture:{t:"Capture a stone in atari",i:"A group in atari has only one liberty. Play on its last liberty and it is captured. Always check for stones you can take before looking at anything else.",w:"That was the last liberty, so the stones were captured.",h:"Find the white stones that have just one liberty left."},
 net:{t:"Net",i:"Sometimes a group cannot be caught by atari, because it would just run. Instead, play a quiet move one step away, so every direction it tries to escape is closed, like a net.",w:"The quiet move closed every escape route, so White could not run.",h:"Do not play atari. Play a move that stops the group from running anywhere."},
 extend:{t:"Extend to escape",i:"When your group is in atari, you can extend to get more liberties. Check that after extending, it has enough liberties to survive.",w:"Extending gave the group enough liberties that it could not be caught.",h:"Which move gives your group the most liberties?"},
 savecap:{t:"Save by capturing",i:"The best way to rescue a group in atari may be to capture the stone that is attacking it. Capturing removes the danger and gives your group new liberties.",w:"Capturing the attacking stones freed your group.",h:"Is one of the stones that attacks you itself in atari?"},
 counter:{t:"Counter-atari",i:"If your group is in atari, you may put the attackers in atari instead. White must save their own stones first, and that gives you time.",w:"Your atari forced White to save their own stones, which saved your group.",h:"Find a move that puts one of the attacking white groups in atari."},
 race:{t:"Capturing race",i:"When two groups fight, each with few liberties, whoever fills the other's liberties first wins. Count the liberties of both groups before you move.",w:"You had enough liberties to win the race, and your move reduced White's liberties first.",h:"Count the liberties of both groups, then find the move that reduces White's."},
 connect:{t:"Connect",i:"Two of your groups with a weakness between them can be cut apart and captured. When the cutting point is dangerous, connect it.",w:"Connecting removed the cutting point, so neither group could be attacked.",h:"Find the point where White could cut your groups apart."},
 five:{t:"Make five",i:"The goal of the game: five stones in a row wins. When you have four in a row with an open end, complete it.",w:"That completed five in a row.",h:"Find your row of four with an empty point at one end."},
 blockfour:{t:"Block a four",i:"If your opponent has four in a row with one empty point, they win next move. Block that point immediately; nothing else matters.",w:"Blocking the empty end stopped White from making five.",h:"Find White's four and the one empty point that completes it."},
 threethree:{t:"Double three",i:"A stone that makes two open threes at once cannot be defended against: the opponent can stop only one, and the other becomes an open four.",w:"One stone made two open threes. White could block only one.",h:"Find a point where two of your lines of two cross, each with open ends."},
 fourfour:{t:"Double four",i:"A stone that makes two fours at once threatens five in two places. The opponent can block only one.",w:"One stone made two fours, so there were two different ways to make five.",h:"Look for a point that completes fours on two different lines."},
 vcf:{t:"Win with a chain of fours",i:"A four forces your opponent to block. Chain fours so each forced block leaves you a new four, until one move makes two threats at once.",w:"Each four forced a block, and the last one created two threats that could not both be stopped.",h:"Play a four that forces White to block, then look for the next four."},
 blockfourthree:{t:"Stop a four-three",i:"Defence means seeing the opponent's best move. If White has a point that would make a four and an open three, take that point yourself (or break one of the lines) first.",w:"You took the key point, so White's four-three was gone.",h:"Find White's strongest point: where would one white stone make a four and a three?"},
 blockthreethree:{t:"Stop a double three",i:"If White has a point that would make two open threes at once, take it first or break one of the lines before White plays it.",w:"You took the key point, so White could no longer make two open threes.",h:"Find the point where two of White's lines cross."},
 advance:{t:"Go the furthest",i:"Each turn, aim to move a marble as far forward as it can go, using hops. Red marbles travel up the board. Count how many rows each hop gains.",w:"That move gained the most ground in one turn.",h:"Count how many rows each hop would gain."},
 bridge:{t:"Build a bridge",i:"Marbles standing in a row with gaps become bridges for hops. A quiet move that sets up a long hop for next turn can be better than a short hop now. Red marbles travel up the board.",w:"That move set up a long chain of hops for the next turn.",h:"Look for a move that creates stepping stones for your next jump."},
 ccblock:{t:"Block the opponent",i:"Your marbles can also stand in the way. Look at the opponent's best hop (blue travels down the board), and put a marble where it breaks their chain.",w:"Your marble broke the opponent's longest chain.",h:"Find the opponent's longest hop chain and the hole it needs."},
 rear:{t:"Bring up the last marble",i:"The marble left furthest behind is usually the slowest to arrive. Use a hop to bring it forward in one big move. Red marbles travel up the board.",w:"The rearmost marble made the biggest jump.",h:"Look at the marble farthest from the goal and find its best hop."},
 defend:{t:"Protect your piece",i:"Sometimes the best move is quiet: your piece is attacked, and instead of running away you add a defender. If the attacker takes, you take back and nothing is lost.",w:"Now the attacked piece was protected, so capturing it would have cost the opponent material.",h:"Look at which of your pieces is attacked. Can another piece protect it?"},
 xqhorse:{t:"Horse tactics",i:"The horse jumps in an L shape, but a piece right next to it blocks the jump (hobbling the horse). Look for squares where your horse attacks several pieces, and watch for blockers.",w:"The horse jumped to a square where it attacked more than the opponent could defend.",h:"Check each square your horse can reach and list what it would attack there."},
 xqcannon:{t:"Cannon tactics",i:"The cannon moves like a chariot but captures by jumping over exactly one piece, called the screen. Moving a cannon so that a new screen appears can attack a piece nobody expected.",w:"The cannon found a screen to jump over and attacked a piece that could not be saved.",h:"Look for a line with exactly one piece between your cannon and a target."},
 xqchariot:{t:"Chariot tactics",i:"The chariot is the most powerful piece and moves any distance along open lines. Use open files and ranks, and look for targets that are not protected.",w:"The chariot used an open line to attack something the opponent could not defend.",h:"Look for an open file or rank where your chariot can reach an enemy piece."},
 mate3:{t:"Mate in three",i:"A forced mate in three moves. Usually each move is a check, and each reply is forced. Work out the opponent's possible replies before you commit.",w:"Every reply was forced, and the third move was checkmate.",h:"Look for a chain of checks that takes away the king's squares one by one."},
 combo:{t:"Combination",i:"In a real game the best move often starts a short combination: you play a move, your opponent has to reply, and then you win material. Look two moves ahead, and check what the opponent's best defence is.",w:"Your first move left the opponent no good defence, and the second move won material.",h:"Do not only look at captures. Ask what your opponent must do after each check or threat."},
 kill:{t:"Kill the group",i:"A group needs two separate eyes to live. Find the vital point: the move that stops White from making two eyes. Read each White reply before you play.",w:"That vital point left White unable to make two eyes, so the group dies.",h:"Look at the empty space inside the group. Which point would White need to make two eyes?"},
 live:{t:"Make life",i:"Your group in the corner is surrounded. To live you must make two separate eyes. Find the point that gives you two eyes whatever White does.",w:"You made two separate eyes, so the group lives.",h:"Count the empty points inside your group. Where can you split them into two eyes?"},
 goescape:{t:"Escape (not the obvious extension)",i:"When your group is nearly surrounded, simply extending can fail (it may be caught in a ladder). Look for a move that works with your other stones, or that changes the fight first.",w:"That move saved the group where a simple extension would have failed.",h:"Try the simple extension in your head. Does White catch you? Then look for another way."},
 throwin:{t:"Throw-in",i:"A throw-in is a sacrifice that puts a stone into atari on purpose. It reduces the opponent's liberties or breaks up their eye shape, so a later move can capture.",w:"The sacrificed stone took away White's liberties, and the capture followed.",h:"Which point reduces White's liberties even though your stone will be captured?"},
 cut:{t:"Cut",i:"Two enemy groups that are only joined at a diagonal point can be cut apart. After the cut, one of them has too few liberties and can be captured.",w:"The cut separated the two groups, and one of them could not escape.",h:"Find the point where two white groups touch diagonally."},
 squeeze:{t:"Squeeze the liberties",i:"Some groups cannot be captured by atari, but they can be squeezed: reduce their liberties from the outside in the right order so that every escape fails. Read the whole sequence before you play.",w:"Each move took away a liberty in the right order, so White ran out of ways to escape.",h:"Do not rush to atari. Which liberty must be taken first so White cannot make more?"},
 mate1:{t:'Checkmate in one',i:'The most important tactic is the one that ends the game. Look at every check, and ask: can the king capture the checking piece, step away, or can another piece block? If the answer to all three is no, it is checkmate.',w:'The king was attacked and had no way out: it could not move, capture or block, so it is checkmate.',h:'Look at the checks. Which one leaves the king with no escape square?'},
 snapback:{t:'Snapback',i:'A snapback is a sacrifice that looks like a mistake. You put a stone into atari on purpose. When White captures it, White\'s own stones end up with a single liberty, and you play on the same point again and capture more than you gave.',w:'White captured the sacrificed stone, but that left White\'s stones in atari. Playing again on the same point captured more.',h:'Look for a point where your stone would be in atari, but the stones that capture it would be left with one liberty.'},
 block:{t:'Stop an open three',i:'Defence matters too. When your opponent has an open three, the next move makes an open four that cannot be stopped. Block one end now, while you still can.',w:'Blocking here stopped White from making an open four, so White has no winning threat left.',h:'Find White\'s row of three with both ends open, and play at one of its ends.'},
 mate2:{t:"Mate in two",i:"Find a move that forces checkmate on your next move, whatever the opponent replies. Start with the checks, then look at quiet moves that leave the king no escape.",w:"Every reply the opponent had was answered by checkmate.",h:"Try the checks first. Then ask which move leaves the king with no defence."},
 datari:{t:'Double atari',i:'Atari means a group has only one liberty left. A double atari puts two different groups in atari with one stone, so White can only save one of them.',w:'One stone put two groups in atari at once. White can only save one, so you capture the other.',h:'Look for an empty point that touches the last liberty of two different white groups.'},
 ladder:{t:'Ladder',i:'A ladder is a chase: you keep putting the group in atari, and it keeps running with one liberty, all the way to the edge of the board. If no stone of the runner is waiting ahead, it is captured.',w:'Every time White extended, Black played atari again, and the chase ended at the edge of the board.',h:'Atari from the side that drives the stones toward the edge, and check that no friendly stone is waiting ahead.'},
 chain:{t:'Chain jumps',i:'In Chinese Checkers a marble can hop over any marble next to it into the empty hole just beyond, and keep hopping. Look for chains where each hop sets up the next one. The longest chain moves a marble furthest in a single turn.',w:'Each hop landed in a hole that made the next hop possible, so one marble travelled a long way in a single turn.',h:'Follow each hop to see where it lands, then look for the chain with the most hops.'},
 four:{t:'Open four',i:'A row of four with both ends open cannot be blocked: there are two points to make five, and your opponent can block only one. Make one by extending an open three.',w:'The row of four was open at both ends, so five could not be stopped.',h:'Find an open three and extend it so both ends stay open.'},
 fourthree:{t:'Four-three',i:'A four forces an answer. If the same stone also makes an open three, the opponent must block the four and has no time to stop the three, which becomes an open four.',w:'The same stone made a four and an open three. The four had to be blocked, so the three became an open four.',h:'Find one point that makes a four and an open three at the same time.'}
};
var STRS={move:'Your move',cont:'Correct so far! Your opponent replied. Find the next move.',ex:'Exercise',of:'of',yourMove:'Your move.',black:'Black to play.',white:'White to play.',red:'Red to play.',cho:'Blue to play.',sente:'You play from the bottom.',
 ok:'Correct!',bad:'Not quite.',again:'Try again',show:'Show answer',next:'Next exercise',back:'All tactics',done:'Theme complete!',why:'Why it works:',hint:'Hint:',
 title:'Tactics',sub:'Learn the intermediate tricks that win material and games, one move at a time. Pick a game and a theme.',ths:'themes',solved:'solved',start:'Start',review:'Review',
 handLabel:'In hand:',ccQ:'Find the best move. Tap a red marble, then where it should land.',chainQ:'Find the longest chain of jumps. Tap a red marble, then where it should land.',sentePlay:'You play the upright pieces.',yourHand:'Your hand',theirHand:"Opponent's hand",pickHand:'Tap a piece in your hand, then a square to drop it.',answerShown:'The answer is marked on the board.'};
var QS={"five": "Make five in a row.", "blockfour": "Block the four.", "four": "Make an open four (or two fours).", "block": "Stop White from making an open four.", "fourthree": "Make a four and an open three with one stone.", "threethree": "Make two open threes with one stone.", "fourfour": "Make two fours with one stone.", "blockfourthree": "Stop White's winning move (a four plus an open three).", "blockthreethree": "Stop White from making two open threes.", "vcf": "Start a winning chain of fours.", "mate2": "Checkmate in two moves, whatever the opponent does.", "mate3": "Checkmate in three moves, whatever the opponent does.", "combo": "Win material by force. Think about your opponent's best replies."};
var TS={step:0,game:'chess',th:-1,ex:0,sel:null,hand:0,res:null,cur:null,shown:false,fen:null};

/* ---------------- helpers ---------------- */
function themesOf(g){return window.TAC_DATA[g]||[];}
function dkey(g,t,i){return g+':'+themesOf(g)[t].id+':'+i;}
function solvedCount(g,t){var n=0;themesOf(g)[t].ex.forEach(function(e,i){if(P.done[dkey(g,t,i)])n++;});return n;}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function sp(s){return '<span>'+esc(s)+'</span>';}
var CH={w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
var XQ={r:{g:'帥',a:'仕',e:'相',h:'傌',r:'俥',c:'炮',s:'兵'},b:{g:'將',a:'士',e:'象',h:'馬',r:'車',c:'砲',s:'卒'}};
var JGp={1:['楚','漢'],2:['士','士'],3:['象','象'],4:['馬','馬'],5:['車','車'],6:['包','包'],7:['卒','兵']};
var SGp={1:'歩',2:'香',3:'桂',4:'銀',5:'金',6:'角',7:'飛',8:'王',9:'と',10:'杏',11:'圭',12:'全',14:'馬',15:'龍'};

/* ---------------- position set-up ---------------- */
function setup(g,ex){
  var o={g:g,ex:ex};
  if(g==='chess'||g==='xiangqi'){
    var R=g==='chess'?8:10,C=g==='chess'?8:9,b=[];
    for(var r=0;r<R;r++){b.push([]);for(var c=0;c<C;c++)b[r].push(null);}
    ex.p.forEach(function(x){b[x.r][x.c]={t:x.t,c:x.c2};});
    o.gs=g==='chess'?{board:b,turn:ex.side,rights:{wK:false,wQ:false,bK:false,bQ:false},ep:null}:{board:b,turn:ex.side};
    o.me=ex.side;
  }else if(g==='janggi'||g==='shogi'){
    var pos={b:new Int8Array(90),turn:1,ply:0};
    for(var i=0;i<90;i++)pos.b[i]=ex.b[i];
    if(g==='shogi'){pos.hands=[new Array(9).fill(0),new Array(9).fill(0)];(ex.h||[[],[]]).forEach(function(h,s){(h||[]).forEach(function(n,k){pos.hands[s][k]=n;});});}
    o.pos=pos;o.me=1;
  }else if(g==='cc'){
    o.cc={red:ex.red.map(function(p){return p.slice();}),blue:ex.blue.map(function(p){return p.slice();})};o.me='red';
  }else{
    o.me=ex.side||'black';
    if(g==='go'){var GN=ex.n||9;o.bd=new Int8Array(GN*GN);ex.black.forEach(function(p){o.bd[p[0]*GN+p[1]]=1;});ex.white.forEach(function(p){o.bd[p[0]*GN+p[1]]=-1;});o.last=null;}
  }
  return o;
}
function goGroup(b,i,N){var col=b[i],seen={},st=[i],libs={},cells=[];seen[i]=1;
  while(st.length){var x=st.pop();cells.push(x);var r=(x/N)|0,c=x%N,nb=[];
    if(r>0)nb.push(x-N);if(r<N-1)nb.push(x+N);if(c>0)nb.push(x-1);if(c<N-1)nb.push(x+1);
    nb.forEach(function(y){if(b[y]===0)libs[y]=1;else if(b[y]===col&&!seen[y]){seen[y]=1;st.push(y);}});}
  return {cells:cells,libs:Object.keys(libs).length};}
function goPlay(b0,i,col,N){if(b0[i])return null;var b=Int8Array.from(b0);b[i]=col;var r=(i/N)|0,c=i%N,nb=[];
  if(r>0)nb.push(i-N);if(r<N-1)nb.push(i+N);if(c>0)nb.push(i-1);if(c<N-1)nb.push(i+1);
  nb.forEach(function(y){if(b[y]===-col){var g=goGroup(b,y,N);if(g.libs===0)g.cells.forEach(function(x){b[x]=0;});}});
  if(goGroup(b,i,N).libs===0)return null;return b;}
var CCD=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
function ccIn(q,r){return Math.abs(q)<=4&&Math.abs(r)<=4&&Math.abs(q+r)<=4;}
function ccLegal(cur){
  var occ={};cur.cc.red.concat(cur.cc.blue).forEach(function(p){occ[p[0]+','+p[1]]=1;});var out=[];
  cur.cc.red.forEach(function(m){
    var o2={};for(var k in occ)o2[k]=1;delete o2[m[0]+','+m[1]];
    var dests={};
    CCD.forEach(function(d){var q=m[0]+d[0],r=m[1]+d[1];if(ccIn(q,r)&&!o2[q+','+r])dests[q+','+r]=[q,r];});
    var seen={},st=[m];seen[m[0]+','+m[1]]=1;
    while(st.length){var c=st.pop();CCD.forEach(function(d){var a=[c[0]+d[0],c[1]+d[1]],b=[c[0]+2*d[0],c[1]+2*d[1]];
      if(!ccIn(b[0],b[1])||!o2[a[0]+','+a[1]]||o2[b[0]+','+b[1]])return;var k=b[0]+','+b[1];
      if(!seen[k]){seen[k]=1;dests[k]=b;st.push(b);}});}
    for(var k2 in dests)out.push({f:[m[0],m[1]],t:dests[k2],raw:null});});
  return out;
}
function legal(cur){
  var g=cur.g;
  if(g==='cc')return ccLegal(cur);
  if(g==='chess')return generateLegalMoves(cur.gs).map(function(m){return {f:[m.from[0],m.from[1]],t:[m.to[0],m.to[1]],raw:m};});
  if(g==='xiangqi')return xqGenerateLegalMoves(cur.gs).map(function(m){return {f:[m.from[0],m.from[1]],t:[m.to[0],m.to[1]],raw:m};});
  var E=mgEngine(g);
  return E.legal(cur.pos).map(function(m){
    if(m[0]>=100)return {f:null,drop:m[0]-100,t:[Math.floor(m[1]/9),m[1]%9],raw:m};
    return {f:[Math.floor(m[0]/9),m[0]%9],t:[Math.floor(m[1]/9),m[1]%9],raw:m,promo:m[2]||0};});
}
function mkey(m){return m.drop!=null?('d'+m.drop+','+m.t[0]+','+m.t[1]):(m.f[0]+','+m.f[1]+','+m.t[0]+','+m.t[1]);}
function applyIt(cur,m){
  if(cur.g==='cc'){cur.cc.red=cur.cc.red.map(function(p){return (p[0]===m.f[0]&&p[1]===m.f[1])?[m.t[0],m.t[1]]:p;});return;}
  if(cur.g==='chess')cur.gs=applyMove(cur.gs,m.raw);
  else if(cur.g==='xiangqi')cur.gs=xqApplyMove(cur.gs,m.raw);
  else mgEngine(cur.g).doM(cur.pos,m.raw);
}

/* ---------------- boards ---------------- */
var CS=44;
function sqBoard(cur,sel,targets,marks,R,Cn,labelFn){
  var W=Cn*CS,H=R*CS,s='<svg class="tac-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Board">';
  for(var r=0;r<R;r++)for(var c=0;c<Cn;c++){
    var dark=(r+c)%2===1,isSel=sel&&sel[0]===r&&sel[1]===c;
    s+='<rect x="'+c*CS+'" y="'+r*CS+'" width="'+CS+'" height="'+CS+'" fill="'+(isSel?'#e8c64a':dark?'#b58863':'#f0d9b5')+'" data-tac-sq="'+r+','+c+'"/>';}
  (marks||[]).forEach(function(m){s+='<rect x="'+m[1]*CS+'" y="'+m[0]*CS+'" width="'+CS+'" height="'+CS+'" fill="none" stroke="#2e8b57" stroke-width="4" pointer-events="none"/>';});
  targets.forEach(function(t){s+='<circle cx="'+(t[1]*CS+CS/2)+'" cy="'+(t[0]*CS+CS/2)+'" r="7" fill="rgba(46,139,87,.75)" pointer-events="none"/>';});
  return s;
}
function chessBoard(cur,sel,targets,marks){
  var s=sqBoard(cur,sel,targets,marks,8,8);var b=cur.gs.board;
  for(var r=0;r<8;r++)for(var c=0;c<8;c++){var p=b[r][c];if(!p)continue;
    s+='<text x="'+(c*CS+CS/2)+'" y="'+(r*CS+CS*0.78)+'" font-size="36" text-anchor="middle" fill="'+(p.c==='w'?'#fff':'#111')+'" stroke="'+(p.c==='w'?'#222':'#000')+'" stroke-width="'+(p.c==='w'?1.1:0.3)+'" paint-order="stroke" pointer-events="none">'+(CH.b[p.t])+'</text>';}
  for(var i=0;i<8;i++){s+='<text x="'+(i*CS+3)+'" y="'+(8*CS-3)+'" font-size="9" fill="#6b5a45" pointer-events="none">'+'abcdefgh'[i]+'</text><text x="'+(8*CS-9)+'" y="'+(i*CS+11)+'" font-size="9" fill="#6b5a45" pointer-events="none">'+(8-i)+'</text>';}
  return s+'</svg>';
}
function lineBoard(R,Cn,opts){
  // intersections board (xiangqi / janggi): points at (c+0.5, r+0.5)*CS
  var W=Cn*CS,H=R*CS,s='<svg class="tac-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Board"><rect width="'+W+'" height="'+H+'" fill="#e9c98f"/>';
  var x=function(c){return c*CS+CS/2;},y=function(r){return r*CS+CS/2;};
  for(var r=0;r<R;r++)s+='<line x1="'+x(0)+'" y1="'+y(r)+'" x2="'+x(Cn-1)+'" y2="'+y(r)+'" stroke="#6b4a1f" stroke-width="1.2"/>';
  for(var c=0;c<Cn;c++){
    if(opts.river&&c>0&&c<Cn-1){s+='<line x1="'+x(c)+'" y1="'+y(0)+'" x2="'+x(c)+'" y2="'+y(4)+'" stroke="#6b4a1f" stroke-width="1.2"/><line x1="'+x(c)+'" y1="'+y(5)+'" x2="'+x(c)+'" y2="'+y(R-1)+'" stroke="#6b4a1f" stroke-width="1.2"/>';}
    else s+='<line x1="'+x(c)+'" y1="'+y(0)+'" x2="'+x(c)+'" y2="'+y(R-1)+'" stroke="#6b4a1f" stroke-width="1.2"/>';}
  [[0,3],[7,3]].forEach(function(p){s+='<line x1="'+x(p[1])+'" y1="'+y(p[0])+'" x2="'+x(p[1]+2)+'" y2="'+y(p[0]+2)+'" stroke="#6b4a1f"/><line x1="'+x(p[1]+2)+'" y1="'+y(p[0])+'" x2="'+x(p[1])+'" y2="'+y(p[0]+2)+'" stroke="#6b4a1f"/>';});
  return s;
}
function ptOverlay(R,Cn,sel,targets,marks){
  var s='';
  for(var r=0;r<R;r++)for(var c=0;c<Cn;c++)s+='<rect x="'+c*CS+'" y="'+r*CS+'" width="'+CS+'" height="'+CS+'" fill="transparent" data-tac-sq="'+r+','+c+'"/>';
  (marks||[]).forEach(function(m){s+='<circle cx="'+(m[1]*CS+CS/2)+'" cy="'+(m[0]*CS+CS/2)+'" r="20" fill="none" stroke="#2e8b57" stroke-width="4" pointer-events="none"/>';});
  if(sel)s+='<circle cx="'+(sel[1]*CS+CS/2)+'" cy="'+(sel[0]*CS+CS/2)+'" r="21" fill="none" stroke="#e8a800" stroke-width="4" pointer-events="none"/>';
  targets.forEach(function(t){s+='<circle cx="'+(t[1]*CS+CS/2)+'" cy="'+(t[0]*CS+CS/2)+'" r="7" fill="rgba(46,139,87,.8)" pointer-events="none"/>';});
  return s;
}
function disc(r,c,ch,col,small){
  return '<circle cx="'+(c*CS+CS/2)+'" cy="'+(r*CS+CS/2)+'" r="19" fill="#fbf1d8" stroke="'+col+'" stroke-width="2.2" pointer-events="none"/><text x="'+(c*CS+CS/2)+'" y="'+(r*CS+CS/2+7)+'" font-size="'+(small?17:21)+'" font-weight="700" text-anchor="middle" fill="'+col+'" pointer-events="none">'+ch+'</text>';
}
function xqBoard(cur,sel,targets,marks){
  var s=lineBoard(10,9,{river:true});
  s+='<text x="'+(2*CS)+'" y="'+(4.5*CS+6)+'" font-size="18" fill="#6b4a1f" opacity=".6" text-anchor="middle" pointer-events="none">楚 河</text><text x="'+(6.5*CS)+'" y="'+(4.5*CS+6)+'" font-size="18" fill="#6b4a1f" opacity=".6" text-anchor="middle" pointer-events="none">漢 界</text>';
  var b=cur.gs.board;
  for(var r=0;r<10;r++)for(var c=0;c<9;c++){var p=b[r][c];if(p)s+=disc(r,c,XQ[p.c][p.t],p.c==='r'?'#b3261e':'#1c1c1c');}
  s+=ptOverlay(10,9,sel,targets,marks);return s+'</svg>';
}
function jgBoard(cur,sel,targets,marks){
  var s=lineBoard(10,9,{river:false});var b=cur.pos.b;
  for(var i=0;i<90;i++){var v=b[i];if(!v)continue;var r=Math.floor(i/9),c=i%9,a=Math.abs(v);
    s+=disc(r,c,JGp[a][v>0?0:1],v>0?'#1b5fa8':'#b3261e');}
  s+=ptOverlay(10,9,sel,targets,marks);return s+'</svg>';
}
function sgBoard(cur,sel,targets,marks){
  var W=9*CS,H=9*CS,s='<svg class="tac-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Board"><rect width="'+W+'" height="'+H+'" fill="#e8c27a"/>';
  for(var i=0;i<=9;i++)s+='<line x1="0" y1="'+i*CS+'" x2="'+W+'" y2="'+i*CS+'" stroke="#6b4a1f"/><line x1="'+i*CS+'" y1="0" x2="'+i*CS+'" y2="'+H+'" stroke="#6b4a1f"/>';
  var b=cur.pos.b;
  for(var k=0;k<81;k++){var v=b[k];if(!v)continue;var r=Math.floor(k/9),c=k%9,a=Math.abs(v),cx=c*CS+CS/2,cy=r*CS+CS/2,ch=(a===8&&v<0)?'玉':SGp[a],prom=a>=9;
    var pts=[[0,-19],[14,-10],[17,17],[-17,17],[-14,-10]].map(function(q){return (cx+q[0])+','+(cy+q[1]);}).join(' ');
    s+='<g'+(v<0?' transform="rotate(180 '+cx+' '+cy+')"':'')+' pointer-events="none"><polygon points="'+pts+'" fill="#f7e3b0" stroke="#6b4a1f" stroke-width="1.5"/><text x="'+cx+'" y="'+(cy+8)+'" font-size="'+(ch.length>1?15:22)+'" font-weight="700" text-anchor="middle" fill="'+(prom?'#b3261e':'#111')+'">'+ch+'</text></g>';}
  s+=ptOverlay(9,9,sel,targets,marks).replace(/r="20"/g,'r="19"');return s+'</svg>';
}
function handRow(cur,side,mineRow){
  var h=cur.pos.hands[side],out='';
  for(var k=1;k<=7;k++){if(!h[k])continue;
    var on=mineRow&&TS.hand===k;
    out+='<button type="button" class="tac-hand'+(on?' on':'')+'" '+(mineRow?'data-tac-hand="'+k+'"':'disabled')+'><span class="tac-hch">'+SGp[k]+'</span><span class="tac-hn">×'+h[k]+'</span></button>';}
  return out||'<span class="tac-none">—</span>';
}
function ccBoard(cur,sel,targets,marks){
  var s_=24,X=function(q,r){return s_*1.732*(q+r/2);},Y=function(r){return s_*1.5*r;};
  var s='<svg class="tac-svg" viewBox="-205 -175 410 350" role="img" aria-label="Board"><rect x="-205" y="-175" width="410" height="350" fill="#efe3c6"/>';
  for(var q=-4;q<=4;q++)for(var r=-4;r<=4;r++){if(!ccIn(q,r))continue;s+='<circle cx="'+X(q,r)+'" cy="'+Y(r)+'" r="9" fill="#cdb98f" pointer-events="none"/>';}
  cur.cc.red.forEach(function(p){s+='<circle cx="'+X(p[0],p[1])+'" cy="'+Y(p[1])+'" r="15" fill="#d43a2f" stroke="#7a1b14" stroke-width="2" pointer-events="none"/>';});
  cur.cc.blue.forEach(function(p){s+='<circle cx="'+X(p[0],p[1])+'" cy="'+Y(p[1])+'" r="15" fill="#2f6fd4" stroke="#163f80" stroke-width="2" pointer-events="none"/>';});
  if(sel)s+='<circle cx="'+X(sel[0],sel[1])+'" cy="'+Y(sel[1])+'" r="19" fill="none" stroke="#e8a800" stroke-width="4" pointer-events="none"/>';
  targets.forEach(function(p){s+='<circle cx="'+X(p[0],p[1])+'" cy="'+Y(p[1])+'" r="7" fill="rgba(46,139,87,.85)" pointer-events="none"/>';});
  (marks||[]).forEach(function(p){s+='<circle cx="'+X(p[0],p[1])+'" cy="'+Y(p[1])+'" r="19" fill="none" stroke="#2e8b57" stroke-width="4" stroke-dasharray="5 4" pointer-events="none"/>';});
  for(var a=-4;a<=4;a++)for(var b=-4;b<=4;b++){if(!ccIn(a,b))continue;s+='<circle cx="'+X(a,b)+'" cy="'+Y(b)+'" r="19" fill="transparent" data-tac-sq="'+a+','+b+'"/>';}
  return s+'</svg>';
}
function stoneBoard(cur,sel,targets,marks,N,isGo){
  var pad=CS/2,S=N*CS,s='<svg class="tac-svg" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Board"><rect width="'+S+'" height="'+S+'" fill="#e3b96b"/>';
  for(var i=0;i<N;i++){s+='<line x1="'+(i*CS+pad)+'" y1="'+pad+'" x2="'+(i*CS+pad)+'" y2="'+(S-pad)+'" stroke="#6b4a1f"/><line x1="'+pad+'" y1="'+(i*CS+pad)+'" x2="'+(S-pad)+'" y2="'+(i*CS+pad)+'" stroke="#6b4a1f"/>';}
  [[1,1],[1,N-2],[N-2,1],[N-2,N-2],[(N-1)/2,(N-1)/2]].forEach(function(p){if(N>=9)s+='<circle cx="'+(p[1]*CS+pad)+'" cy="'+(p[0]*CS+pad)+'" r="3" fill="#6b4a1f"/>';});
  var ex=cur.ex;
  if(cur.bd){for(var gi=0;gi<N*N;gi++){var gv=cur.bd[gi];if(!gv)continue;var gr=(gi/N)|0,gc=gi%N,isl=cur.last&&cur.last[0]===gr&&cur.last[1]===gc;
      s+='<circle cx="'+(gc*CS+pad)+'" cy="'+(gr*CS+pad)+'" r="18" fill="'+(gv===1?'#111':'#fafafa')+'" stroke="'+(isl?'#2e8b57':'#444')+'" stroke-width="'+(isl?3:1)+'" pointer-events="none"/>';}
  }else{
  ex.black.forEach(function(p){s+='<circle cx="'+(p[1]*CS+pad)+'" cy="'+(p[0]*CS+pad)+'" r="18" fill="#111" pointer-events="none"/>';});
  ex.white.forEach(function(p){s+='<circle cx="'+(p[1]*CS+pad)+'" cy="'+(p[0]*CS+pad)+'" r="18" fill="#fafafa" stroke="#444" pointer-events="none"/>';});
  (cur.added||[]).forEach(function(p){s+='<circle cx="'+(p[1]*CS+pad)+'" cy="'+(p[0]*CS+pad)+'" r="18" fill="'+(p[2]==='b'?'#111':'#fafafa')+'" stroke="'+(p[2]==='b'?'#2e8b57':'#444')+'" stroke-width="'+(p[2]==='b'?3:1)+'" pointer-events="none"/>';});
  }
  for(var r=0;r<N;r++)for(var c=0;c<N;c++)s+='<rect x="'+c*CS+'" y="'+r*CS+'" width="'+CS+'" height="'+CS+'" fill="transparent" data-tac-sq="'+r+','+c+'"/>';
  (marks||[]).forEach(function(m){s+='<circle cx="'+(m[1]*CS+pad)+'" cy="'+(m[0]*CS+pad)+'" r="20" fill="none" stroke="#2e8b57" stroke-width="4" stroke-dasharray="5 4" pointer-events="none"/>';});
  return s+'</svg>';
}

/* ---------------- screens ---------------- */
function head(){
  var s='<div class="tac-games" role="tablist">';
  GAMES.forEach(function(g){s+='<button type="button" class="game-tab'+(TS.game===g[0]?' active':'')+'" data-tac-game="'+g[0]+'"><span aria-hidden="true">'+g[2]+'</span> '+sp(g[1])+'</button>';});
  return s+'</div>';
}
function listHTML(){
  var g=TS.game,ths=themesOf(g),s='<section class="tac"><h2>🎯 '+sp(STRS.title)+'</h2><p class="tac-sub">'+sp(STRS.sub)+'</p>'+head()+'<div class="tac-list">';
  ths.forEach(function(t,i){var th=THEMES[t.id],n=t.ex.length,d=solvedCount(g,i);
    s+='<div class="tac-card"><h3>'+sp(th.t)+'</h3><p>'+sp(th.i)+'</p><div class="tac-row"><span class="tac-prog">'+d+' / '+n+' '+sp(STRS.solved)+'</span><button type="button" class="action-btn" data-tac-open="'+i+'">'+sp(d>=n?STRS.review:STRS.start)+' →</button></div></div>';});
  if(!ths.length)s+='<p>…</p>';
  return s+'</div></section>';
}
function turnText(cur){
  if(cur.g==='chess')return cur.me==='w'?STRS.white:STRS.black;
  if(cur.g==='xiangqi')return cur.me==='r'?STRS.red:STRS.black;
  if(cur.g==='go'||cur.g==='gomoku')return cur.me==='black'?STRS.black:STRS.white;
  if(cur.g==='cc')return STRS.red;
  if(cur.g==='shogi')return STRS.sentePlay;
  return STRS.cho;
}
function exHTML(){
  var g=TS.game,t=themesOf(g)[TS.th],th=THEMES[t.id],cur=TS.cur,ex=t.ex[TS.ex];
  var sel=TS.sel,targets=[],marks=[];
  if(sel&&cur.legalList){cur.legalList.forEach(function(m){if(TS.hand&&m.drop===TS.hand){targets.push(m.t);}else if(m.f&&sel&&m.f[0]===sel[0]&&m.f[1]===sel[1])targets.push(m.t);});}
  if(TS.hand&&!sel&&cur.legalList)cur.legalList.forEach(function(m){if(m.drop===TS.hand)targets.push(m.t);});
  if(TS.shown&&TS.ans)marks=TS.ans;
  var svg='';
  if(g==='chess')svg=chessBoard(cur,sel,targets,marks);
  else if(g==='xiangqi')svg=xqBoard(cur,sel,targets,marks);
  else if(g==='janggi')svg=jgBoard(cur,sel,targets,marks);
  else if(g==='shogi')svg=sgBoard(cur,sel,targets,marks);
  else if(g==='cc')svg=ccBoard(cur,sel,targets,marks);
  else svg=stoneBoard(cur,sel,[],marks,ex.n||9,g==='go');
  var s='<section class="tac"><p class="tac-back"><button type="button" class="reset-btn" data-tac-back="1">◀ '+sp(STRS.back)+'</button></p>';
  s+='<div class="kicker">'+sp(th.t)+' · '+sp(STRS.ex)+' '+(TS.ex+1)+' '+sp(STRS.of)+' '+t.ex.length+'</div>';
  if(TS.ex===0)s+='<p class="tac-intro">'+sp(th.i)+'</p>';
  s+=(g==='cc')?'<p class="tac-turn"><b>'+sp(turnText(cur))+'</b> '+sp(t.id==='chain'?STRS.chainQ:STRS.ccQ)+'</p>':(g==='shogi')?'<p class="tac-turn"><b>'+sp(turnText(cur))+'</b> '+sp(QS[t.id]||STRS.yourMove)+'</p>':'<p class="tac-turn"><b>'+sp(turnText(cur))+'</b> '+sp(QS[t.id]||STRS.yourMove)+'</p>';
  if(g==='shogi')s+='<div class="tac-hands"><div><span class="tac-hl">'+sp(STRS.theirHand)+'</span> '+handRow(cur,1,false)+'</div></div>';
  if(ex.seq&&TS.res===null)s+='<p class="tac-step"><b>'+sp(STRS.move)+' '+(TS.step+1)+' '+sp(STRS.of)+' '+ex.seq.length+'</b>'+(TS.step>0?' · '+sp(STRS.cont):'')+'</p>';
  s+='<div class="tac-board" id="tac-board">'+svg+'</div>';
  if(g==='shogi'){s+='<div class="tac-hands"><div><span class="tac-hl">'+sp(STRS.yourHand)+'</span> '+handRow(cur,0,true)+'</div></div>';}
  if(TS.res==='ok'){
    s+='<div class="tac-msg ok" role="status"><b>✅ '+sp(STRS.ok)+'</b> <b>'+sp(STRS.why)+'</b> '+sp(th.w)+'</div>';
    var last=TS.ex+1>=t.ex.length;
    s+='<p class="tac-actions">'+(last?'<b>🏆 '+sp(STRS.done)+'</b> ':'')+(last?'<button type="button" class="action-btn" data-tac-back="1">'+sp(STRS.back)+'</button>':'<button type="button" class="action-btn" data-tac-next="1">'+sp(STRS.next)+' →</button>')+'</p>';
  }else if(TS.res==='bad'){
    s+='<div class="tac-msg bad" role="status"><b>'+sp(STRS.bad)+'</b> '+sp(STRS.hint)+' '+sp(th.h)+'</div><p class="tac-actions"><button type="button" class="action-btn" data-tac-retry="1">'+sp(STRS.again)+'</button> <button type="button" class="reset-btn" data-tac-show="1">'+sp(STRS.show)+'</button></p>';
  }else if(TS.shown){
    s+='<div class="tac-msg bad" role="status">'+sp(STRS.answerShown)+'</div><p class="tac-actions"><button type="button" class="action-btn" data-tac-retry="1">'+sp(STRS.again)+'</button></p>';
  }else{
    s+='<p class="tac-actions"><button type="button" class="reset-btn" data-tac-show="1">'+sp(STRS.show)+'</button></p>';
    if(g==='shogi')s+='<p class="tac-note">'+sp(STRS.pickHand)+'</p>';
  }
  return s+'</section>';
}
function load(){
  var g=TS.game,t=themesOf(g)[TS.th],ex=t.ex[TS.ex];
  TS.step=0;TS.cur=setup(g,ex);TS.sel=null;TS.hand=0;TS.res=null;TS.shown=false;TS.ans=null;
  if(g!=='go'&&g!=='gomoku')TS.cur.legalList=legal(TS.cur);
  TS.cur.added=[];
}
function paint(){
  var app=document.getElementById('app');if(!app)return;
  app.innerHTML=TS.th<0?listHTML():exHTML();
  document.querySelectorAll('.navlink').forEach(function(n){n.classList.remove('active-home');});
  window.scrollTo(0,0);
}
function accOf(ex){return ex.seq?ex.seq[Math.min(TS.step,ex.seq.length-1)].acc:ex.acc;}
function answerCells(ex){
  var g=TS.game,a=[];
  (accOf(ex)||[]).slice(0,1).forEach(function(k){
    var p=String(k).split(',');
    if(p[0][0]==='d'){a.push([+p[1],+p[2]]);}
    else if(p.length===4){a.push([+p[0],+p[1]],[+p[2],+p[3]]);}
    else a.push([+p[0],+p[1]]);});
  return a;
}
function click(r,c){
  if(TS.res==='ok')return;
  var g=TS.game,cur=TS.cur,t=themesOf(g)[TS.th],ex=t.ex[TS.ex];
  if(g==='go'){
    var GN=ex.n||9,gi=r*GN+c;if(cur.bd[gi])return;var nb=goPlay(cur.bd,gi,1,GN);if(!nb)return;
    var gok=accOf(ex).indexOf(r+','+c)>=0;cur.bd=nb;cur.last=[r,c];
    if(gok&&ex.seq&&TS.step<ex.seq.length-1){var rep=ex.seq[TS.step].rep;TS.step++;
      if(rep){var rp=rep.split(',').map(Number),nb2=goPlay(cur.bd,rp[0]*GN+rp[1],-1,GN);if(nb2)cur.bd=nb2;}
      TS.res=null;paint();return;}
    if(gok){TS.res='ok';P.done[dkey(g,TS.th,TS.ex)]=1;save();bump();}else TS.res='bad';
    paint();return;}
  if(g==='gomoku'){
    var key=r+','+c;if(ex.black.concat(ex.white).some(function(p){return p[0]===r&&p[1]===c;}))return;
    var ok=ex.acc.indexOf(key)>=0;cur.added=[[r,c,'b']];
    if(ok){TS.res='ok';P.done[dkey(g,TS.th,TS.ex)]=1;save();bump();}else TS.res='bad';
    paint();return;}
  var L=cur.legalList;
  if(TS.hand){ // drop
    var dm=L.find(function(m){return m.drop===TS.hand&&m.t[0]===r&&m.t[1]===c;});
    if(dm){commit(dm);return;}
    TS.hand=0;paint();return;}
  if(TS.sel){
    var mv=L.filter(function(m){return m.f&&m.f[0]===TS.sel[0]&&m.f[1]===TS.sel[1]&&m.t[0]===r&&m.t[1]===c;});
    if(mv.length){var pick=mv.find(function(m){return m.promo;})||mv[0];
      if(mv.length>1&&g==='shogi'){pick=mv.find(function(m){return m.promo;})||mv[0];}
      commit(pick);return;}
  }
  if(L.some(function(m){return m.f&&m.f[0]===r&&m.f[1]===c;})){TS.sel=[r,c];}else TS.sel=null;
  paint();
}
function commit(m){
  var g=TS.game,t=themesOf(g)[TS.th],ex=t.ex[TS.ex],acc=accOf(ex),ok=acc.indexOf(mkey(m))>=0;
  if(!ok&&m.promo!==undefined){ // also accept the non-promoting version of an accepted move
    var alt=m.f?m.f[0]+','+m.f[1]+','+m.t[0]+','+m.t[1]:'';ok=acc.indexOf(alt)>=0;}
  applyIt(TS.cur,m);TS.cur.legalList=[];TS.sel=null;TS.hand=0;
  if(ok&&ex.seq&&TS.step<ex.seq.length-1){
    var rep=ex.seq[TS.step].rep;TS.step++;
    if(rep){var rl=legal(TS.cur),rm=rl.find(function(x){return mkey(x)===rep;});if(rm)applyIt(TS.cur,rm);}
    TS.cur.legalList=legal(TS.cur);TS.res=null;paint();return;}
  if(ok){TS.res='ok';P.done[dkey(g,TS.th,TS.ex)]=1;save();bump();}else TS.res='bad';
  paint();
}
function bump(){try{if(typeof learnWeekTick==='function')learnWeekTick(1);}catch(e){}}

/* ---------------- events ---------------- */
function onClick(e){
  if(state.section!=='tactics')return;
  var b=e.target.closest&&e.target.closest('[data-tac-sq],[data-tac-hand],[data-tac-game],[data-tac-open],[data-tac-back],[data-tac-next],[data-tac-retry],[data-tac-show]');
  if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.hasAttribute('data-tac-sq')){var p=b.getAttribute('data-tac-sq').split(',');click(+p[0],+p[1]);return;}
  if(b.hasAttribute('data-tac-hand')){var k=+b.getAttribute('data-tac-hand');TS.hand=TS.hand===k?0:k;TS.sel=null;paint();return;}
  if(b.hasAttribute('data-tac-game')){TS.game=b.getAttribute('data-tac-game');TS.th=-1;paint();return;}
  if(b.hasAttribute('data-tac-open')){TS.th=+b.getAttribute('data-tac-open');var t=themesOf(TS.game)[TS.th],i=0;
    for(var n=0;n<t.ex.length;n++){if(!P.done[dkey(TS.game,TS.th,n)]){i=n;break;}}TS.ex=i;load();paint();return;}
  if(b.hasAttribute('data-tac-back')){TS.th=-1;paint();return;}
  if(b.hasAttribute('data-tac-next')){TS.ex++;load();paint();return;}
  if(b.hasAttribute('data-tac-retry')){load();paint();return;}
  if(b.hasAttribute('data-tac-show')){var ex=themesOf(TS.game)[TS.th].ex[TS.ex];load();TS.shown=true;TS.ans=answerCells(ex);paint();return;}
}
document.addEventListener('click',onClick,true);

/* ---------------- hook into the page ---------------- */
var render0=render;
render=function(){
  if(state.section==='tactics'&&state.mode!=='adventure'){paint();return;}
  return render0.apply(this,arguments);
};
(function(){
  var bar=document.querySelector('.area-bar');if(!bar||bar.querySelector('[data-tac-nav]'))return;
  var b=document.createElement('button');b.type='button';b.className='areabtn';b.setAttribute('data-tac-nav','1');
  b.innerHTML='<span aria-hidden="true">🎯</span> <span>Tactics</span>';
  b.addEventListener('click',function(){if(state.mode==='adventure'&&typeof modeSwitch==='function')modeSwitch('learning');state.section='tactics';TS.th=-1;render();window.scrollTo(0,0);});
  bar.appendChild(b);
})();
window.__TAC={TS:TS,legal:legal,setup:setup,mkey:mkey,themes:THEMES,strs:STRS,P:P};
})();
