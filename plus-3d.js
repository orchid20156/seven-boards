/* Seven Boards: real 3D chess view (WebGL). Reads each chess board SVG the app draws, shows a lit 3D board with
   turned pieces on top of it, and forwards taps to the original square so every chess screen keeps working.
   Drag to turn the board. Falls back to the flat board if WebGL is not available. */
(function(){
if(window.__sb3d)return;
var LS='sb-3d';
function wants3d(){try{return localStorage.getItem(LS)!=='0';}catch(e){return true;}}
function setWants(v){try{localStorage.setItem(LS,v?'1':'0');}catch(e){}}

/* ---------------- tiny math ---------------- */
function mmul(a,b){var o=new Float32Array(16);for(var c=0;c<4;c++)for(var r=0;r<4;r++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
function persp(fy,as,n,f){var t=1/Math.tan(fy/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o;}
function norm(v){var l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function look(e,t,u){var f=norm([t[0]-e[0],t[1]-e[1],t[2]-e[2]]),s=norm(cross(f,u)),v=cross(s,f),o=new Float32Array(16);
  o[0]=s[0];o[4]=s[1];o[8]=s[2];o[1]=v[0];o[5]=v[1];o[9]=v[2];o[2]=-f[0];o[6]=-f[1];o[10]=-f[2];
  o[12]=-(s[0]*e[0]+s[1]*e[1]+s[2]*e[2]);o[13]=-(v[0]*e[0]+v[1]*e[1]+v[2]*e[2]);o[14]=(f[0]*e[0]+f[1]*e[1]+f[2]*e[2]);o[15]=1;return {m:o,f:f,s:s,u:v};}
function ident(){var o=new Float32Array(16);o[0]=o[5]=o[10]=o[15]=1;return o;}
function modelM(x,y,z,ry,s){var c=Math.cos(ry)*s,n=Math.sin(ry)*s,o=new Float32Array(16);o[0]=c;o[2]=-n;o[5]=s;o[8]=n;o[10]=c;o[12]=x;o[13]=y;o[14]=z;o[15]=1;return o;}

/* ---------------- meshes ---------------- */
function Mesh(){this.p=[];this.n=[];this.i=[];}
Mesh.prototype.v=function(x,y,z,nx,ny,nz){this.p.push(x,y,z);this.n.push(nx,ny,nz);return this.p.length/3-1;};
Mesh.prototype.add=function(m,tx,ty,tz,ry){var c=Math.cos(ry||0),s=Math.sin(ry||0),b=this.p.length/3,i;
  for(i=0;i<m.p.length;i+=3){var x=m.p[i],y=m.p[i+1],z=m.p[i+2],nx=m.n[i],ny=m.n[i+1],nz=m.n[i+2];
    this.p.push(x*c+z*s+tx,y+ty,-x*s+z*c+tz);this.n.push(nx*c+nz*s,ny,-nx*s+nz*c);}
  for(i=0;i<m.i.length;i++)this.i.push(m.i[i]+b);return this;};
function lathe(pr,seg){
  var M=new Mesh(),n=pr.length,sn=[],j,k;
  for(j=0;j<n-1;j++){var dr=pr[j+1][0]-pr[j][0],dy=pr[j+1][1]-pr[j][1],l=Math.hypot(dr,dy)||1;sn.push([dy/l,-dr/l]);}
  function nrm(j,end){ // normal at profile point j, for segment 'end' side
    var a=sn[j-1],b=sn[j];if(!a||!b||pr[j][2])return end;
    var x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y)||1;return [x/l,y/l];}
  for(j=0;j<n-1;j++){
    var n0=nrm(j,sn[j]),n1=nrm(j+1,sn[j]),base=M.p.length/3;
    for(k=0;k<=seg;k++){var a=k/seg*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
      M.v(pr[j][0]*c,pr[j][1],pr[j][0]*s,n0[0]*c,n0[1],n0[0]*s);
      M.v(pr[j+1][0]*c,pr[j+1][1],pr[j+1][0]*s,n1[0]*c,n1[1],n1[0]*s);}
    for(k=0;k<seg;k++){var q=base+k*2;M.i.push(q,q+1,q+2,q+1,q+3,q+2);}
  }
  return M;}
function arc(cx,cy,rx,ry,a0,a1,n){var o=[];for(var i=0;i<=n;i++){var a=(a0+(a1-a0)*i/n)*Math.PI/180;o.push([Math.max(0,cx+rx*Math.cos(a)),cy+ry*Math.sin(a)]);}return o;}
function box(x0,y0,z0,x1,y1,z1){var M=new Mesh(),F=[[0,0,1,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,-1,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],
  [1,0,0,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[-1,0,0,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],
  [0,1,0,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,-1,0,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]];
  F.forEach(function(f){var b=M.p.length/3;for(var i=3;i<7;i++)M.v(f[i][0],f[i][1],f[i][2],f[0],f[1],f[2]);M.i.push(b,b+1,b+2,b,b+2,b+3);});return M;}
function foot(r,h){return [[0,0],[r,0,1],[r,h*.5],[r*.92,h*.8],[r*.78,h*1.15]];}
function concat(a,b){return a.concat(b);}
function sph(r,y,from){return arc(0,y,r,r,from,90,12);}
function buildPieces(){
  var P={},SEG=36;
  // pawn
  P.p=lathe(concat(concat([[0,0],[.34,0,1],[.34,.07],[.31,.12],[.2,.18],[.14,.3],[.11,.44],[.11,.48],[.21,.5,1],[.21,.55],[.14,.6,1],[.09,.63]],arc(0,.8,.2,.2,-62,90,12).slice(0)),[]),SEG);
  // rook
  var rk=lathe([[0,0],[.38,0,1],[.38,.08],[.34,.14],[.26,.22],[.23,.4],[.23,.72],[.3,.8,1],[.33,.82,1],[.33,1.04,1],[.25,1.04,1],[.25,.95,1],[0,.95]],SEG);
  for(var i=0;i<6;i++){var a=i/6*Math.PI*2+Math.PI/6;rk.add(box(-.07,0,-.07,.07,.15,.07),Math.cos(a)*.29,1.04,Math.sin(a)*.29,-a);}
  // fix: merlons are boxes aligned tangentially; widen
  P.r=rk;
  // bishop
  var bs=concat(concat([[0,0],[.36,0,1],[.36,.08],[.32,.14],[.2,.22],[.14,.4],[.12,.62],[.12,.66],[.22,.7,1],[.22,.76],[.12,.82,1]],arc(0,1.13,.25,.37,-75,72,14)),[[.05,1.5,1]].concat(arc(0,1.55,.075,.075,-40,90,8)));
  P.b=lathe(bs,SEG);
  // queen
  var qn=concat(concat([[0,0],[.38,0,1],[.38,.08],[.34,.14],[.22,.24],[.15,.45],[.12,.8],[.12,.88],[.24,.92,1],[.24,.98],[.15,1.05,1],[.15,1.12],[.2,1.3],[.3,1.5],[.31,1.56,1],[.25,1.58,1],[.2,1.52,1],[.2,1.5,1],[.0,1.5]],[]),[]);
  var qm=lathe(qn,SEG);
  for(i=0;i<8;i++){var b2=i/8*Math.PI*2;qm.add(lathe(arc(0,0,.06,.06,-90,90,8),10),Math.cos(b2)*.27,1.58,Math.sin(b2)*.27,0);}
  qm.add(lathe(arc(0,0,.1,.1,-90,90,10),14),0,1.6,0,0);
  P.q=qm;
  // king
  var kn=[[0,0],[.4,0,1],[.4,.08],[.36,.14],[.23,.25],[.16,.48],[.13,.85],[.13,.93],[.26,.97,1],[.26,1.03],[.16,1.1,1],[.16,1.16],[.22,1.34],[.3,1.54],[.3,1.62,1],[.26,1.66],[.12,1.7],[0,1.7]];
  var km=lathe(kn,SEG);
  km.add(box(-.055,0,-.055,.055,.36,.055),0,1.66,0,0);km.add(box(-.16,0,-.05,.16,.1,.05),0,1.82,0,0);
  P.k=km;
  // knight
  var kb=lathe([[0,0],[.37,0,1],[.37,.08],[.33,.14],[.27,.22],[.27,.3,1],[0,.3]],SEG);
  var sil=[[-.28,.3],[.26,.3],[.2,.46],[.12,.58],[.2,.66],[.4,.67],[.45,.77],[.4,.9],[.26,1.0],[.2,1.12],[.12,1.27],[.04,1.14],[-.08,1.1],[-.24,.9],[-.34,.6]];
  var cx=0,cy=.7,L=[[1,.15],[.8,.2],[.55,.23]],d,ps,top=[];
  d=sil.length;
  var layers=L.map(function(l){return sil.map(function(p){return [cx+(p[0]-cx)*l[0],cy+(p[1]-cy)*l[0]];});});
  var head=new Mesh();
  function tri(a,b,c){var u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=norm(cross(u,v)),m=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3-.7,(a[2]+b[2]+c[2])/3];
    if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0)n=[-n[0],-n[1],-n[2]];var q=head.p.length/3;head.v(a[0],a[1],a[2],n[0],n[1],n[2]);head.v(b[0],b[1],b[2],n[0],n[1],n[2]);head.v(c[0],c[1],c[2],n[0],n[1],n[2]);head.i.push(q,q+1,q+2);}
  function quad(a,b,c,d2){tri(a,b,c);tri(a,c,d2);}
  var z=[L[0][1],L[1][1],L[2][1]];
  [1,-1].forEach(function(sg){
    for(var l=0;l<2;l++)for(var j=0;j<d;j++){var j2=(j+1)%d;
      var A=[layers[l][j][0],layers[l][j][1],sg*z[l]],B=[layers[l][j2][0],layers[l][j2][1],sg*z[l]],C=[layers[l+1][j2][0],layers[l+1][j2][1],sg*z[l+1]],D=[layers[l+1][j][0],layers[l+1][j][1],sg*z[l+1]];quad(A,B,C,D);}
    for(j=0;j<d;j++){j2=(j+1)%d;tri([cx,cy,sg*(z[2]+.03)],[layers[2][j][0],layers[2][j][1],sg*z[2]],[layers[2][j2][0],layers[2][j2][1],sg*z[2]]);}
  });
  for(j=0;j<d;j++){j2=(j+1)%d;quad([layers[0][j][0],layers[0][j][1],z[0]],[layers[0][j2][0],layers[0][j2][1],z[0]],[layers[0][j2][0],layers[0][j2][1],-z[0]],[layers[0][j][0],layers[0][j][1],-z[0]]);}
  // smooth-ish: head built with x forward; turn so forward = +x. Mesh.add rotates later by colour.
  kb.add(head,0,0,0,0);P.n=kb;
  var H={p:1.02,r:1.1,b:1.58,q:1.72,k:2.02,n:1.3};
  return {mesh:P,h:H};
}

/* ---------------- GL ---------------- */
var VS='attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP,uM,uS;varying vec3 vN,vW;void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM)*aN;gl_Position=uVP*(uS*w);}';
var FS='precision mediump float;varying vec3 vN,vW;uniform vec3 uCol,uEye,uL;uniform float uSpec,uFlat,uAlpha;void main(){if(uFlat>.5){gl_FragColor=vec4(0.,0.,0.,uAlpha);return;}vec3 N=normalize(vN),V=normalize(uEye-vW),H=normalize(uL+V);float nd=max(dot(N,uL),0.);float hemi=.3+.2*N.y;float rim=pow(1.-max(dot(N,V),0.),3.)*.12;vec3 c=uCol*(hemi+nd*.62)+vec3(1.,.97,.9)*uSpec*pow(max(dot(N,H),0.),48.)*(.35+nd)+rim;gl_FragColor=vec4(c,1.);}';

var R=null; // renderer
function initGL(){
  if(R)return R;
  var cv=document.createElement('canvas');cv.className='sb3d-cv';
  var gl=null;try{gl=cv.getContext('webgl',{antialias:true,alpha:true,stencil:true,premultipliedAlpha:true})||cv.getContext('experimental-webgl',{antialias:true,alpha:true,stencil:true});}catch(e){}
  if(!gl)return null;
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o;}
  var pg=gl.createProgram();gl.attachShader(pg,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pg);
  if(!gl.getProgramParameter(pg,gl.LINK_STATUS))return null;
  gl.useProgram(pg);
  var U={};['uVP','uM','uS','uCol','uEye','uL','uSpec','uFlat','uAlpha'].forEach(function(n){U[n]=gl.getUniformLocation(pg,n);});
  var aP=gl.getAttribLocation(pg,'aP'),aN=gl.getAttribLocation(pg,'aN');
  gl.enableVertexAttribArray(aP);gl.enableVertexAttribArray(aN);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.CULL_FACE);
  function up(m){var vb=gl.createBuffer(),n=m.p.length/3,d=new Float32Array(n*6);for(var i=0;i<n;i++){d[i*6]=m.p[i*3];d[i*6+1]=m.p[i*3+1];d[i*6+2]=m.p[i*3+2];d[i*6+3]=m.n[i*3];d[i*6+4]=m.n[i*3+1];d[i*6+5]=m.n[i*3+2];}
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);var ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.i),gl.STATIC_DRAW);return {vb:vb,ib:ib,n:m.i.length};}
  var built=buildPieces(),G={};
  Object.keys(built.mesh).forEach(function(k){G[k]=up(built.mesh[k]);});
  // pieces face along +x in model space; white faces -z
  G.sq=up(box(-.5,-.2,-.5,.5,0,.5));G.slab=up(box(-4.75,-.6,-4.75,4.75,.02,4.75));
  G.dot=up(lathe([[0,0],[.17,0,1],[.17,.025,1],[0,.025]],24));
  G.ring=up(lathe([[.36,0],[.36,.025,1],[.44,.025,1],[.44,0]],40));G.ringBig=up(lathe([[.41,0],[.41,.03,1],[.5,.03,1],[.5,0]],40));
  var RAD={};Object.keys(built.mesh).forEach(function(k){var m=built.mesh[k],a=new Float32Array(26),h=built.h[k];for(var i=0;i<m.p.length;i+=3){var b=Math.min(25,Math.floor(m.p[i+1]/h*25)),r=Math.hypot(m.p[i],m.p[i+2]);if(r>a[b])a[b]=r;}for(i=1;i<26;i++)if(a[i]<a[i-1]*.0)a[i]=a[i];RAD[k]=a;});
  R={RAD:RAD,cv:cv,gl:gl,U:U,aP:aP,aN:aN,G:G,H:built.h,yaw:0,pitch:1,dist:17.6,tYaw:0,tPitch:1,pieces:[],gone:[],cells:null,svg:null,on:false,raf:0,last:0};
  R.wood=[.36,.23,.13];
  return R;
}

