/* Longer opening lines for Janggi and Shogi (extends MG_OPENINGS in place) */
(function(){
if(typeof MG_OPENINGS==='undefined')return;
function sq(r,c){return r*9+c;}
function M(a,b,c,d,n){return {m:[sq(a,b),sq(c,d)],n:n};}
var X={
janggi:{
"Soldier and Chariot":[
 M(9,2,7,3,"Cho develops a Horse: one step up, then diagonally out. It now watches the centre."),
 M(0,2,2,3,"Han develops its Horse the same way."),
 M(9,7,7,6,"The second Horse comes out too. Horses are weak at home and strong near the middle."),
 M(0,7,2,6,"Han completes its Horses."),
 M(9,1,6,3,"An Elephant jumps out to guard the centre and free the back row."),
 M(0,1,3,3,"Han brings out its Elephant as well."),
 M(6,6,5,6,"A Soldier on the wing steps forward to gain space."),
 M(3,6,4,6,"Han matches it. Both sides are developed and ready for the middlegame.")],
"Horses Out":[
 M(9,1,6,3,"With the Horses out, an Elephant joins the centre."),
 M(0,1,3,3,"Han answers with an Elephant."),
 M(9,6,6,4,"The other Elephant takes the point left by the Soldier that advanced."),
 M(0,6,3,4,"Han copies the setup, so both sides are balanced."),
 M(9,3,8,3,"An Advisor steps aside to give the General room and a flexible palace."),
 M(0,3,1,3,"Han tidies its palace the same way."),
 M(9,0,7,0,"Now a Chariot is free to come out along the edge."),
 M(0,0,2,0,"Han's Chariot comes out too. The armies are fully developed.")],
"Elephants Out":[
 M(9,2,7,3,"With the Elephants out, a Horse can reach the palace edge."),
 M(0,2,2,3,"Han develops a Horse."),
 M(6,4,5,4,"The centre Soldier advances once the Horses and Elephants are in place."),
 M(3,4,4,4,"Han pushes its centre Soldier too."),
 M(9,3,8,3,"An Advisor steps aside to give the General more room."),
 M(0,3,1,3,"Han does the same in its palace."),
 M(8,0,7,0,"The Chariot moves up its file, ready to use open lines."),
 M(1,0,2,0,"Han's Chariot follows. The openings meet in a balanced position.")]
},
shogi:{
"Opening the Bishop":[
 M(8,6,7,6,"A Silver steps up beside the Pawns. Silvers are the main attackers in the opening."),
 M(0,2,1,2,"White develops a Silver the same way."),
 M(8,5,7,5,"A Gold steps up to guard the King's side."),
 M(0,3,1,3,"White does the same with its Gold."),
 M(6,4,5,4,"The centre Pawn advances to claim space."),
 M(2,4,3,4,"White matches the centre Pawn."),
 M(8,4,7,3,"The King leaves its starting square for a safer spot, next to its Golds."),
 M(0,4,1,5,"White's King makes the same trip.")],
"Ranging Rook":[
 M(8,6,7,6,"A Silver comes up so the King's side is covered while the Rook is away."),
 M(0,2,1,2,"White develops a Silver."),
 M(8,4,7,5,"The King steps away from the Rook's side, towards the quieter wing."),
 M(0,4,1,3,"White's King makes its own move."),
 M(6,8,5,8,"The edge Pawn advances, making room for the Lance and giving extra space."),
 M(2,0,3,0,"White advances its edge Pawn as well."),
 M(8,8,7,8,"The Lance steps up behind the Pawn, ready to support an attack on that edge."),
 M(0,0,1,0,"White's Lance follows. Black's Rook now sits on the sixth file, ready to attack.")],
"Bishop Exchange":[
 M(0,5,0,6,"White's Gold steps sideways so the King has more room."),
 M(6,5,5,5,"Black pushes a Pawn right behind its dropped Bishop, so the Bishop is protected."),
 M(0,4,1,5,"White steps the King off the back row."),
 M(8,4,7,3,"Black does the same."),
 M(3,6,4,6,"White pushes a Pawn forward to gain space."),
 M(5,2,4,2,"Black replies on the other side of the board.")]
}};
// Bishop Exchange line: replace White's ply-6 with a Bishop drop (fix first)
var bx=X.shogi["Bishop Exchange"];
bx[0]={m:[106,sq(3,4)],n:"White drops the Bishop it holds onto the board, facing Black's Bishop on the same diagonal. After an exchange each side gets a Bishop in hand."};
["janggi","shogi"].forEach(function(g){
 MG_OPENINGS[g].forEach(function(o){var add=X[g][o.name];if(add&&!o._ext){o._ext=1;add.forEach(function(x){o.moves.push(x);});}});
});
})();
