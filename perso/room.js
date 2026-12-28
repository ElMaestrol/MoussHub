/* ---------- chambre 3D autour de la figurine ----------
   Tout est généré en code (aucun fichier à télécharger). Les murs sont rendus « de l'intérieur » (BackSide) :
   le mur entre la caméra et la figurine disparaît tout seul quand on tourne, et ses meubles sont masqués avec lui.
   Chaque mur regroupe ses meubles en 2 maillages (mat / métal) avec couleurs par sommet : très peu d'appels de dessin. */
const ROOM={W:5.6,D:5.2,H:2.7};
const RM={g:null,walls:[],win:null,lamp:null,screen:null,sky:''};
function rmCanvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function rmTex(c,rep){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
const rmRnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(20250);
/* ombre douce peinte (shadowBlur : marche partout, Safari compris) */
function rmSoft(x,cx,cy,w,h,blur,a){x.save();x.shadowColor=`rgba(20,14,8,${a})`;x.shadowBlur=blur;x.shadowOffsetX=10000;x.fillStyle='#000';x.fillRect(cx-w/2-10000,cy-h/2,w,h);x.restore()}

/* --- textures --- */
function rmFloorTex(n){const {W,D}=ROOM;return rmCanvas(n,n,(x,w,h)=>{
  const pw=0.15/W*w;x.fillStyle='#8a6440';x.fillRect(0,0,w,h);
  for(let px=0;px<w;px+=pw){let py=-rmRnd()*h*.4;while(py<h){const L=(0.9+rmRnd()*1.1)/D*h,c=[150+rmRnd()*30,108+rmRnd()*22,70+rmRnd()*18];
    x.fillStyle=`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;x.fillRect(px,py,pw,L);
    // veinage
    x.strokeStyle='rgba(70,44,22,.13)';x.lineWidth=Math.max(1,n/1400);for(let k=0;k<7;k++){const gx=px+rmRnd()*pw;x.beginPath();x.moveTo(gx,py);x.bezierCurveTo(gx+pw*(rmRnd()-.5)*.6,py+L*.3,gx+pw*(rmRnd()-.5)*.6,py+L*.7,gx+pw*(rmRnd()-.5)*.3,py+L);x.stroke()}
    if(rmRnd()<.25){x.fillStyle='rgba(60,36,18,.25)';x.beginPath();x.ellipse(px+pw*rmRnd(),py+L*rmRnd(),pw*.12,pw*.07,0,0,7);x.fill()}
    x.fillStyle='rgba(40,25,12,.55)';x.fillRect(px,py,pw,Math.max(1,n/900));py+=L}
   x.fillStyle='rgba(40,25,12,.5)';x.fillRect(px,0,Math.max(1,n/900),h)}
  // vernis : léger dégradé de brillance
  const gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,'rgba(255,240,220,.06)');gr.addColorStop(1,'rgba(0,0,0,.05)');x.fillStyle=gr;x.fillRect(0,0,w,h);
  // occlusion le long des murs + ombres des meubles (coordonnées en mètres → pixels)
  const M=(mx,mz)=>[(mx/W+.5)*w,(.5-mz/D)*h],S=v=>v/W*w;   // rangée 0 du canevas = côté +z (face inférieure du cube)
  const edge=(a,b,c,d)=>{const g=x.createLinearGradient(a,b,c,d);g.addColorStop(0,'rgba(25,15,6,.45)');g.addColorStop(1,'rgba(25,15,6,0)');return g};
  const e=S(.35);x.fillStyle=edge(0,0,0,e);x.fillRect(0,0,w,e);x.fillStyle=edge(0,h,0,h-e);x.fillRect(0,h-e,w,e);x.fillStyle=edge(0,0,e,0);x.fillRect(0,0,e,h);x.fillStyle=edge(w,0,w-e,0);x.fillRect(w-e,0,e,h);
  for(const [mx,mz,sw,sd,a] of RM_SHADOWS){const [cx,cy]=M(mx,mz);rmSoft(x,cx,cy,S(sw),S(sd),S(.18),a)}})}
function rmWallTex(base,n){return rmCanvas(n,n,(x,w,h)=>{x.fillStyle=base;x.fillRect(0,0,w,h);
  // peinture : grain très léger
  const id=x.getImageData(0,0,w,h),d=id.data;for(let i=0;i<d.length;i+=4){const v=(rmRnd()-.5)*7;d[i]+=v;d[i+1]+=v;d[i+2]+=v}x.putImageData(id,0,0);
  // occlusion : coins, sol, plafond
  const g1=x.createLinearGradient(0,h,0,h*.72);g1.addColorStop(0,'rgba(30,20,10,.32)');g1.addColorStop(1,'rgba(30,20,10,0)');x.fillStyle=g1;x.fillRect(0,0,w,h);
  const g2=x.createLinearGradient(0,0,0,h*.18);g2.addColorStop(0,'rgba(30,20,10,.18)');g2.addColorStop(1,'rgba(30,20,10,0)');x.fillStyle=g2;x.fillRect(0,0,w,h);
  for(const [a,b] of [[0,w*.12],[w,w*.88]]){const g=x.createLinearGradient(a,0,b,0);g.addColorStop(0,'rgba(30,20,10,.26)');g.addColorStop(1,'rgba(30,20,10,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}})}
function rmRugTex(){return rmCanvas(512,384,(x,w,h)=>{x.fillStyle='#3d3f44';x.fillRect(0,0,w,h);
  const id=x.getImageData(0,0,w,h),d=id.data;for(let i=0;i<d.length;i+=4){const v=(rmRnd()-.5)*22;d[i]+=v;d[i+1]+=v;d[i+2]+=v}x.putImageData(id,0,0);
  x.strokeStyle='#c9b48f';x.lineWidth=7;x.strokeRect(22,22,w-44,h-44);x.strokeStyle='rgba(201,180,143,.55)';x.lineWidth=2;x.strokeRect(36,36,w-72,h-72)})}
function rmPosterTex(){return rmCanvas(256,360,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1d1f24');g.addColorStop(1,'#2b1d1b');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle='#b3202b';x.beginPath();x.arc(w/2,h*.4,70,0,7);x.fill();x.fillStyle='#1d1f24';x.beginPath();x.arc(w/2+18,h*.4-10,58,0,7);x.fill();
  x.fillStyle='#efe7da';x.font='800 34px system-ui,sans-serif';x.textAlign='center';x.fillText('DISCIPLINE',w/2,h*.74);
  x.font='500 15px system-ui,sans-serif';x.fillStyle='#c9b48f';x.fillText('bat la motivation',w/2,h*.82)})}
function rmScreenTex(){return rmCanvas(320,200,(x,w,h)=>{x.fillStyle='#14171c';x.fillRect(0,0,w,h);x.fillStyle='#1f242c';x.fillRect(0,0,w,18);
  const C=['#7aa2d6','#c9b48f','#8fbf8f','#d08770','#b7bdc8'];for(let i=0;i<11;i++){let px=14+(i%3)*10;for(let k=0;k<3+rmRnd()*4;k++){const L=12+rmRnd()*46;x.fillStyle=C[(i+k)%C.length];x.globalAlpha=.85;x.fillRect(px,28+i*15,L,6);px+=L+6}}
  x.globalAlpha=1;x.strokeStyle='#d08770';x.lineWidth=2;x.beginPath();for(let i=0;i<10;i++)x.lineTo(222+i*9,150-Math.sin(i*.9)*18-i*4);x.stroke()})}
function rmSkyTex(p){return rmCanvas(128,192,(x,w,h)=>{const S={matin:['#f6d7b0','#cfe1f2'],jour:['#bcd8f2','#e9f2fb'],soir:['#f0a36b','#5a5f8f'],nuit:['#0e1630','#27365e']}[p]||['#bcd8f2','#e9f2fb'];
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,S[1]);g.addColorStop(1,S[0]);x.fillStyle=g;x.fillRect(0,0,w,h);
  // silhouettes d'immeubles au loin
  x.fillStyle=p==='nuit'?'#090d1c':'rgba(70,80,100,.35)';for(let i=0,px=0;px<w;i++){const bw=14+rmRnd()*20,bh=30+rmRnd()*50;x.fillRect(px,h-bh,bw,bh);if(p==='nuit'){x.fillStyle='#f2c66d';for(let k=0;k<4;k++)x.fillRect(px+3+rmRnd()*(bw-6),h-bh+5+rmRnd()*(bh-10),2,2);x.fillStyle='#090d1c'}px+=bw+2}})}

/* --- géométrie : on accumule des pièces puis on fusionne --- */
function rmKit(){const parts={mat:[],met:[]},m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),c=new THREE.Color();
 const add=(kind,geo,x,y,z,col,ry=0,rx=0,rz=0,sh=true)=>{const g=geo.index?geo.toNonIndexed():geo;e.set(rx,ry,rz);m.compose(new THREE.Vector3(x,y,z),q.setFromEuler(e),new THREE.Vector3(1,1,1));g.applyMatrix4(m);
  c.set(col);const n=g.attributes.normal,cnt=g.attributes.position.count,a=new Float32Array(cnt*3);
  for(let i=0;i<cnt;i++){const k=sh?(.82+.18*Math.max(0,n.getY(i))-.12*Math.max(0,-n.getY(i))):1;a[i*3]=c.r*k;a[i*3+1]=c.g*k;a[i*3+2]=c.b*k}
  g.setAttribute('color',new THREE.BufferAttribute(a,3));parts[kind].push(g)};
 return{parts,
  box:(w,h,d,x,y,z,col,ry=0,kind='mat')=>{if(typeof ry==='string'){kind=ry;ry=0}add(kind,new THREE.BoxGeometry(w,h,d),x,y+h/2,z,col,ry)},
  cyl:(r1,r2,h,x,y,z,col,seg=16,kind='mat',rx=0,rz=0,ry=0)=>add(kind,new THREE.CylinderGeometry(r1,r2,h,seg),x,y,z,col,ry,rx,rz),
  sph:(r,x,y,z,col,sx=1,sy=1,sz=1,kind='mat')=>{const g=new THREE.SphereGeometry(r,14,10);g.scale(sx,sy,sz);add(kind,g,x,y,z,col)},
  tor:(r,t,x,y,z,col,rx=0,ry=0,kind='met')=>add(kind,new THREE.TorusGeometry(r,t,8,20),x,y,z,col,ry,rx)}}
function rmMerge(list){if(!list.length)return null;let n=0;list.forEach(g=>n+=g.attributes.position.count);const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;
 list.forEach(g=>{P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);C.set(g.attributes.color.array,o*3);o+=g.attributes.position.count;g.dispose()});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));return g}

/* ombres peintes au sol : [x, z, largeur, profondeur, opacité] */
const RM_SHADOWS=[[-1.6,-2.43,1.5,.45,.55],[1.25,-2.25,1.55,.8,.35],[1.15,-1.55,.62,.62,.35],[2.55,-.6,.5,1.4,.45],[-.25,2.0,1.7,1.25,.4],[-1.95,1.2,.55,.55,.35],[0,0,2.2,1.6,.12]];

function rmBack(k){const {D}=ROOM,z0=-D/2;const wood='#6b4a30',woodD='#4a3322';
 // bibliothèque
 const bx=-1.6,bw=1.4,bd=.34,bh=2.1,bz=z0+bd/2;
 k.box(bw,.04,bd,bx,0,bz,woodD);k.box(.035,bh,bd,bx-bw/2,0,bz,wood);k.box(.035,bh,bd,bx+bw/2,0,bz,wood);k.box(bw,.035,bd,bx,bh-.035,bz,wood);k.box(bw,bh,.015,bx,0,z0+.008,'#3a2a1d');
 const BOOK=['#7b2d2a','#2f4a6b','#c9b48f','#3d5a3d','#8a6d3b','#efe7da','#4a4f57','#a0522d','#1f2a36','#6b5b8a','#b98d4a','#2b2b2b'];
 for(let s=0;s<5;s++){const y=.08+s*.41;if(s)k.box(bw-.03,.03,bd-.02,bx,y-.03,bz,wood);let px=bx-bw/2+.04;const end=bx+bw/2-.04;let lean=0;
  while(px<end-.03){const r=rmRnd();
   if(s===2&&px>bx-.1&&px<bx+.2){// gants de boxe rouges posés sur l'étagère
    k.sph(.075,px+.08,y+.07,bz+.02,'#9c1c24',1,.9,1.25);k.cyl(.05,.05,.07,px+.08,y+.07,bz-.11,'#efe7da',12,'mat',Math.PI/2);
    k.sph(.075,px+.25,y+.07,bz+.02,'#9c1c24',1,.9,1.25);k.cyl(.05,.05,.07,px+.25,y+.07,bz-.11,'#efe7da',12,'mat',Math.PI/2);px+=.36;continue}
   if(s===0&&px>bx+.25&&px<bx+.4){// trophée
    k.cyl(.05,.06,.05,px+.06,y+.025,bz,'#2b2b2b');k.cyl(.012,.012,.12,px+.06,y+.11,bz,'#c9a23a',8,'met');k.cyl(.05,.02,.07,px+.06,y+.2,bz,'#c9a23a',14,'met');px+=.16;continue}
   if(r<.08&&!lean){// pile de livres couchés
    let yy=y;for(let i=0;i<3;i++){const t=.03+rmRnd()*.02;k.box(.22,t,.17,px+.11,yy,bz+.02,BOOK[(rmRnd()*BOOK.length)|0]);yy+=t}px+=.26;continue}
   const t=.022+rmRnd()*.03,hh=.2+rmRnd()*.12,dd=.15+rmRnd()*.06,col=BOOK[(rmRnd()*BOOK.length)|0];
   if(r>.96&&px+.15<end){k.box(t,hh,dd,px+.06,y,bz,col,0,'mat');lean=1;px+=.1;continue}
   k.box(t,hh,dd,px+t/2,y,bz+(bd-dd)/2-.02,col);px+=t+.002}}
 // barre de traction murale, au centre derrière la figurine
 for(const sx of [-.55,.55]){k.box(.06,.32,.05,sx,1.98,z0+.025,'#1e1f22','met');k.box(.05,.05,.5,sx,2.24,z0+.25,'#1e1f22','met');k.box(.05,.05,.42,sx,2.1,z0+.21,'#1e1f22','met')}
 k.cyl(.016,.016,1.24,0,2.28,z0+.46,'#c8ccd2',14,'met',0,Math.PI/2);for(const sx of [-.42,.42])k.cyl(.019,.019,.16,sx,2.28,z0+.46,'#1a1a1a',12,'mat',0,Math.PI/2);
 // bureau
 const dx=1.25,dw=1.5,dd2=.7,dz=z0+dd2/2+.02;k.box(dw,.035,dd2,dx,.72,dz,'#7a5536');for(const lx of [-dw/2+.05,dw/2-.05])for(const lz of [-dd2/2+.05,dd2/2-.05])k.box(.04,.72,.04,dx+lx,0,dz+lz,'#202124','met');
 k.box(dw-.1,.12,.02,dx,.6,dz-dd2/2+.06,'#202124','met');
 // écran, clavier, lampe, livres, mug
 k.box(.04,.02,.18,dx-.05,.755,z0+.2,'#1a1a1a');k.box(.035,.26,.035,dx-.05,.76,z0+.16,'#1a1a1a','met');k.box(.62,.37,.03,dx-.05,.9,z0+.2,'#121316');
 k.box(.42,.018,.14,dx-.05,.755,z0+.5,'#2a2b2f');k.box(.07,.012,.1,dx+.27,.755,z0+.5,'#2a2b2f');
 k.cyl(.07,.08,.02,dx+.6,.765,z0+.2,'#1e1f22',16,'met');k.cyl(.01,.01,.4,dx+.6,.96,z0+.2,'#1e1f22',8,'met',0,.25);k.cyl(.035,.08,.12,dx+.52,1.14,z0+.22,'#1e1f22',16,'met',0,-.9);
 k.box(.2,.05,.27,dx-.6,.755,z0+.25,'#2f4a6b');k.box(.19,.04,.25,dx-.6,.805,z0+.25,'#c9b48f');k.cyl(.04,.035,.1,dx+.36,.805,z0+.45,'#efe7da');
 // chaise de bureau
 const cx=1.55,cz=z0+.95;for(let i=0;i<5;i++){const a=i/5*Math.PI*2;k.box(.04,.03,.3,cx+Math.sin(a)*.15,.05,cz+Math.cos(a)*.15,'#1e1f22',a,'met');k.sph(.025,cx+Math.sin(a)*.3,.03,cz+Math.cos(a)*.3,'#111')}
 k.cyl(.025,.025,.38,cx,.27,cz,'#2a2b2f',10,'met');k.box(.48,.08,.46,cx,.46,cz,'#26272b');k.box(.46,.55,.06,cx,.56,cz+.24,'#26272b');k.box(.4,.06,.05,cx,1.09,cz+.25,'#26272b');
 // plinthe
 k.box(ROOM.W,.08,.015,0,0,z0+.008,'#e8e2d8')}
function rmSideL(k){const {W}=ROOM,x0=W/2;// mur à gauche de la figurine (+x) : coin muscu
 // rack d'haltères
 const rz=-.6,rx=x0-.25;k.box(.04,.6,.04,rx-.12,0,rz-.65,'#1e1f22','met');k.box(.04,.6,.04,rx-.12,0,rz+.65,'#1e1f22','met');k.box(.04,.75,.04,rx+.12,0,rz-.65,'#1e1f22','met');k.box(.04,.75,.04,rx+.12,0,rz+.65,'#1e1f22','met');
 k.box(.06,.03,1.34,rx-.12,.58,rz,'#1e1f22','met');k.box(.06,.03,1.34,rx+.12,.73,rz,'#1e1f22','met');
 [[.58,-.12,.055],[.73,.12,.065]].forEach(([y,ox,r])=>{for(let i=0;i<3;i++){const z=rz-.45+i*.45,rr=r+i*.008;k.cyl(.014,.014,.16,rx+ox,y+.06,z,'#b8bcc2',10,'met',Math.PI/2);
  for(const s of [-1,1])k.cyl(rr,rr,.05,rx+ox,y+.06,z+s*.1,'#1b1c1f',6,'met',Math.PI/2)}});
 // disques empilés, kettlebell, tapis roulé
 for(let i=0;i<4;i++){const r=.22-i*.04;k.cyl(r,r,.04,x0-.35,.02+i*.042,.55,'#1b1c1f',24,'met')}k.cyl(.03,.03,.05,x0-.35,.19,.55,'#b8bcc2',10,'met');
 k.sph(.1,x0-.75,.1,.35,'#1b1c1f',1,.95,1,'met');k.tor(.06,.014,x0-.75,.24,.35,'#1b1c1f',0,.4);
 k.cyl(.07,.07,.62,x0-.2,1.0,.95,'#3d5a5a',16,'mat',0,0);
 // porte
 const dz=1.55;k.box(.04,2.05,.95,x0-.02,0,dz,'#d9d2c7');k.box(.05,2.12,.06,x0-.025,0,dz-.5,'#cfc7ba');k.box(.05,2.12,.06,x0-.025,0,dz+.5,'#cfc7ba');k.box(.05,.06,1.06,x0-.025,2.06,dz,'#cfc7ba');
 k.cyl(.012,.012,.12,x0-.07,1.0,dz-.36,'#b8bcc2',8,'met',0,0,0);k.box(.03,.02,.12,x0-.06,1.0,dz-.36,'#b8bcc2',0,'met');
 k.box(.015,.08,ROOM.D,x0-.008,0,0,'#e8e2d8')}
function rmSideR(k){const {W}=ROOM,x0=-W/2;// mur à droite de la figurine (−x) : fenêtre, sac de frappe, plante
 // sac de frappe suspendu
 const sx=x0+.75,sz=.9;k.cyl(.17,.17,1.0,sx,1.0,sz,'#2a1a18',20);k.cyl(.172,.172,.06,sx,1.47,sz,'#111',20);k.cyl(.172,.172,.05,sx,.53,sz,'#111',20);k.cyl(.12,.17,.06,sx,1.53,sz,'#111',20);
 for(let i=0;i<4;i++){const a=i/4*Math.PI*2+.4;k.cyl(.006,.006,.62,sx+Math.sin(a)*.06,1.86,sz+Math.cos(a)*.06,'#9aa0a6',4,'met',-Math.cos(a)*.17,Math.sin(a)*.17)}
 k.cyl(.008,.008,.55,sx,2.43,sz,'#9aa0a6',4,'met');k.box(.12,.03,.12,sx,2.67,sz,'#1e1f22',0,'met');
 // plante
 k.cyl(.17,.13,.36,x0+.35,.18,-1.75,'#d9d2c7',18);for(let i=0;i<9;i++){const a=i*2.4,h=.45+rmRnd()*.55,r=.08+rmRnd()*.12;k.sph(.09,x0+.35+Math.sin(a)*r,.36+h,-1.75+Math.cos(a)*r,i%2?'#3f6b3a':'#4f7d45',1,2.1,.45)}
 k.cyl(.012,.012,.6,x0+.35,.62,-1.75,'#4a3a22',6);
 // rebord de fenêtre + cadre
 const wz=-.45;k.box(.2,.04,1.5,x0+.1,.9,wz,'#efe9df');k.box(.06,1.3,.06,x0+.03,.92,wz-.73,'#efe9df');k.box(.06,1.3,.06,x0+.03,.92,wz+.73,'#efe9df');k.box(.06,.06,1.5,x0+.03,2.2,wz,'#efe9df');k.box(.05,1.28,.04,x0+.03,.92,wz,'#efe9df');k.box(.05,.04,1.46,x0+.03,1.56,wz,'#efe9df');
 // rideaux (plis)
 for(const s of [-1,1])for(let i=0;i<5;i++)k.cyl(.035,.04,2.15,x0+.12,1.08+.0,wz+s*(.82+i*.05),'#c8bda9',8);k.cyl(.012,.012,2.0,x0+.14,2.32,wz,'#2a2b2f',8,'met',Math.PI/2);
 k.box(.015,.08,ROOM.D,x0+.008,0,0,'#e8e2d8')}
function rmFront(k){const {D}=ROOM,z0=D/2;// mur derrière la caméra au départ : lit + table de nuit
 const bx=-.25,bz=z0-1.05;k.box(1.5,.28,2.0,bx,0,bz,'#5b4632');k.box(1.42,.2,1.92,bx,.28,bz,'#efebe4');k.box(1.48,.12,1.4,bx,.44,bz-.25,'#3b4a5c');k.box(1.5,.9,.06,bx,0,z0-.04,'#5b4632');
 for(const s of [-.36,.36])k.box(.55,.13,.32,bx+s,.48,z0-.3,'#f1ede6');
 k.box(.45,.5,.4,bx+1.05,0,z0-.25,'#6b4a30');k.cyl(.07,.1,.22,bx+1.05,.61,z0-.25,'#c9b48f');k.cyl(.13,.09,.16,bx+1.05,.8,z0-.25,'#efe7da');
 k.box(ROOM.W,.08,.015,0,0,z0-.008,'#e8e2d8')}

function roomBuild(sc,lvl){if(RM.g)return RM.g;const {W,D,H}=ROOM,big=!(IS_MOB||lvl>=2);const g=new THREE.Group();g.name='room';
 // coque (sol, murs, plafond) vue de l'intérieur
 const fl=rmTex(rmFloorTex(big?2048:1024)),wa=rmTex(rmWallTex('#e6e0d6',256)),wb=rmTex(rmWallTex('#b9b0a3',256)),ce=rmTex(rmWallTex('#f2efe9',128));
 const std=o=>new THREE.MeshStandardMaterial({roughness:.9,metalness:0,side:THREE.BackSide,envMapIntensity:.25,...o});
 const shell=new THREE.Mesh(new THREE.BoxGeometry(W,H,D),[std({map:wa}),std({map:wa}),std({map:ce,emissive:'#ece7df',emissiveIntensity:.55}),std({map:fl,roughness:.55,envMapIntensity:.45}),std({map:wa}),std({map:wb})]);shell.position.y=H/2;g.add(shell);
 // tapis
 const rug=new THREE.Mesh(new THREE.PlaneGeometry(2.1,1.5),new THREE.MeshStandardMaterial({map:rmTex(rmRugTex()),roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.y=.004;g.add(rug);
 // plafonnier
 const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.03,32),new THREE.MeshBasicMaterial({color:'#fffaf0'}));lamp.position.set(0,H-.016,.2);g.add(lamp);
 const matV=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0,envMapIntensity:.35}),metV=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.55,envMapIntensity:.8});
 // un groupe par mur, avec la normale intérieure du mur (pour le masquer quand la caméra passe derrière)
 const mk=(name,fn,p,n)=>{const k=rmKit();fn(k);const grp=new THREE.Group();grp.name=name;const a=rmMerge(k.parts.mat),b=rmMerge(k.parts.met);if(a)grp.add(new THREE.Mesh(a,matV));if(b)grp.add(new THREE.Mesh(b,metV));g.add(grp);RM.walls.push({grp,p:new THREE.Vector3(...p),n:new THREE.Vector3(...n)});return grp};
 const back=mk('back',rmBack,[0,0,-D/2],[0,0,1]);mk('left',rmSideL,[W/2,0,0],[-1,0,0]);const right=mk('right',rmSideR,[-W/2,0,0],[1,0,0]);mk('front',rmFront,[0,0,D/2],[0,0,-1]);
 // éléments texturés : affiche, écran, fenêtre
 const poster=new THREE.Mesh(new THREE.PlaneGeometry(.5,.7),new THREE.MeshStandardMaterial({map:rmTex(rmPosterTex()),roughness:.6}));poster.position.set(1.25,1.68,-D/2+.016);back.add(poster);
 const pf=new THREE.Mesh(new THREE.BoxGeometry(.54,.74,.02),new THREE.MeshStandardMaterial({color:'#1a1a1a',roughness:.5}));pf.position.set(1.25,1.68,-D/2+.004);back.add(pf);
 const scr=new THREE.Mesh(new THREE.PlaneGeometry(.58,.33),new THREE.MeshBasicMaterial({map:rmTex(rmScreenTex()),toneMapped:false}));scr.position.set(1.2,1.085,-D/2+.218);back.add(scr);RM.screen=scr;
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.03,10,8),new THREE.MeshBasicMaterial({color:'#fff1d0'}));bulb.position.set(1.8,1.1,-D/2+.24);back.add(bulb);RM.lamp=bulb;
 const win=new THREE.Mesh(new THREE.PlaneGeometry(1.42,1.25),new THREE.MeshBasicMaterial({toneMapped:false}));win.rotation.y=Math.PI/2;win.position.set(-W/2+.012,1.565,-.45);right.add(win);RM.win=win;
 RM.g=g;sc.add(g);roomSky(typeof skyNow==='function'?skyNow():'jour');return g}
function roomSky(p){if(!RM.win||RM.sky===p)return;RM.sky=p;if(RM.win.material.map)RM.win.material.map.dispose();RM.win.material.map=rmTex(rmSkyTex(p));RM.win.material.color.set(p==='nuit'?'#8090b0':'#ffffff');RM.win.material.needsUpdate=true;
 RM.lamp.material.color.set(p==='nuit'||p==='soir'?'#ffd58a':'#5a5650')}
/* masque les meubles du mur placé entre la caméra et la figurine */
function roomCull(cam){if(!RM.g)return;const v=new THREE.Vector3();for(const w of RM.walls)w.grp.visible=v.copy(cam.position).sub(w.p).dot(w.n)>0}