/* ---------------- colour helpers ---------------- */
var probe=null,cc={};
function colour(s){
  if(!s)return null;if(cc[s])return cc[s];
  if(!probe){probe=document.createElement('i');probe.style.cssText='position:fixed;left:-99px;top:0;width:1px;height:1px;visibility:hidden';document.body.appendChild(probe);}
  probe.style.color='';probe.style.color=s;var v=getComputedStyle(probe).color,m=/rgba?\(([^)]+)\)/.exec(v),r;
  if(!m)return null;var a=m[1].split(',').map(Number);r=[a[0]/255,a[1]/255,a[2]/255,a.length>3?a[3]:1];cc[s]=r;return r;}
var GL={'\u2654':'k','\u265A':'k','\u2655':'q','\u265B':'q','\u2656':'r','\u265C':'r','\u2657':'b','\u265D':'b','\u2658':'n','\u265E':'n','\u2659':'p','\u265F':'p'};


/* ---------------- board styles ---------------- */
function hx(h){return [parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];}
var STY=[
 {id:'classic',n:'Classic wood',sw:['#F4EBD5','#A9784A'],fr:'#5c3b21',fs:.25,sq:.18,pw:'#ede0c2',pb:'#33292a',ws:.55,bs:.9,bg:'radial-gradient(ellipse at 50% 58%,rgba(120,80,40,.16),rgba(120,80,40,0) 68%)'},
 {id:'green',n:'Tournament green',l:'#eeeed2',d:'#769656',sw:['#eeeed2','#769656'],fr:'#3a3a38',fs:.2,sq:.12,pw:'#f4f1e6',pb:'#2b2b2b',ws:.5,bs:.8,bg:'radial-gradient(ellipse at 50% 58%,rgba(60,100,50,.18),rgba(0,0,0,0) 68%)'},
 {id:'marble',n:'Marble',l:'#ece9e2',d:'#69707c',sw:['#ece9e2','#69707c'],fr:'#26262b',fs:.7,sq:.75,pw:'#f6f3ec',pb:'#1f2024',ws:.9,bs:1.2,bg:'radial-gradient(ellipse at 50% 58%,rgba(90,95,110,.2),rgba(0,0,0,0) 68%)'},
 {id:'ice',n:'Ice blue',l:'#dff0ff',d:'#5b8fcb',sw:['#dff0ff','#5b8fcb'],fr:'#2a4a76',fs:.6,sq:.7,pw:'#f7fcff',pb:'#1d3253',ws:1,bs:1.1,bg:'radial-gradient(ellipse at 50% 58%,rgba(110,170,230,.25),rgba(0,0,0,0) 68%)'},
 {id:'rose',n:'Rosewood & maple',l:'#f1daa9',d:'#7b3c2a',sw:['#f1daa9','#7b3c2a'],fr:'#3e1d14',fs:.4,sq:.4,pw:'#f3e3bd',pb:'#2a1612',ws:.6,bs:.9,bg:'radial-gradient(ellipse at 50% 58%,rgba(140,60,40,.18),rgba(0,0,0,0) 68%)'},
 {id:'candy',n:'Candy pink',l:'#fff1f1',d:'#ee8aa0',sw:['#fff1f1','#ee8aa0'],fr:'#b04a66',fs:.5,sq:.5,pw:'#fffaf2',pb:'#5a3a72',ws:.7,bs:.9,bg:'radial-gradient(ellipse at 50% 58%,rgba(240,130,160,.22),rgba(0,0,0,0) 68%)'},
 {id:'night',n:'Midnight',l:'#4a5078',d:'#232644',sw:['#4a5078','#232644'],fr:'#0d0e1c',fs:.8,sq:.8,pw:'#ffe39a',pb:'#35d0c0',ws:1.2,bs:1.2,bg:'radial-gradient(ellipse at 50% 58%,#2b2f5a,#0f1124 78%)'}
];
var DEF={dark:null,light:null};
function styId(){try{var v=localStorage.getItem('sb-style');if(v&&STY.some(function(t){return t.id===v;}))return v;}catch(e){}return 'classic';}
function sty(){var id=styId(),t=STY[0];STY.forEach(function(x){if(x.id===id)t=x;});return t;}
function applyStyle(){
  var t=sty(),r=document.documentElement.style;
  if(!DEF.dark){DEF.dark=colour('var(--dark-square)')||[.66,.47,.29];DEF.light=colour('var(--light-square)')||[.96,.92,.84];}
  if(t.id==='classic'){r.removeProperty('--light-square');r.removeProperty('--dark-square');}else{r.setProperty('--light-square',t.l);r.setProperty('--dark-square',t.d);}
  if(R){R.cv.style.background=t.bg;}
}

