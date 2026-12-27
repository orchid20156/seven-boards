/* Seven Boards: chess search engine core (self-contained so it can also run in a Web Worker). */
(function(){
var SBCore=function(){
'use strict';
/* ================= engine ================= */
var P=1,N=2,B=3,R=4,Q=5,K=6;
var VAL=[0,100,320,330,500,950,0];
var PH=[0,0,1,1,2,4,0];
var MATE=30000;
var b=new Int8Array(64),side=1,cast=0,ep=-1,ksq=[0,0],h1=0,h2=0;
var U_cap=[],U_cast=[],U_ep=[],U_h1=[],U_h2=[],U_mv=[],uN=0;
// zobrist
var Z1=[],Z2=[],seed=88172645;
function rnd(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed|0;}
for(var zi=0;zi<13*64+16+8+2;zi++){Z1.push(rnd());Z2.push(rnd()&0x1fffff);}
var ZS=13*64,ZC=ZS+1,ZE=ZC+16;
function zp(p,s){return (p+6)*64+s;}
function loadGS(gs){
  b.fill(0);var r,c,p,t;
  for(r=0;r<8;r++)for(c=0;c<8;c++){p=gs.board[r][c];if(!p)continue;t={p:1,n:2,b:3,r:4,q:5,k:6}[p.t];var v=p.c==='w'?t:-t;b[r*8+c]=v;if(t===6)ksq[p.c==='w'?0:1]=r*8+c;}
  side=gs.turn==='w'?1:-1;cast=(gs.rights.wK?1:0)|(gs.rights.wQ?2:0)|(gs.rights.bK?4:0)|(gs.rights.bQ?8:0);
  ep=gs.ep?gs.ep[0]*8+gs.ep[1]:-1;uN=0;rehash();
}
function rehash(){
  h1=0;h2=0;for(var s=0;s<64;s++)if(b[s]){h1^=Z1[zp(b[s],s)];h2^=Z2[zp(b[s],s)];}
  if(side<0){h1^=Z1[ZS];h2^=Z2[ZS];}h1^=Z1[ZC+cast];h2^=Z2[ZC+cast];if(ep>=0){h1^=Z1[ZE+(ep&7)];h2^=Z2[ZE+(ep&7)];}
}
function key(){return h1+h2*4294967296;}
var KN=[-17,-15,-10,-6,6,10,15,17],NDR=[-2,-2,-1,-1,1,1,2,2],NDC=[-1,1,-2,2,-2,2,-1,1];
var KD=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]],BD=[[-1,-1],[-1,1],[1,-1],[1,1]],RD=[[-1,0],[1,0],[0,-1],[0,1]];
function attacked(sq,by){ // is square attacked by side 'by'
  var r=sq>>3,c=sq&7,i,rr,cc,p,d;
  // pawns: white pawns attack toward lower rows, so a white attacker sits at row r+1
  var pr=by>0?r+1:r-1;
  if(pr>=0&&pr<8){if(c>0&&b[pr*8+c-1]===by*P)return true;if(c<7&&b[pr*8+c+1]===by*P)return true;}
  for(i=0;i<8;i++){rr=r+NDR[i];cc=c+NDC[i];if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===by*N)return true;}
  for(i=0;i<8;i++){rr=r+KD[i][0];cc=c+KD[i][1];if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===by*K)return true;}
  for(i=0;i<4;i++){d=BD[i];rr=r+d[0];cc=c+d[1];while(rr>=0&&rr<8&&cc>=0&&cc<8){p=b[rr*8+cc];if(p){if(p===by*B||p===by*Q)return true;break;}rr+=d[0];cc+=d[1];}}
  for(i=0;i<4;i++){d=RD[i];rr=r+d[0];cc=c+d[1];while(rr>=0&&rr<8&&cc>=0&&cc<8){p=b[rr*8+cc];if(p){if(p===by*R||p===by*Q)return true;break;}rr+=d[0];cc+=d[1];}}
  return false;
}
function inChk(s){return attacked(ksq[s>0?0:1],-s);}
// move: from | to<<6 | promo<<12 | flag<<16   flag 1 ep, 2 castle K, 3 castle Q, 4 double
var mvs=[],msc=[];for(var q0=0;q0<80;q0++){mvs.push(new Int32Array(256));msc.push(new Int32Array(256));}
function gen(ply,capsOnly){
  var L=mvs[ply],S=msc[ply],n=0,s,p,t,r,c,i,rr,cc,d,to,tp,mine=side;
  function add(f,to2,promo,flag,sc){L[n]=f|(to2<<6)|(promo<<12)|(flag<<16);S[n]=sc;n++;}
  for(s=0;s<64;s++){
    p=b[s];if(!p||(p>0)!==(mine>0))continue;t=p>0?p:-p;r=s>>3;c=s&7;
    if(t===P){
      var dr=mine>0?-1:1,startR=mine>0?6:1,lastR=mine>0?0:7;
      rr=r+dr;
      if(rr>=0&&rr<8){
        to=rr*8+c;
        if(!b[to]){
          if(rr===lastR)add(s,to,Q,0,9000);
          else if(!capsOnly){add(s,to,0,0,0);if(r===startR&&!b[to+dr*8])add(s,to+dr*8,0,4,0);}
        }
        for(i=-1;i<=1;i+=2){cc=c+i;if(cc<0||cc>7)continue;to=rr*8+cc;tp=b[to];
          if(tp&&(tp>0)!==(mine>0))add(s,to,rr===lastR?Q:0,0,1000+10*(tp>0?tp:-tp)-t+(rr===lastR?8000:0));
          else if(!tp&&to===ep)add(s,to,0,1,1000+10-1);}
      }
    }else if(t===N){
      for(i=0;i<8;i++){rr=r+NDR[i];cc=c+NDC[i];if(rr<0||rr>7||cc<0||cc>7)continue;to=rr*8+cc;tp=b[to];
        if(!tp){if(!capsOnly)add(s,to,0,0,0);}else if((tp>0)!==(mine>0))add(s,to,0,0,1000+10*(tp>0?tp:-tp)-t);}
    }else if(t===K){
      for(i=0;i<8;i++){rr=r+KD[i][0];cc=c+KD[i][1];if(rr<0||rr>7||cc<0||cc>7)continue;to=rr*8+cc;tp=b[to];
        if(!tp){if(!capsOnly)add(s,to,0,0,0);}else if((tp>0)!==(mine>0))add(s,to,0,0,1000+10*(tp>0?tp:-tp)-t);}
      if(!capsOnly){
        var home=mine>0?60:4,rk=mine>0?R:-R;
        if(s===home&&!inChk(mine)){
          if((mine>0?cast&1:cast&4)&&!b[home+1]&&!b[home+2]&&b[home+3]===rk&&!attacked(home+1,-mine)&&!attacked(home+2,-mine))add(s,home+2,0,2,10);
          if((mine>0?cast&2:cast&8)&&!b[home-1]&&!b[home-2]&&!b[home-3]&&b[home-4]===rk&&!attacked(home-1,-mine)&&!attacked(home-2,-mine))add(s,home-2,0,3,10);
        }
      }
    }else{
      var dirs=t===B?BD:t===R?RD:KD,nd=t===Q?8:4;
      for(i=0;i<nd;i++){
        d=t===Q?KD[i]:dirs[i];rr=r+d[0];cc=c+d[1];
        while(rr>=0&&rr<8&&cc>=0&&cc<8){to=rr*8+cc;tp=b[to];
          if(!tp){if(!capsOnly)add(s,to,0,0,0);}
          else{if((tp>0)!==(mine>0))add(s,to,0,0,1000+10*(tp>0?tp:-tp)-t);break;}
          rr+=d[0];cc+=d[1];}
      }
    }
  }
  return n;
}
var CR=[15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15];
CR[0]=7;CR[7]=11;CR[4]=3;CR[56]=13;CR[63]=14;CR[60]=12;
function make(m){
  var f=m&63,to=(m>>6)&63,pr=(m>>12)&15,fl=m>>16,p=b[f],cp=b[to],t;
  U_mv[uN]=m;U_cap[uN]=cp;U_cast[uN]=cast;U_ep[uN]=ep;U_h1[uN]=h1;U_h2[uN]=h2;uN++;
  if(ep>=0){h1^=Z1[ZE+(ep&7)];h2^=Z2[ZE+(ep&7)];}
  h1^=Z1[ZC+cast];h2^=Z2[ZC+cast];
  h1^=Z1[zp(p,f)];h2^=Z2[zp(p,f)];
  if(cp){h1^=Z1[zp(cp,to)];h2^=Z2[zp(cp,to)];}
  b[f]=0;var np=pr?(p>0?pr:-pr):p;b[to]=np;h1^=Z1[zp(np,to)];h2^=Z2[zp(np,to)];
  ep=-1;
  if(fl===1){var cs=p>0?to+8:to-8;U_cap[uN-1]=b[cs];h1^=Z1[zp(b[cs],cs)];h2^=Z2[zp(b[cs],cs)];b[cs]=0;}
  else if(fl===2){var rf=to+1,rt=to-1,rv=b[rf];b[rf]=0;b[rt]=rv;h1^=Z1[zp(rv,rf)]^Z1[zp(rv,rt)];h2^=Z2[zp(rv,rf)]^Z2[zp(rv,rt)];}
  else if(fl===3){var rf2=to-2,rt2=to+1,rv2=b[rf2];b[rf2]=0;b[rt2]=rv2;h1^=Z1[zp(rv2,rf2)]^Z1[zp(rv2,rt2)];h2^=Z2[zp(rv2,rf2)]^Z2[zp(rv2,rt2)];}
  else if(fl===4){ep=(f+to)>>1;h1^=Z1[ZE+(ep&7)];h2^=Z2[ZE+(ep&7)];}
  if(p===K)ksq[0]=to;else if(p===-K)ksq[1]=to;
  cast&=CR[f]&CR[to];
  h1^=Z1[ZC+cast];h2^=Z2[ZC+cast];
  side=-side;h1^=Z1[ZS];h2^=Z2[ZS];
  if(attacked(ksq[side>0?1:0],side)){unmake();return false;}
  return true;
}
function unmake(){
  uN--;var m=U_mv[uN],f=m&63,to=(m>>6)&63,pr=(m>>12)&15,fl=m>>16,mover=-side,p=b[to];
  side=mover;
  if(pr)p=mover>0?P:-P;
  b[f]=p;b[to]=0;var cp=U_cap[uN];
  if(fl===1){b[mover>0?to+8:to-8]=cp;}else b[to]=cp;
  if(fl===2){b[to+1]=b[to-1];b[to-1]=0;}else if(fl===3){b[to-2]=b[to+1];b[to+1]=0;}
  if(p===K)ksq[0]=f;else if(p===-K)ksq[1]=f;
  cast=U_cast[uN];ep=U_ep[uN];h1=U_h1[uN];h2=U_h2[uN];
}
function makeNull(){U_mv[uN]=0;U_cap[uN]=0;U_cast[uN]=cast;U_ep[uN]=ep;U_h1[uN]=h1;U_h2[uN]=h2;uN++;
  if(ep>=0){h1^=Z1[ZE+(ep&7)];h2^=Z2[ZE+(ep&7)];ep=-1;}side=-side;h1^=Z1[ZS];h2^=Z2[ZS];}
