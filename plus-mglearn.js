/* Janggi and Shogi lessons get the same teaching tools as the other games:
   journey map, weekly goal, "try it first", quick check, mini-game, practice puzzles and guided explanations. */
(function(){
var GS=['janggi','shogi'];
function isMg(g){return g==='janggi'||g==='shogi';}
var SEEN_KEY='tb-mgseen-v1',SEEN={janggi:{},shogi:{}};
try{var sv=JSON.parse(localStorage.getItem(SEEN_KEY)||'{}');GS.forEach(function(g){if(sv[g]&&typeof sv[g]==='object')SEEN[g]=sv[g];});}catch(e){}
function saveSeen(){try{localStorage.setItem(SEEN_KEY,JSON.stringify(SEEN));}catch(e){}}
GS.forEach(function(g){if(LEARN_GAMES.indexOf(g)<0)LEARN_GAMES.push(g);if(!state[g])state[g]={lessonIdx:0,initialized:true};});

var _ll=learnLessons;learnLessons=function(e){return isMg(e)?MG_LESSONS[e]:_ll(e);};
var _lv=learnViewed;learnViewed=function(e,t){
  if(!isMg(e))return _lv(e,t);
  var i=MG_LESSONS[e].findIndex(function(x){return x.title===t;});
  return i>=0&&(!!SEEN[e][t]||mgIsDone(e,i));
};
var _mo=mgLessonOpen;mgLessonOpen=function(g,i){
  var r=_mo.apply(this,arguments);
  try{state[g].lessonIdx=i;state[g].initialized=true;var t=MG_LESSONS[g][i].title;
    if(!SEEN[g][t]){SEEN[g][t]=1;saveSeen();if(typeof learnWeekTick==='function')learnWeekTick(1);}}catch(e){}
  return r;
};
/* a lesson opened by the journey map, "next lesson" button and so on */
var _lc=learnClick;learnClick=function(a,b){
  var o=(b&&b.dataset)||{};
  if(a==='learn-open'&&isMg(o.g)){var n=parseInt(o.idx,10);if(!MG_LESSONS[o.g][n])return;learnS.view=null;learnS.q=null;state.section=o.g;mgLessonOpen(o.g,n);render();window.scrollTo&&window.scrollTo(0,0);return;}
  if(a==='learn-next-lesson'&&isMg(o.g)){var m=MG[o.g].li+1;if(!MG_LESSONS[o.g][m])return;learnS.q=null;mgLessonOpen(o.g,m);render();window.scrollTo&&window.scrollTo(0,0);return;}
  return _lc.apply(this,arguments);
};
var _sm=learnStartMini;learnStartMini=function(g){
  if(!isMg(g))return _sm.apply(this,arguments);
  state.section='play';state.play.game=g;MG[g].level='easy';mgNewGame(g);return true;
};
/* "try it first" only for lessons you can poke at (not set-up or opening pages) */
var _ga=learnGateApplies;learnGateApplies=function(e,t,o){
  if(isMg(e)){var l=MG_LESSONS[e][t];if(!l||(l.kind!=='explore'&&l.kind!=='task'))return false;}
  return _ga.apply(this,arguments);
};

/* guided explanations for the mission lessons */
var GUIDE={"janggi|Mission: Chariot": {"s": "Slide to capture", "n": "A Chariot slides any distance in a straight line until something blocks it. Look along its row: what is in the way?", "w": "The row was clear, so the Chariot slid across and captured the Horse."}, "janggi|Mission: Horse": {"s": "Step, then turn", "n": "The Horse takes one step straight, then one step diagonally outward. The first step must go to an empty point.", "w": "The point in front of the Horse was empty, so it could step and then turn onto the Chariot."}, "janggi|Mission: Cannon": {"s": "Find the screen", "n": "A Cannon can only move or capture by jumping over exactly one piece, called the screen. Find the one piece standing between the Cannon and its target.", "w": "The Cannon jumped over the red Soldier and captured the Chariot behind it."}, "janggi|Mission: Soldier": {"s": "Use the palace diagonal", "n": "Inside the enemy palace, a Soldier can also step diagonally forward along the palace lines.", "w": "The Soldier used the palace diagonal to reach the Advisor."}, "janggi|Check and Checkmate": {"s": "Cut off every escape", "n": "Checkmate means the General is attacked and cannot escape. One Chariot already guards a row; add an attack from another direction.", "w": "The second Chariot attacks the General while the first covers its escape points. It cannot capture or run, so it is checkmate."}, "janggi|Mission: Elephant": {"s": "Straight, then two diagonal", "n": "The Elephant steps one point straight, then two points diagonally. Both points on the way must be empty.", "w": "Both points on the way were empty, so the Elephant could land on the Chariot."}, "janggi|Mission: Advisor": {"s": "Defend your palace", "n": "An Advisor stays inside the palace but may use its diagonal lines. A Soldier has crept in: which of its moves can capture it?", "w": "The Advisor stepped along a palace diagonal and removed the intruder."}, "janggi|Mate with the Cannon": {"s": "Cannon plus screen", "n": "A Cannon gives check by jumping over a screen. Line the Cannon up with the General so that exactly one piece stands between them.", "w": "The Cannon now attacks over its screen, and the General has no safe point to go to."}, "janggi|Mate with the Horse": {"s": "Two Horses working together", "n": "A Horse attacks from one step plus one diagonal away. Between them, the Horses can cover every point the General might run to.", "w": "The Horses cover the General's escape points between them, so the check cannot be escaped."}, "janggi|Mate with the Soldier": {"s": "Uncover the attack", "n": "Your own Soldier is blocking your Chariot's line to the General. What happens if the Soldier steps aside?", "w": "Moving the Soldier opened the file, so the Chariot gives check and every escape point is covered."}, "shogi|Mission: Promote": {"s": "Cross into the zone", "n": "The three rows nearest your opponent are the promotion zone. A piece that moves into it may promote.", "w": "The Pawn reached the zone and promoted, so it now moves like a Gold."}, "shogi|Drops": {"s": "Drop a captured piece", "n": "A piece in your hand can be dropped on any empty point as your own. Some points are not allowed, so see which ones are missing.", "w": "You dropped a piece from your hand. A dropped piece starts unpromoted and fights for you from that point."}, "shogi|Mission: Checkmate with a Drop": {"s": "Drop to checkmate", "n": "A dropped Gold attacks the King from the front. If a friendly piece protects it, the King cannot capture it.", "w": "The Gold checks the King, your Pawn protects it, and the Gold also covers the points beside the King."}, "shogi|Check and Checkmate": {"s": "Rook plus Gold", "n": "Your Gold already covers the points next to the King. Look for a Rook move that checks along a row or a file.", "w": "The Rook checks the King, and the King cannot capture it or step to a safe point, so it is checkmate."}, "shogi|Mission: Bishop": {"s": "Slide on the diagonal", "n": "A Bishop slides diagonally any distance until it meets a piece.", "w": "The diagonal was clear, so the Bishop captured the Gold."}, "shogi|Mission: Knight": {"s": "Jump forward", "n": "A Knight jumps two points forward and one to the side, over anything in between.", "w": "The Knight leapt to the Silver's point and captured it."}, "shogi|Mission: Promote and Capture": {"s": "Capture, then promote", "n": "Moving into the promotion zone lets you promote. You can capture and promote in the same move.", "w": "The Silver captured the Pawn and promoted on the way in, so it now moves like a Gold."}, "shogi|Mate with a Gold": {"s": "Gold backed by Gold", "n": "A Gold next to the King is safe if another piece protects it. Use one Gold to attack and the other to protect.", "w": "The Gold checks the King while the other Gold protects it and covers its escape points."}, "shogi|Mission: Drop a Rook to Mate": {"s": "Rook from far away", "n": "A Rook in hand can be dropped on any empty point where it is legal. It attacks along its row and file from far away.", "w": "The Rook checks the King from where it landed and no escape is left, so the drop is checkmate."}, "shogi|Mission: Drop a Silver to Mate": {"s": "Silver with support", "n": "Drop the Silver next to the King, on a point your other piece protects.", "w": "The protected Silver checks the King, which cannot capture it or escape."}};
var TURN={"capture": "Capture the marked piece.", "mate": "Find the checkmate.", "promote": "Move in and promote.", "drop": "Drop a piece from your hand."};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var _mb=mgLessonBody;mgLessonBody=function(e,t,o){
  var h=_mb.apply(this,arguments);
  if(t.kind!=='task')return h;
  var x=GUIDE[e+'|'+t.title];if(!x)return h;
  var lg=MG[e].lg,done=!!(lg&&lg.taskDone);
  var add='<span>Mission</span> · <span>'+esc(x.s)+'</span></div><div class="mg-guide"><p class="mg-note">'+esc(x.n)+'</p><p class="mg-turn"><b><span>Your turn:</span></b> <span>'+esc(TURN[t.goal]||TURN.capture)+'</span></p>'+
    (done?'<p class="mg-why"><b><span>Why it works:</span></b> <span>'+esc(x.w)+'</span></p>':'')+'</div>';
  return h.replace(/(<div class="kicker"[^>]*>)Mission<\/div>/,function(m,a){return a+add;});
};
/* "Practice this": mate lessons link to a matching puzzle */
var PRACT={janggi:{13:0,18:1,19:2,20:3},shogi:{13:0,14:1,20:2,21:3,22:4}};
function practiceHTML(g,i){
  var k=PRACT[g]&&PRACT[g][i+1];if(k===undefined)return'';
  var ids=[];MG_PUZ[g].forEach(function(p,j){if(p.n===1)ids.push(j);});
  var j=ids[k];if(j===undefined)return'';
  return'<div class="related-box"><div class="related-box-label"><span>Practice this</span></div><button class="related-box-link" data-action="goto-puzzle" data-game="'+g+'" data-idx="'+j+'"><span>Try the</span> "<span>'+esc(mgPzTitle(MG_PUZ[g][j]))+'</span>" <span>puzzle</span> →</button></div>';
}
var _ms=mgSectionHTML;mgSectionHTML=function(e){
  var h=_ms.apply(this,arguments);
  try{var p=practiceHTML(e,MG[e].li);if(p)h=h.replace('<div class="lesson-nav">',p+'<div class="lesson-nav">');}catch(x){}
  return h;
};
var _mc=mgClick;mgClick=function(a,el){try{if(el&&/^mg-(ex-cell|cell|task|sq|drop|hand|pick)/.test(a)||el&&el.closest&&el.closest('.board-holder'))learnNoteInteraction(el);}catch(x){}return _mc.apply(this,arguments);};
})();