/* ---------------- read a chess SVG ---------------- */
function readSvg(svg){
  var rects=[].slice.call(svg.querySelectorAll('rect')),base=[],i;
  var main=rects.filter(function(r){var f=r.getAttribute('fill');return f==='var(--dark-square)'||f==='var(--light-square)';});
  var tac=svg.classList.contains('tac-svg')?rects.filter(function(r){return r.hasAttribute('data-tac-sq');}):[];
  var tex=[].slice.call(svg.querySelectorAll('text')),hasGlyph=tex.some(function(t){return GL[(t.textContent||'').replace(/\uFE0E/g,'')];});
  if(main.length===64)base=main;else if(tac.length===64&&hasGlyph)base=tac;else return null;
  if(base[0]&&base[0].closest&&base[0].closest('[hidden]'))return null;
  var ox=1e9,oy=1e9,cs=+base[0].getAttribute('width');
  base.forEach(function(r){ox=Math.min(ox,+r.getAttribute('x'));oy=Math.min(oy,+r.getAttribute('y'));});
  var isTac=base===tac,dark=isTac?[.71,.53,.39]:null,light=isTac?[.94,.85,.71]:null;
  if(!isTac){var d=main.filter(function(r){return r.getAttribute('fill')==='var(--dark-square)';})[0],l=main.filter(function(r){return r.getAttribute('fill')==='var(--light-square)';})[0];dark=colour('var(--dark-square)')||[.66,.47,.29];light=colour('var(--light-square)')||[.96,.92,.84];}
  var st={svg:svg,dark:dark,light:light,tint:{},dots:[],rings:[],pieces:[]};
  function cell(x,y){return [Math.floor((y-oy)/cs+1e-6),Math.floor((x-ox)/cs+1e-6)];}
  function ok(c){return c[0]>=0&&c[0]<8&&c[1]>=0&&c[1]<8;}
  rects.forEach(function(r){
    if(base.indexOf(r)>=0){ if(isTac){var f=r.getAttribute('fill');if(f!=='#b58863'&&f!=='#f0d9b5'){var c0=cell(+r.getAttribute('x')+1,+r.getAttribute('y')+1),col=colour(f);if(ok(c0)&&col)st.tint[c0[0]+','+c0[1]]=[col[0],col[1],col[2],1];}} return;}
    var f=r.getAttribute('fill'),s=r.getAttribute('stroke'),c=cell(+r.getAttribute('x')+1,+r.getAttribute('y')+1);if(!ok(c)||r.hasAttribute('data-action'))return;
    if(f&&f!=='none'&&f!=='transparent'){var col=colour(f);if(col){var op=r.getAttribute('opacity');st.tint[c[0]+','+c[1]]=[col[0],col[1],col[2],(op==null?1:+op)*col[3]];}}
    else if(s&&s!=='none'){var cl=colour(s);if(cl&&+r.getAttribute('width')<=cs+1)st.rings.push({r:c[0],c:c[1],col:cl,big:false});}
  });
  [].slice.call(svg.querySelectorAll('circle')).forEach(function(e){
    var c=cell(+e.getAttribute('cx'),+e.getAttribute('cy')),rad=+e.getAttribute('r'),f=e.getAttribute('fill'),s=e.getAttribute('stroke');if(!ok(c))return;
    if(f&&f!=='none'){var col=colour(f);if(col&&rad<=12){var op=e.getAttribute('opacity');st.dots.push({r:c[0],c:c[1],col:[col[0],col[1],col[2]],a:(op==null?1:+op)*col[3]});}}
    else if(s&&s!=='none'){var cl=colour(s);if(cl)st.rings.push({r:c[0],c:c[1],col:cl,big:rad>=22});}
  });
  tex.forEach(function(t){
    var g=GL[(t.textContent||'').replace(/\uFE0E/g,'')];if(!g)return;
    var fill=colour(t.getAttribute('fill'))||[0,0,0,1],lum=.299*fill[0]+.587*fill[1]+.114*fill[2];
    var an=t.querySelector('animate[attributeName="x"]'),ay=t.querySelector('animate[attributeName="y"]');
    var c;if(an&&ay){c=cell(+an.getAttribute('to'),+ay.getAttribute('to'));}else c=cell(+t.getAttribute('x'),+t.getAttribute('y'));
    if(!ok(c))return;
    var p={t:g,w:lum>=.4,r:c[0],c:c[1],a:t.getAttribute('opacity')==null?1:+t.getAttribute('opacity')};
    if(an&&ay){var f0=cell(+an.getAttribute('from'),+ay.getAttribute('from'));p.from=f0;}
    st.pieces.push(p);
  });
  return st;
}