function unmakeNull(){uN--;side=-side;cast=U_cast[uN];ep=U_ep[uN];h1=U_h1[uN];h2=U_h2[uN];}

/* ---- evaluation (centipawns, side to move) ---- */
var PSTMG=[],PSTEG=[];
(function(){
  for(var t=0;t<=6;t++){PSTMG.push(new Int16Array(64));PSTEG.push(new Int16Array(64));}
  for(var rr=0;rr<8;rr++)for(var c=0;c<8;c++){
    var dx=Math.abs(c-3.5),dy=Math.abs(rr-3.5),cm=3.5-Math.max(dx,dy),s=rr*8+c; // rr: 0 = own back rank
    var pawnMg=[0,0,5,12,24,42,72,0][rr]+(rr>=2&&rr<=4&&(c===3||c===4)?10:0)-((c===0||c===7)?4:0);
    var pawnEg=[0,0,10,22,42,70,115,0][rr];
    PSTMG[P][s]=pawnMg;PSTEG[P][s]=pawnEg;
    PSTMG[N][s]=Math.round(12*cm-22)-(rr===0?8:0);PSTEG[N][s]=Math.round(8*cm-16);
    PSTMG[B][s]=Math.round(5*cm-8)-(rr===0?6:0);PSTEG[B][s]=Math.round(4*cm-6);
    PSTMG[R][s]=(rr===6?14:0)+((c===3||c===4)?5:0);PSTEG[R][s]=(rr===6?18:0);
    PSTMG[Q][s]=Math.round(3*cm-4);PSTEG[Q][s]=Math.round(5*cm-6);
    var km=0;if(rr===0){km=[14,22,26,-8,-14,6,34,24][c];}else km=-26*rr-(c>=2&&c<=5?10:0);
    PSTMG[K][s]=km;PSTEG[K][s]=Math.round(18*cm-22);
  }
})();
function evalStm(){
  var mg=0,eg=0,ph=0,s,p,t,r,c,rel,wb=0,bb=0,i,npw=0,nmaj=0,nmin=0;
  var pf=[[0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0]]; // pawn counts per file (index 1..8), side 0 white 1 black
  var mn=[[9,9,9,9,9,9,9,9,9,9],[9,9,9,9,9,9,9,9,9,9]],mx=[[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1],[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]];
  for(s=0;s<64;s++){
    p=b[s];if(!p)continue;t=p>0?p:-p;r=s>>3;c=s&7;
    if(p>0){rel=(7-r)*8+c;mg+=VAL[t]+PSTMG[t][rel];eg+=VAL[t]+PSTEG[t][rel];if(t===B)wb++;if(t===P){pf[0][c+1]++;if(r<mn[0][c+1])mn[0][c+1]=r;if(r>mx[0][c+1])mx[0][c+1]=r;}}
    else{rel=r*8+c;mg-=VAL[t]+PSTMG[t][rel];eg-=VAL[t]+PSTEG[t][rel];if(t===B)bb++;if(t===P){pf[1][c+1]++;if(r<mn[1][c+1])mn[1][c+1]=r;if(r>mx[1][c+1])mx[1][c+1]=r;}}
    ph+=PH[t];if(t===P)npw++;else if(t===R||t===Q)nmaj++;else if(t===N||t===B)nmin++;
  }
  if(npw===0&&nmaj===0&&nmin<=1)return 0;
  if(wb>1){mg+=30;eg+=40;}if(bb>1){mg-=30;eg-=40;}
  // pawn structure, passed pawns, rook files
  for(c=1;c<=8;c++){
    for(i=0;i<2;i++){
      var n=pf[i][c],sg=i===0?1:-1;
      if(n>1){mg-=sg*12*(n-1);eg-=sg*18*(n-1);}
      if(n>0&&pf[i][c-1]===0&&pf[i][c+1]===0){mg-=sg*10;eg-=sg*14;}
    }
  }
  for(s=0;s<64;s++){
    p=b[s];if(!p)continue;t=p>0?p:-p;r=s>>3;c=s&7;
    if(t===P){
      var w=p>0,passed=true,cc;
      for(cc=Math.max(0,c-1);cc<=Math.min(7,c+1)&&passed;cc++){
        if(w){if(pf[1][cc+1]>0&&mn[1][cc+1]<r)passed=false;}
        else{if(pf[0][cc+1]>0&&mx[0][cc+1]>r)passed=false;}
      }
      if(passed){var rk=w?7-r:r,bon=[0,0,6,14,28,55,95,0][rk];if(w){mg+=bon;eg+=Math.round(bon*1.6);}else{mg-=bon;eg-=Math.round(bon*1.6);}}
    }else if(t===N){
      var wn=p>0,mob=0,k2,r2,c2,q;
      for(k2=0;k2<8;k2++){r2=r+NDR[k2];c2=c+NDC[k2];if(r2<0||r2>7||c2<0||c2>7)continue;q=b[r2*8+c2];if(!q||(q>0)!==wn)mob++;}
      var vm=(mob-4)*4,ve=(mob-4)*3,rk3=wn?7-r:r;
      if(rk3>=3&&rk3<=5){var pr2=wn?r+1:r-1,pw=wn?P:-P,prot=(c>0&&b[pr2*8+c-1]===pw)||(c<7&&b[pr2*8+c+1]===pw),att=false,ca=[c-1,c+1],ci;
        for(ci=0;ci<2;ci++){var c3=ca[ci];if(c3<0||c3>7)continue;if(wn){if(pf[1][c3+1]>0&&mn[1][c3+1]<r)att=true;}else{if(pf[0][c3+1]>0&&mx[0][c3+1]>r)att=true;}}
        if(prot&&!att){vm+=16;ve+=10;}}
      if(wn){mg+=vm;eg+=ve;}else{mg-=vm;eg-=ve;}
    }else if(t===B){
      var wb2=p>0,mob2=0,k3,d2,r4,c4,q2;
      for(k3=0;k3<4;k3++){d2=BD[k3];r4=r+d2[0];c4=c+d2[1];while(r4>=0&&r4<8&&c4>=0&&c4<8){q2=b[r4*8+c4];if(!q2)mob2++;else{if((q2>0)!==wb2)mob2++;break;}r4+=d2[0];c4+=d2[1];}}
      var vb=(mob2-6)*3;if(wb2){mg+=vb;eg+=vb;}else{mg-=vb;eg-=vb;}
    }else if(t===R){
      var wr=p>0,mob3=0,k4,d3,r5,c5,q3;
      for(k4=0;k4<4;k4++){d3=RD[k4];r5=r+d3[0];c5=c+d3[1];while(r5>=0&&r5<8&&c5>=0&&c5<8){q3=b[r5*8+c5];if(!q3)mob3++;else{if((q3>0)!==wr)mob3++;break;}r5+=d3[0];c5+=d3[1];}}
      var vr=(mob3-7)*2,ver=(mob3-7)*4;if(wr){mg+=vr;eg+=ver;}else{mg-=vr;eg-=ver;}
      var wp=p>0,own=pf[wp?0:1][c+1],opp=pf[wp?1:0][c+1],v=own===0?(opp===0?22:11):0;
      if(wp)mg+=v;else mg-=v;
    }else if(t===K){
      var wk=p>0,rank=wk?7-r:r;
      if(rank===0){var sh=0,dr=wk?-1:1,cc2;for(cc2=Math.max(0,c-1);cc2<=Math.min(7,c+1);cc2++){var q1=b[(r+dr)*8+cc2];if(q1===(wk?P:-P))sh+=9;else{var q2=(r+2*dr>=0&&r+2*dr<8)?b[(r+2*dr)*8+cc2]:0;if(q2===(wk?P:-P))sh+=4;}}
        if(wk)mg+=sh;else mg-=sh;}
    }
  }
  if(ph>24)ph=24;
  var sc=Math.round((mg*ph+eg*(24-ph))/24)+8;
  return side>0?sc:-sc;
}