/* ---------------- piece bookkeeping (so moves slide) ---------------- */
function px(c){return c-3.5;}
function sync(st,now){
  var old=R.pieces,used=[],out=[],i,j,np;
  var rest=[];
  st.pieces.forEach(function(n){
    var hit=-1;for(j=0;j<old.length;j++)if(!used[j]&&!old[j].mv&&old[j].t===n.t&&old[j].w===n.w&&old[j].r===n.r&&old[j].c===n.c){hit=j;break;}
    if(hit>=0){used[hit]=1;old[hit].a=n.a;out.push(old[hit]);}else rest.push(n);});
  rest.forEach(function(n){
    var hit=-1;for(j=0;j<old.length;j++)if(!used[j]&&old[j].t===n.t&&old[j].w===n.w){hit=j;break;}
    np={t:n.t,w:n.w,r:n.r,c:n.c,a:n.a,x:px(n.c),z:px(n.r),s:1,tw:null,lift:0};
    if(n.from){np.tw={x0:px(n.from[1]),z0:px(n.from[0]),x1:px(n.c),z1:px(n.r),t0:now,d:.36};}
    else if(hit>=0){used[hit]=1;var o=old[hit];np.tw={x0:o.x,z0:o.z,x1:px(n.c),z1:px(n.r),t0:now,d:.36};np.x=o.x;np.z=o.z;}
    else{np.s=.01;np.grow=now;}
    out.push(np);});
  for(j=0;j<old.length;j++)if(!used[j]){old[j].die=now;R.gone.push(old[j]);}
  R.pieces=out;
}

/* ---------------- draw ---------------- */
function drawMesh(g,M,col,spec,flat,alpha,S){
  var gl=R.gl,U=R.U;gl.bindBuffer(gl.ARRAY_BUFFER,g.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.ib);
  gl.vertexAttribPointer(R.aP,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(R.aN,3,gl.FLOAT,false,24,12);
  gl.uniformMatrix4fv(U.uM,false,M);gl.uniformMatrix4fv(U.uS,false,S||R.I);gl.uniform3fv(U.uCol,col);gl.uniform1f(U.uSpec,spec);gl.uniform1f(U.uFlat,flat?1:0);gl.uniform1f(U.uAlpha,alpha||0);
  gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0);}
var LD=norm([-.45,1,.55]);
function shadowM(h){var a=LD[0]/LD[1],b=LD[2]/LD[1];
  // column-major: x' = x - a*y + a*h ; y' = h ; z' = z - b*y + b*h
  var m=new Float32Array(16);m[0]=1;m[4]=-a;m[12]=a*h;m[13]=h;m[6]=-b;m[10]=1;m[14]=b*h;m[15]=1;return m;}
function resize(){
  var s=R.svg;if(!s||!s.isConnected)return;var par=s.parentElement,pr=par.getBoundingClientRect(),sr=s.getBoundingClientRect();
  var w=Math.max(120,Math.round(sr.width)),h=Math.max(120,Math.round(sr.height)),dpr=Math.min(window.devicePixelRatio||1,2);
  var L=Math.round(sr.left-pr.left+par.scrollLeft-par.clientLeft),T=Math.round(sr.top-pr.top+par.scrollTop-par.clientTop),cv=R.cv;
  if(cv._w!==w||cv._h!==h||cv._d!==dpr){cv._w=w;cv._h=h;cv._d=dpr;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.width=w+'px';cv.style.height=h+'px';}
  if(cv._l!==L||cv._t!==T){cv._l=L;cv._t=T;cv.style.left=L+'px';cv.style.top=T+'px';}
}
function camera(){
  var cp=Math.cos(R.pitch),e=[R.dist*Math.sin(R.yaw)*cp,.4+R.dist*Math.sin(R.pitch),.4+R.dist*Math.cos(R.yaw)*cp];
  var v=look(e,[0,.3,.2],[0,1,0]);R.cam={e:e,v:v,fov:34*Math.PI/180};R.VP=mmul(persp(R.cam.fov,1,1,60),v.m);}