/* ---- search ---- */
var TT=new Map(),nodes=0,deadline=0,aborted=false,pathH=[],gameSet=null;
var killers=[],hist=new Int32Array(64*64*2);
for(var kk=0;kk<80;kk++)killers.push([0,0]);
function chkTime(){if((nodes&2047)===0&&deadline&&Date.now()>deadline){aborted=true;}}
function qsearch(alpha,beta,ply,qd){
  nodes++;chkTime();if(aborted)return 0;
  var stand=evalStm();
  if(stand>=beta)return beta;if(stand>alpha)alpha=stand;
  if(qd>=10||ply>=70)return alpha;
  var n=gen(ply,true),L=mvs[ply],S=msc[ply],i,j,best,bi,tmp;
  for(i=0;i<n;i++){
    best=-1;bi=i;for(j=i;j<n;j++)if(S[j]>best){best=S[j];bi=j;}
    tmp=L[i];L[i]=L[bi];L[bi]=tmp;tmp=S[i];S[i]=S[bi];S[bi]=tmp;
    var m=L[i],cp=b[(m>>6)&63],gain=(cp>0?cp:-cp);gain=VAL[gain]+((m>>12)&15?800:0);
    if(stand+gain+160<alpha&&!((m>>12)&15))continue;
    if(!make(m))continue;
    var sc=-qsearch(-beta,-alpha,ply+1,qd+1);unmake();if(aborted)return 0;
    if(sc>=beta)return beta;if(sc>alpha)alpha=sc;
  }
  return alpha;
}
function hasPieces(){for(var s=0;s<64;s++){var p=b[s];if(p&&(p>0)===(side>0)){var t=p>0?p:-p;if(t>=N&&t<=Q)return true;}}return false;}
function negamax(depth,alpha,beta,ply,nullOk){
  nodes++;chkTime();if(aborted)return 0;
  var inC=inChk(side),k=key(),i;
  if(ply>0){
    for(i=pathH.length-2;i>=0;i-=2){if(pathH[i]===k)return 0;}
    if(gameSet&&gameSet.has(k))return 0;
  }
  if(inC)depth++;
  if(depth<=0)return qsearch(alpha,beta,ply,0);
  if(ply>=70)return evalStm();
  var tt=TT.get(k),ttm=0,a0=alpha;
  if(tt){ttm=tt.m;if(tt.d>=depth&&ply>0){var ts=tt.s;if(ts>MATE-200)ts-=ply;else if(ts<-MATE+200)ts+=ply;
    if(tt.f===0)return ts;if(tt.f===1&&ts>=beta)return ts;if(tt.f===2&&ts<=alpha)return ts;}}
  if(!inC&&depth<=3&&ply>0&&beta<MATE-200&&alpha>-MATE+200){var sx=evalStm();if(sx-110*depth>=beta&&hasPieces())return sx-110*depth;}
  if(!inC&&nullOk&&depth>=3&&beta<MATE-200&&hasPieces()){
    makeNull();pathH.push(k,0);var sc=-negamax(depth-3,-beta,-beta+1,ply+1,false);pathH.length-=2;unmakeNull();if(aborted)return 0;
    if(sc>=beta)return beta;
  }
  var se=0,fut=false;
  if(!inC&&depth<=3&&ply>0){se=evalStm();if(depth<=2&&se+140*depth<=alpha&&Math.abs(alpha)<MATE-200)fut=true;}
  var n=gen(ply,false),L=mvs[ply],S=msc[ply],j;
  var kl=killers[ply];
  for(i=0;i<n;i++){var mm=L[i];if(mm===ttm)S[i]=2000000;else if(S[i]===0){if(mm===kl[0])S[i]=900;else if(mm===kl[1])S[i]=800;else S[i]=hist[(side>0?0:4096)+(mm&63)*64+((mm>>6)&63)]>>4;}else if(S[i]>=1000&&ttm===0){}}
  var best=-MATE-1,bestM=0,legal=0,bi,bv,tmp;
  pathH.push(k,0);
  for(i=0;i<n;i++){
    bv=-1e9;bi=i;for(j=i;j<n;j++)if(S[j]>bv){bv=S[j];bi=j;}
    tmp=L[i];L[i]=L[bi];L[bi]=tmp;tmp=S[i];S[i]=S[bi];S[bi]=tmp;
    var m=L[i],quiet=!b[(m>>6)&63]&&!((m>>12)&15)&&(m>>16)!==1;
    if(!make(m))continue;
    legal++;
    if(fut&&quiet&&legal>1&&!inChk(side)){unmake();continue;}
    var sc,givesChk=inChk(side);
    if(legal===1)sc=-negamax(depth-1,-beta,-alpha,ply+1,true);
    else{
      var red=0;if(depth>=3&&legal>4&&quiet&&!inC&&!givesChk)red=legal>10?2:1;
      sc=-negamax(depth-1-red,-alpha-1,-alpha,ply+1,true);
      if(sc>alpha&&red)sc=-negamax(depth-1,-alpha-1,-alpha,ply+1,true);
      if(sc>alpha&&sc<beta)sc=-negamax(depth-1,-beta,-alpha,ply+1,true);
    }
    unmake();if(aborted){pathH.length-=2;return 0;}
    if(sc>best){best=sc;bestM=m;}
    if(sc>alpha){alpha=sc;
      if(alpha>=beta){
        if(quiet){if(kl[0]!==m){kl[1]=kl[0];kl[0]=m;}hist[(side>0?0:4096)+(m&63)*64+((m>>6)&63)]+=depth*depth;}
        break;}
    }
  }
  pathH.length-=2;
  if(legal===0)return inC?-MATE+ply:0;
  var flag=best<=a0?2:best>=beta?1:0,store=best;
  if(store>MATE-200)store+=ply;else if(store<-MATE+200)store-=ply;
  if(TT.size>600000)TT.clear();
  TT.set(k,{d:depth,s:store,f:flag,m:bestM});
  return best;
}
function rootIter(d,alpha,beta,prevBest){
  var n=gen(0,false),L=mvs[0],S=msc[0],tt=TT.get(key()),ttm=tt?tt.m:0,i;
  for(i=0;i<n;i++){if(prevBest&&L[i]===prevBest)S[i]=3000000;else if(L[i]===ttm)S[i]=2000000;}
  var order=[];for(i=0;i<n;i++)order.push([S[i],L[i]]);order.sort(function(x,y){return y[0]-x[0];});
  var k0=key(),bestS=-MATE-1,bestM=0,legal=0;pathH.push(k0,0);
  for(i=0;i<order.length;i++){
    var m=order[i][1];if(!make(m))continue;legal++;
    var s2;
    if(legal===1)s2=-negamax(d-1,-beta,-alpha,1,true);
    else{s2=-negamax(d-1,-alpha-1,-alpha,1,true);if(s2>alpha&&s2<beta)s2=-negamax(d-1,-beta,-alpha,1,true);}
    unmake();if(aborted)break;
    if(s2>bestS){bestS=s2;bestM=m;}if(s2>alpha)alpha=s2;if(alpha>=beta)break;
  }
  pathH.length-=2;return {m:bestM,s:bestS,legal:legal};
}
function rootSearch(opts){
  var ms=opts.ms||300,maxD=opts.depth||8;nodes=0;aborted=false;deadline=ms>0?Date.now()+ms:0;
  var maxNodes=opts.nodes||0,res={move:0,score:0,depth:0,nodes:0},d;
  pathH.length=0;
  for(d=1;d<=maxD;d++){
    var al=-MATE-1,be=MATE+1,r;
    if(d>=5&&res.depth&&Math.abs(res.score)<MATE-300){al=res.score-40;be=res.score+40;}
    while(true){
      r=rootIter(d,al,be,res.move);if(aborted)break;
      if(r.legal>0&&r.s<=al&&al>-MATE-1){al=-MATE-1;continue;}
      if(r.legal>0&&r.s>=be&&be<MATE+1){be=MATE+1;continue;}
      break;
    }
    if(aborted)break;
    if(r.legal===0){res.score=inChk(side)?-MATE:0;res.depth=d;break;}
    res.move=r.m;res.score=r.s;res.depth=d;res.nodes=nodes;
    TT.set(key(),{d:d,s:r.s,f:0,m:r.m});
    if(opts.onDepth){var wh=side>0?r.s:-r.s;opts.onDepth({depth:d,cp:wh,mate:Math.abs(r.s)>MATE-100,from:[(r.m&63)>>3,r.m&7],to:[((r.m>>6)&63)>>3,(r.m>>6)&7],nodes:nodes});}
    if(Math.abs(r.s)>MATE-100)break;
    if(maxNodes&&nodes>maxNodes)break;
  }
  res.nodes=nodes;return res;
}