function ang(p){if(p.t!=='n')return 0;var phi=p.c<4?.75:-.75;return p.w?Math.PI/2-phi:-Math.PI/2+phi;}
function ease(t){return t<0?0:t>1?1:t*t*(3-2*t);}
function frame(now){
  R.raf=0;if(!R.on||!R.svg||!R.svg.isConnected||!R.cv.isConnected)return;
  now=now/1000;resize();var gl=R.gl,cv=R.cv,st=R.state;
  R.yaw+=(R.tYaw-R.yaw)*.18;R.pitch+=(R.tPitch-R.pitch)*.18;
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
  camera();gl.uniformMatrix4fv(R.U.uVP,false,R.VP);gl.uniform3fv(R.U.uEye,R.cam.e);gl.uniform3fv(R.U.uL,LD);
  if(!R.I)R.I=ident();var G=R.G,i,j;
  // board
  var th=sty(),dk=th.d?hx(th.d):DEF.dark,lt=th.l?hx(th.l):DEF.light;
  drawMesh(G.slab,ident(),hx(th.fr),th.fs,false,0);
  for(i=0;i<8;i++)for(j=0;j<8;j++){
    var base=((i+j)%2===1)?dk:lt,t=st.tint[i+','+j],c=[base[0],base[1],base[2]];
    if(t){var a=t[3];c=[c[0]*(1-a)+t[0]*a,c[1]*(1-a)+t[1]*a,c[2]*(1-a)+t[2]*a];}
    drawMesh(G.sq,modelM(px(j),.07,px(i),0,1),c,th.sq,false,0);}
  // markers
  st.dots.forEach(function(d){drawMesh(G.dot,modelM(px(d.c),.075,px(d.r),0,1),[d.col[0]*.9,d.col[1]*.9,d.col[2]*.9],.3,false,0);});
  st.rings.forEach(function(d){drawMesh(d.big?G.ringBig:G.ring,modelM(px(d.c),.075,px(d.r),0,1),[d.col[0],d.col[1],d.col[2]],.3,false,0);});
  // pieces
  var list=R.pieces.concat(R.gone),live=[];
  list.forEach(function(p){
    var lift=0,x=p.x,z=p.z;
    if(p.tw){var u=(now-p.tw.t0)/p.tw.d,e=ease(u);x=p.tw.x0+(p.tw.x1-p.tw.x0)*e;z=p.tw.z0+(p.tw.z1-p.tw.z0)*e;lift=Math.sin(Math.min(1,Math.max(0,u))*Math.PI)*(p.t==='n'?.9:.35);if(u>=1){p.tw=null;x=p.x=p.tw?x:px(p.c);z=p.z=px(p.r);}else{p.x=x;p.z=z;}}
    var s=p.s;if(p.grow!=null){s=ease((now-p.grow)/.3);if(s>=1){s=1;p.grow=null;}p.s=s;}
    if(p.die!=null){s=1-ease((now-p.die)/.25);if(s<=0)return;}
    var sel=!p.tw&&st.tint[p.r+','+p.c]&&!p.die;p.lift+= ((sel?.16:0)-p.lift)*.25;
    p._x=x;p._z=z;p._y=lift+p.lift;p._s=Math.max(s,.01);live.push(p);});
  R.gone=R.gone.filter(function(p){return p.die!=null&&now-p.die<.26;});
  // shadows (stencil keeps overlapping shadows from darkening twice)
  gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.NOTEQUAL,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);gl.depthMask(false);
  var SM=shadowM(.077);
  live.forEach(function(p){var ry=ang(p);drawMesh(G[p.t],modelM(p._x,p._y,p._z,ry,p._s),[0,0,0],0,true,.3*p.a,SM);});
  gl.depthMask(true);gl.disable(gl.STENCIL_TEST);
  live.forEach(function(p){var ry=ang(p),col=p.w?hx(th.pw):hx(th.pb),a=p.a;
    if(a<1)col=[col[0]*a+.5*(1-a),col[1]*a+.5*(1-a),col[2]*a+.5*(1-a)];
    drawMesh(G[p.t],modelM(p._x,p._y,p._z,ry,p._s),col,p.w?th.ws:th.bs,false,0);});
  R.raf=requestAnimationFrame(frame);
}
function start(){if(R&&!R.raf&&R.on)R.raf=requestAnimationFrame(frame);}

/* ---------------- picking and dragging ---------------- */
function pick(ev){
  var r=R.cv.getBoundingClientRect(),nx=(ev.clientX-r.left)/r.width*2-1,ny=1-(ev.clientY-r.top)/r.height*2,v=R.cam.v,th=Math.tan(R.cam.fov/2);
  var d=norm([v.f[0]+v.s[0]*nx*th+v.u[0]*ny*th,v.f[1]+v.s[1]*nx*th+v.u[1]*ny*th,v.f[2]+v.s[2]*nx*th+v.u[2]*ny*th]),o=R.cam.e,best=1e9,hit=null;
  R.pieces.forEach(function(p){
    var h=R.H[p.t]*p.s,rad=R.RAD[p.t],tm=null;
    for(var t=Math.max(0,Math.hypot(o[0]-p._x,o[1],o[2]-p._z)-4);t<Math.hypot(o[0]-p._x,o[1],o[2]-p._z)+4;t+=.04){
      var x=o[0]+d[0]*t-p._x,y=o[1]+d[1]*t-p._y,z=o[2]+d[2]*t-p._z;if(y<0||y>h)continue;
      var bi=Math.min(25,Math.floor(y/h*25)),r=Math.max(rad[bi],rad[Math.max(0,bi-1)],rad[Math.min(25,bi+1)])*p.s+.06;
      if(x*x+z*z<=r*r){tm=t;break;}}
    if(tm!==null&&tm<best){best=tm;hit=[p.r,p.c];}});
  if(hit)return hit;
  if(d[1]>=-1e-6)return null;var t=(.07-o[1])/d[1],x=o[0]+d[0]*t,z=o[2]+d[2]*t,c=Math.floor(x+4),rw=Math.floor(z+4);
  return (c>=0&&c<8&&rw>=0&&rw<8)?[rw,c]:null;}
function wire(cv){
  var dn=null;
  cv.addEventListener('pointerdown',function(e){dn={x:e.clientX,y:e.clientY,yaw:R.tYaw,pit:R.tPitch,drag:false,id:e.pointerId};try{cv.setPointerCapture(e.pointerId);}catch(_){}});
  cv.addEventListener('pointermove',function(e){if(!dn)return;var dx=e.clientX-dn.x,dy=e.clientY-dn.y;
    if(!dn.drag&&Math.hypot(dx,dy)>6)dn.drag=true;
    if(dn.drag){R.tYaw=dn.yaw-dx*.011;if(e.pointerType!=='touch')R.tPitch=Math.max(.35,Math.min(1.42,dn.pit+dy*.007));}});
  function up(e){if(!dn)return;var d=dn;dn=null;if(d.drag||e.type==='pointercancel')return;
    var c=pick(e);if(!c||!R.svg)return;var el=R.svg.querySelector('rect[data-r="'+c[0]+'"][data-c="'+c[1]+'"]')||R.svg.querySelector('rect[data-tac-sq="'+c[0]+','+c[1]+'"]');
    if(el)el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));}
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('dblclick',function(){R.tYaw=0;R.tPitch=1;});
}