function startGS(){var t=['r','n','b','q','k','b','n','r'],bd=[],r,c;for(r=0;r<8;r++){bd.push([]);for(c=0;c<8;c++)bd[r].push(null);}
  for(c=0;c<8;c++){bd[0][c]={t:t[c],c:'b'};bd[1][c]={t:'p',c:'b'};bd[6][c]={t:'p',c:'w'};bd[7][c]={t:t[c],c:'w'};}
  return {board:bd,turn:'w',rights:{wK:true,wQ:true,bK:true,bQ:true},ep:null};}
function histKeys(hist){
  if(!hist||!hist.length)return null;loadGS(startGS());var set=new Set(),i,j;
  for(i=0;i<hist.length;i++){
    var f=hist[i].from[0]*8+hist[i].from[1],t=hist[i].to[0]*8+hist[i].to[1],n=gen(0,false),ok=false;
    for(j=0;j<n;j++){var m=mvs[0][j];if((m&63)===f&&((m>>6)&63)===t&&make(m)){ok=true;break;}}
    if(!ok)return null;if(i<hist.length-1)set.add(key());
  }
  return set;
}
function analyse(gs,opts){
  opts=opts||{};gameSet=histKeys(opts.hist);loadGS(gs);
  var r=rootSearch(opts),white=side>0?r.score:-r.score,m=r.move;
  return {from:m?[(m&63)>>3,m&7]:null,to:m?[((m>>6)&63)>>3,(m>>6)&7]:null,cp:white,depth:r.depth,nodes:r.nodes,mate:Math.abs(r.score)>MATE-100};
}
function quickScore(gs,depth){
  gameSet=null;loadGS(gs);
  var r=rootSearch({ms:0,depth:Math.max(1,depth),nodes:30000}),w=side>0?r.score:-r.score;
  if(Math.abs(w)>MATE-100)return (w>0?1:-1)*(1e5+(MATE-Math.abs(w)));
  return w;
}
function winPct(cp){if(cp>=MATE-100)return 100;if(cp<=-MATE+100)return 0;return 100/(1+Math.pow(10,-cp/400));}
function legalCount(gs){loadGS(gs);var n=gen(0,false),c=0,i;for(i=0;i<n;i++){if(make(mvs[0][i])){c++;unmake();}}return c;}
function perft(gs,d){loadGS(gs);function pf(dd,ply){if(dd===0)return 1;var n=gen(ply,false),t=0,L=mvs[ply],cp=[],i;for(i=0;i<n;i++)cp.push(L[i]);for(i=0;i<n;i++){if(make(cp[i])){t+=pf(dd-1,ply+1);unmake();}}return t;}return pf(d,0);}
function clearTT(){TT.clear();hist.fill(0);}
return {analyse:analyse,quickScore:quickScore,winPct:winPct,legalCount:legalCount,perft:perft,startGS:startGS,clearTT:clearTT};

};
if(typeof window!=='undefined')window.SBCore=SBCore;if(typeof module!=='undefined')module.exports=SBCore;
})();