/* ---------------- mounting ---------------- */
var bar=null,busy=false,cur=null;
function makeBar(){
  var b=document.createElement('div');b.className='sb3d-bar';
  b.innerHTML='<button type="button" data-sb3d="mode" title="Switch between the 3D and flat board"></button><button type="button" data-sb3d="reset" title="Reset the view">\u27F2</button><button type="button" data-sb3d="style" title="Board style">\uD83C\uDFA8</button><div class="sb3d-pop" hidden>'+STY.map(function(t){return '<button type="button" data-sb3d-st="'+t.id+'"><i style="background:linear-gradient(135deg,'+t.sw[0]+' 50%,'+t.sw[1]+' 50%)"></i><span>'+t.n+'</span></button>';}).join('')+'</div>';
  b.addEventListener('click',function(e){var t=e.target.closest('[data-sb3d]');e.stopPropagation();
    var st2=e.target.closest('[data-sb3d-st]');if(st2){try{localStorage.setItem('sb-style',st2.dataset.sb3dSt);}catch(_){}applyStyle();b.querySelector('.sb3d-pop').hidden=true;return;}
    if(!t){return;}if(t.dataset.sb3d==='style'){var pp=b.querySelector('.sb3d-pop');pp.hidden=!pp.hidden;return;}
    if(t.dataset.sb3d==='mode'){setWants(!wants3d());attach(cur,true);}else if(R){R.tYaw=0;R.tPitch=1;}});
  return b;}
function styleOnce(){
  if(document.getElementById('sb3d-css'))return;var s=document.createElement('style');s.id='sb3d-css';
  s.textContent='.sb3d-cv{position:absolute;z-index:3;touch-action:pan-y;cursor:grab;border-radius:12px;background:radial-gradient(ellipse at 50% 58%,rgba(120,80,40,.16),rgba(120,80,40,0) 68%)}.sb3d-cv:active{cursor:grabbing}'+
  '.sb3d-bar{position:absolute;z-index:4;top:6px;right:6px;display:flex;gap:4px}.sb3d-bar button{font:600 12px/1 system-ui,sans-serif;padding:6px 9px;min-width:34px;border-radius:999px;border:1px solid rgba(0,0,0,.25);background:rgba(255,250,240,.92);color:#3a2a1a;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.25)}.sb3d-bar button:hover{background:#fff}.sb3d-pop{position:absolute;top:34px;right:0;background:rgba(255,250,240,.98);border:1px solid rgba(0,0,0,.2);border-radius:12px;padding:6px;box-shadow:0 4px 14px rgba(0,0,0,.3);display:grid;gap:2px;min-width:170px}.sb3d-pop[hidden]{display:none}.sb3d-pop button{display:flex;align-items:center;gap:8px;border-radius:8px;text-align:left;font-weight:500;box-shadow:none;border:0;background:transparent;padding:6px 8px}.sb3d-pop button:hover{background:rgba(0,0,0,.07)}.sb3d-pop i{width:22px;height:22px;border-radius:6px;border:1px solid rgba(0,0,0,.3);flex:none}';
  document.head.appendChild(s);}
function attach(svg,force){
  if(!svg||!svg.isConnected)return;styleOnce();applyStyle();busy=true;
  var par=svg.parentElement;if(getComputedStyle(par).position==='static')par.style.position='relative';
  if(!bar)bar=makeBar();
  var want=wants3d()&&!!initGL();
  if(!R&&want===false&&wants3d())want=false;
  bar.querySelector('[data-sb3d="mode"]').textContent=want?'2D':'3D';
  bar.querySelector('[data-sb3d="reset"]').style.display=want?'':'none';bar.querySelector('[data-sb3d="style"]').style.display='';
  if(bar.parentElement!==par)par.appendChild(bar);
  if(want){
    if(!R.wired){wire(R.cv);R.wired=true;}
    if(R.cv.parentElement!==par)par.appendChild(R.cv);
    R.cv.style.display='';R.svg=svg;R.state=svg._sb3d;R.on=true;svg.style.visibility='hidden';
    sync(svg._sb3d,performance.now()/1000);resize();start();
  }else{
    if(R){R.on=false;R.cv.style.display='none';}svg.style.visibility='';
    if(!initGL()&&wants3d())bar.querySelector('[data-sb3d="mode"]').style.display='none';
  }
  busy=false;}
function scan(){
  if(busy)return;
  var all=document.querySelectorAll('svg'),best=null,bw=0,i;
  for(i=0;i<all.length;i++){var s=all[i];
    if(s._sb3d===undefined){s._sb3d=null;try{s._sb3d=readSvg(s);}catch(e){s._sb3d=null;}}
    if(s._sb3d&&s.isConnected){var w=s.getBoundingClientRect().width;if(w>bw&&w>=160){bw=w;best=s;}}}
  if(best!==cur){cur=best;if(best)attach(best);else if(R){R.on=false;if(R.cv.parentElement)R.cv.style.display='none';}}
  else if(best&&R&&R.on&&!R.cv.isConnected)attach(best);
}
function project(r,c,y){var v=R.VP,x=px(c),z=px(r),w=v[3]*x+v[7]*(y||0)+v[11]*z+v[15],X=(v[0]*x+v[4]*(y||0)+v[8]*z+v[12])/w,Y=(v[1]*x+v[5]*(y||0)+v[9]*z+v[13])/w,b=R.cv.getBoundingClientRect();return [b.left+(X+1)/2*b.width,b.top+(1-Y)/2*b.height];}
window.__sb3d={project:project,scan:scan,state:function(){return {on:!!(R&&R.on),pieces:R?R.pieces.length:0};},R:function(){return R;}};
var mo=new MutationObserver(function(){scan();});
function boot(){mo.observe(document.body,{childList:true,subtree:true});scan();}
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
})();
