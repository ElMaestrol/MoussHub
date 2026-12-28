/* ================= Développement perso : avatar réaliste ================= */
/* Modèle « MoussHub – figurine.glb » (corps MakeHuman, licence CC0) rangé dans le dossier Drive MoussHub,
   téléchargé une seule fois puis gardé dans le cache de l'appareil (IndexedDB).
   Animations calculées ici (squelette + expressions du visage), sans fichier d'animation. */
const AV_NAME='MoussHub – figurine.glb';
const D2R=Math.PI/180;
const AV_ZL=['','head','face','mouth','neck','traps','pecs','delt_a','delt_l','delt_p','biceps','triceps','forearm','fists','abs','obliques','lats','upback','lowback','glutes','quads','hams','adduct','calves','coeur'];
const AV={ready:false,loading:false,err:'',missing:false,root:null,body:null,short:null,eyes:null,R:null,lab:null,adj:null,canon:null,rep:{},tint:null,mat:null,
 act:null,stance:'repos',sw:{repos:1},lastInt:0,blinkAt:0,blinkT:0,look:0,lookX:0,headTaps:[],smile:.45,bubT:0,talkUntil:0,disco:0,greeted:false,breath:null};

/* ---------- squelette : rotations exprimées dans les axes du modèle au repos ---------- */
function avRig(root){const B={};root.traverse(o=>{if(o.isBone)B[o.name]=o});root.updateMatrixWorld(true);const R={},rq=root.getWorldQuaternion(new THREE.Quaternion()).invert();
 Object.entries(B).forEach(([n,b])=>{const w=new THREE.Quaternion();b.getWorldQuaternion(w);const rw=rq.clone().multiply(w);R[n]={b,l:b.quaternion.clone(),w:rw,wi:rw.clone().invert()}});return R}
/* ---------- cinématique inverse des bras (épaule → coude → poignet) ----------
   On place le poignet (cible) et on indique vers où pointe le coude ; les angles en découlent.
   Le plan de flexion du coude est celui du modèle au repos (pli du coude vers l'avant) : pas de bras « cassé ». */
function avIKPrep(R,root){Object.defineProperty(R,'__root',{value:root,writable:true,enumerable:false});Object.defineProperty(R,'__ik',{value:{},writable:true,enumerable:false});Object.defineProperty(R,'__fist',{value:{},writable:true,enumerable:false});
 avApply(R,{},null);root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),pos=n=>{const v=new THREE.Vector3();R[n].b.getWorldPosition(v);return v.applyMatrix4(inv)},dir=(a,b)=>pos(b).sub(pos(a)).normalize();
 ['l','r'].forEach(s=>{const S=pos('upperarm_'+s),E=pos('lowerarm_'+s),W=pos('hand_'+s),dU=E.clone().sub(S),dF=W.clone().sub(E),L1=dU.length(),L2=dF.length();dU.normalize();dF.normalize();
  const n=dU.clone().cross(dF).normalize();
  // repère de la main au repos : doigts (f), côté pouce (sd), paume (pn, vers l'extérieur de la paume)
  const f=dir('hand_'+s,'middle_01_'+s),sd=dir('pinky_01_'+s,'index_01_'+s);sd.addScaledVector(f,-sd.dot(f)).normalize();const pn=(s==='l'?f.clone().cross(sd):sd.clone().cross(f)).normalize();
  R.__ik[s]={L1,L2,dU,dF,n,B:avBasis(dU,n),BF:avBasis(dF,n),HB:avBasis(f,pn),hf:f,hn:pn};
  // poing serré : chaque phalange plie autour de son axe réel, le pouce se pose en travers des doigts
  const Fq=R.__fist[s]={},Q=new THREE.Quaternion(),loc=(r,q)=>r.wi.clone().multiply(q).multiply(r.w);
  FINGERS.forEach((fg,fi)=>{const A=[82+fi*3,80,28];[1,2,3].forEach(k=>{const r=R[`${fg}_0${k}_${s}`];if(!r)return;
    const d=k<3?dir(`${fg}_0${k}_${s}`,`${fg}_0${k+1}_${s}`):dir(`${fg}_02_${s}`,`${fg}_03_${s}`),ax=d.clone().cross(pn).normalize(),q=Q.clone().setFromAxisAngle(ax,A[k-1]*D2R);
    Fq[`${fg}_0${k}_${s}`]=loc(r,q)})});
  const want=[[.55,.62,-.12],[.15,.42,-.9],[-.2,.18,-.96]].map(([a,b,c])=>f.clone().multiplyScalar(a).addScaledVector(pn,b).addScaledVector(sd,c).normalize());
  let acc=new THREE.Quaternion();[1,2,3].forEach(k=>{const r=R[`thumb_0${k}_${s}`];if(!r)return;const d0=(k<3?dir(`thumb_0${k}_${s}`,`thumb_0${k+1}_${s}`):dir(`thumb_02_${s}`,`thumb_03_${s}`)).applyQuaternion(acc);
   const q=new THREE.Quaternion().setFromUnitVectors(d0,want[k-1]);Fq[`thumb_0${k}_${s}`]=loc(r,acc.clone().invert().multiply(q).multiply(acc));acc=q.clone().multiply(acc)})})}
const avBasis=(a,n)=>{const c=a.clone().cross(n);return new THREE.Matrix4().makeBasis(a,n,c)};
let avIKt=null;
/* spec : t poignet visé, p direction du coude, pr rotation de l'avant-bras (°), hf/hn direction des doigts / de la paume (axes du modèle), hw part de l'orientation imposée */
function avIK(R,s,spec,w){if(!R.__ik||w<=.001)return;const K=R.__ik[s],root=R.__root;if(!avIKt)avIKt={m:new THREE.Matrix4(),m2:new THREE.Matrix4(),q:new THREE.Quaternion(),qh:new THREE.Quaternion(),qa:new THREE.Quaternion(),rq:new THREE.Quaternion(),fk:[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()]};const T=avIKt;
 const RU=R['upperarm_'+s],RF=R['lowerarm_'+s],RH=R['hand_'+s],U=RU.b,F=RF.b,H=RH.b;
 root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert();root.getWorldQuaternion(T.rq).invert();
 const toLocal=(b,qm)=>{const qp=new THREE.Quaternion();b.parent.getWorldQuaternion(qp);qp.premultiply(T.rq).invert();b.quaternion.copy(qp.multiply(qm));b.updateMatrixWorld(true)};
 const S=new THREE.Vector3().setFromMatrixPosition(U.matrixWorld).applyMatrix4(inv);
 const d=new THREE.Vector3().fromArray(spec.t).sub(S),dist=Math.min(Math.max(d.length(),Math.abs(K.L1-K.L2)+.01),(K.L1+K.L2)*.995),dr=d.normalize();
 const ca=(K.L1*K.L1+dist*dist-K.L2*K.L2)/(2*K.L1*dist),sa=Math.sqrt(Math.max(0,1-ca*ca));
 const pl=new THREE.Vector3().fromArray(spec.p||[0,-1,0]);pl.addScaledVector(dr,-pl.dot(dr));if(pl.lengthSq()<1e-6)pl.set(0,-1,0).addScaledVector(dr,-dr.y);pl.normalize();
 const u=dr.clone().multiplyScalar(ca).addScaledVector(pl,sa),E=S.clone().addScaledVector(u,K.L1),f=S.clone().addScaledVector(dr,dist).sub(E).normalize(),n=pl.clone().cross(dr).normalize();
 const rot=(Bn,Br)=>new THREE.Quaternion().setFromRotationMatrix(T.m2.copy(Bn).multiply(T.m.copy(Br).transpose()));
 T.fk[0].copy(U.quaternion);T.fk[1].copy(F.quaternion);T.fk[2].copy(H.quaternion);
 const pr=(spec.pr||0)*D2R*(s==='l'?1:-1),qF=rot(avBasis(f,n),K.BF);
 toLocal(U,rot(avBasis(u,n),K.B).multiply(RU.w));
 // main qui suit l'avant-bras (+ rotation pr), puis orientation imposée éventuelle
 T.qa.setFromAxisAngle(f,pr).multiply(qF).multiply(RH.w);
 let tw=pr*.45;
 if(spec.hf&&(spec.hw??1)>0){const hf=new THREE.Vector3().fromArray(spec.hf).normalize(),hn=new THREE.Vector3().fromArray(spec.hn||[0,0,1]);hn.addScaledVector(hf,-hn.dot(hf)).normalize();
  T.qh.copy(rot(avBasis(hf,hn),K.HB)).multiply(RH.w);if((spec.hw??1)<1)T.qh.copy(T.qa.clone().slerp(T.qh,spec.hw));
  // la torsion autour de l'avant-bras est partagée avec l'avant-bras (pas de poignet « en papillote »)
  const dq=T.qh.clone().multiply(T.qa.clone().invert()),v=new THREE.Vector3(dq.x,dq.y,dq.z);tw=pr*.45+Math.atan2(v.dot(f),dq.w)*2*.5}
 else T.qh.copy(T.qa);
 toLocal(F,new THREE.Quaternion().setFromAxisAngle(f,tw).multiply(qF).multiply(RF.w));
 toLocal(H,T.qh.clone());
 if(spec.wf&&!spec.hf){const e=new THREE.Euler(spec.wf[0]*D2R,spec.wf[1]*D2R*(s==='l'?1:-1),spec.wf[2]*D2R*(s==='l'?1:-1),'XYZ');H.quaternion.multiply(new THREE.Quaternion().setFromEuler(e))}
 if(w<.999){U.quaternion.slerpQuaternions(T.fk[0],U.quaternion.clone(),w);F.quaternion.slerpQuaternions(T.fk[1],F.quaternion.clone(),w);H.quaternion.slerpQuaternions(T.fk[2],H.quaternion.clone(),w)}}
/* mélange de cibles pondérées : [[{l:{t,rel,p,pr,hf,hn},r:{…}},poids],…] ; rel = cible exprimée depuis la position d'un os (la tête) */
function avIKMix(R,list){const o={},inv=new THREE.Matrix4().copy(R.__root.matrixWorld).invert(),bp={},v=new THREE.Vector3();
 for(const [ik,w] of list){if(!ik||w<=0)continue;for(const s in ik){const a=ik[s],m=o[s]||(o[s]={t:[0,0,0],p:[0,0,0],pr:0,wf:[0,0,0],hf:[0,0,0],hn:[0,0,0],w:0,hw:0});
  let base=[0,0,0];if(a.rel){base=bp[a.rel]||(bp[a.rel]=v.setFromMatrixPosition(R[a.rel].b.matrixWorld).applyMatrix4(inv).toArray())}
  for(let i=0;i<3;i++){m.t[i]+=(a.t[i]+base[i])*w;m.p[i]+=(a.p||[0,-1,0])[i]*w;m.wf[i]+=(a.wf||[0,0,0])[i]*w;if(a.hf){m.hf[i]+=a.hf[i]*w;m.hn[i]+=(a.hn||[0,0,1])[i]*w}}m.pr+=(a.pr||0)*w;m.w+=w;if(a.hf)m.hw+=w}}
 for(const s in o){const m=o[s];for(let i=0;i<3;i++){m.t[i]/=m.w;m.p[i]/=m.w;m.wf[i]/=m.w}m.pr/=m.w;if(m.hw>0){m.hw/=m.w}else{delete m.hf;delete m.hn}}return o}
let avTmp=null;
function avT(){if(!avTmp)avTmp={e:new THREE.Euler(),q:new THREE.Quaternion(),q2:new THREE.Quaternion(),x:new THREE.Vector3(1,0,0)};return avTmp}
const FINGERS=['index','middle','ring','pinky'];
/* P : {os:[x,y,z]} en degrés (axes du modèle), {'L:os':[x,y,z]} rotation locale ; C : poings {l,r} de 0 à 1 */
function avApply(R,P,C){const T=avT();for(const n in R){const r=R[n],a=P[n],lo=P['L:'+n];r.b.quaternion.copy(r.l);
  if(a){T.e.set(a[0]*D2R,a[1]*D2R,a[2]*D2R,'YXZ');T.q.setFromEuler(T.e);T.q2.copy(r.wi).multiply(T.q).multiply(r.w);r.b.quaternion.multiply(T.q2)}
  if(lo){T.e.set(lo[0]*D2R,lo[1]*D2R,lo[2]*D2R,'XYZ');r.b.quaternion.multiply(T.q.setFromEuler(T.e))}}
 if(C)['l','r'].forEach(s=>{const c=Math.max(0,Math.min(1,C[s]||0));if(!c)return;const F=R.__fist&&R.__fist[s];
  if(F){for(const n in F){const r=R[n];if(r)r.b.quaternion.multiply(T.q.identity().slerp(F[n],c))}return}
  FINGERS.forEach(f=>[1,2,3].forEach(k=>{const r=R[`${f}_0${k}_${s}`];if(r)r.b.quaternion.multiply(T.q.setFromAxisAngle(T.x,(k===1?75:k===2?95:60)*c*D2R))}));
  [2,3].forEach(k=>{const r=R[`thumb_0${k}_${s}`];if(r)r.b.quaternion.multiply(T.q.setFromAxisAngle(T.x,35*c*D2R))})})}
const pAdd=(o,b,k)=>{if(!b||!k)return o;for(const n in b){const x=o[n]||(o[n]=[0,0,0]),y=b[n];x[0]+=y[0]*k;x[1]+=y[1]*k;x[2]+=y[2]*k}return o};
const pMirror=p=>{const o={};for(const n in p){const a=p[n];o[n.replace(/_l$/,'_X').replace(/_r$/,'_l').replace(/_X$/,'_r')]=[a[0],-a[1],-a[2]]}return o};
const pSym=p=>({...p,...pMirror(p)});
const pArm=(ax,az,ty,ez)=>({upperarm_l:[ax,0,az],'L:upperarm_l':[0,ty,0],'L:lowerarm_l':[0,0,ez]});
/* bras complet : clavicule (épaule), bras, rotation, coude, poignet — angles trouvés par un petit solveur (cibles coude / poignet / poing) */
const pArm2=(c,x)=>({clavicle_l:c,upperarm_l:[x[0],0,x[1]],'L:upperarm_l':[0,x[2],0],'L:lowerarm_l':[0,0,x[3]],hand_l:[x[4],x[5],x[6]]});
const ARM={repos:[[0,0,-12],[16,-43,-30,10,20,-4,5]],flex:[[0,0,20],[22,27,4,105,-31,-5,14]],garde:[[0,-10,2],[-25,-48,-121,-153,-16,-1,0]],jab:[[0,-14,2],[-75,-59,7,38,18,13,-2]],
 salut:[[0,0,8],[0,77,-114,-30,0,0,0]],victoire:[[0,0,15],[-27,90,-3,0,14,20,6]],mains:[[0,0,-4],[17,-29,120,85,-12,-29,-14]],rire:[[0,0,-2],[-10,-36,1,-70,0,0,0]]};
const A2=k=>pArm2(...ARM[k]);
// repos : poids du corps sur la jambe gauche, bassin légèrement incliné, épaules relâchées
const REPOS_BODY={pelvis:[0,0,3],spine_01:[0,0,-2],spine_03:[0,0,-1.5],thigh_l:[2,0,-3],thigh_r:[-4,0,-1],calf_r:[9,0,0],foot_r:[-5,0,0],head:[0,0,1]};
// garde (orthodoxe) : profil de trois quarts, genoux fléchis, menton rentré, épaules un peu montées
const GARDE_BODY={pelvis:[0,-34,0],spine_01:[3,4,0],spine_02:[7,6,0],spine_03:[3,3,0],neck_01:[2,8,0],head:[9,12,0],clavicle_l:[0,-4,4],clavicle_r:[0,4,-4],
 thigh_l:[-20,10,9],calf_l:[22,0,0],foot_l:[-4,-6,-3],thigh_r:[16,-14,-9],calf_r:[20,0,0],foot_r:[-8,-20,4]};
const POSES={
 repos:pAdd(pSym(A2('repos')),REPOS_BODY,1),
 flex:pAdd(pSym(A2('flex')),{spine_03:[-6,0,0],head:[-3,0,0]},1),
 garde:pAdd(pSym(A2('garde')),GARDE_BODY,1),
 mains:pAdd(pSym(A2('mains')),{thigh_l:[0,0,-2]},1),
 rire:pAdd(pSym(A2('rire')),{spine_02:[12,0,0],head:[8,0,0]},1),
 victoire:pAdd(pSym(A2('victoire')),{spine_03:[-6,0,0],head:[-10,0,0]},1)
};
POSES.salut={...POSES.repos,...pMirror(A2('salut')),head:[0,0,-4]};
POSES.jab={...POSES.garde,...A2('jab'),spine_02:[6,-6,0],head:[10,22,0],clavicle_l:[0,-10,10]};
POSES.cross={...POSES.garde,...pMirror(A2('jab')),pelvis:[0,-8,0],spine_02:[6,14,0],head:[9,-14,0],clavicle_r:[0,10,-10],foot_r:[-4,0,8]};
/* bras en cinématique inverse : poignet visé (m, axes du modèle : x gauche, y haut, z avant), coude (p), rotation de l'avant-bras (pr, °) */
// garde haute : poings aux pommettes, paumes vers le visage, coudes serrés contre les côtes (main avant un peu plus loin)
const IK_GL={t:[0.10,-0.16,0.25],rel:'head',p:[0.15,-1,0.05],hf:[-0.2,0.88,0.42],hn:[-0.6,0.1,-0.8]},IK_GR={t:[-0.12,-0.17,0.11],rel:'head',p:[-0.05,-1,0.1],hf:[0.22,0.9,0.35],hn:[0.65,0.1,-0.75]};
const IKP={garde:{l:IK_GL,r:IK_GR},
 // jab : bras presque tendu (coude jamais verrouillé), poing paume vers le sol, l'épaule monte protéger le menton
 jab:{l:{t:[0.035,-0.075,0.50],rel:'head',p:[0.6,-1,0],hf:[-0.05,0.05,1],hn:[-0.15,-1,0]},r:IK_GR},
 cross:{l:{t:[0.13,-0.17,0.17],rel:'head',p:[0.1,-1,0.05],hf:[-0.2,0.88,0.42],hn:[-0.6,0.1,-0.8]},r:{t:[-0.01,-0.075,0.50],rel:'head',p:[-0.6,-1,0],hf:[0.05,0.05,1],hn:[0.15,-1,0]}}};
const STANCES={repos:{c:.3,m:{}},flex:{c:1,m:{sourire:.75,sourcils:.25}},garde:{c:1,m:{sourire:.08,moue:.35}}};

/* ---------- actions ---------- */
const sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const pulse=(t,a,b)=>sm((t-a)/.12)*(1-sm((t-b)/.14));
const ACTS={
 salut:{dur:2.8,f:t=>(AV.salV||SALUTS[0]).f(t)},
 victoire:{dur:2.8,say:()=>pick(['Victoire !','Bien joué.','Yes !']),fx:1,f:t=>({w:{victoire:1},c:{l:.6,r:.6},m:{sourire:1,bouche:.55,sourcils:.6},y:t<1.8?Math.max(0,Math.sin(t*Math.PI*2.2))*.09:0})},
 danse:{dur:7,say:()=>'🕺 Tu m\'as trouvé !',fx:1,f:t=>{const s=Math.sin(t*6.3),c2=Math.cos(t*6.3);return{w:{victoire:.5+.5*s,salut:.25-.25*s,repos:.25-.25*s},c:{l:.5,r:.5},m:{sourire:1,bouche:.3+.3*Math.abs(s)},y:Math.abs(Math.sin(t*6.3))*.05,yaw:Math.sin(t*1.6)*35,x:{pelvis:[0,0,8*s],spine_02:[0,0,-6*s],head:[0,0,6*c2]}}}},
 rire:{dur:2.6,say:()=>pick(['Hé, ça chatouille !','Arrête, je suis chatouilleux !']),f:t=>({w:{rire:1},c:{l:.3,r:.3},m:{sourire:1,bouche:.4+.4*Math.abs(Math.sin(t*18)),cligne:.6},x:{spine_02:[4*Math.sin(t*20),0,0]}})},
 baille:{dur:3.2,say:()=>'Il est tard… au lit ?',f:t=>({w:{victoire:.75*pulse(t,.3,2.3)},c:{l:.2,r:.2},m:{bouche:pulse(t,.3,2.2),cligne:.8*pulse(t,.4,2.2),sourire:0}})},
 hoche:{dur:1,f:t=>({w:{},m:{sourire:.8},x:{head:[10*Math.sin(t*Math.PI*2)*(1-t),0,0]}})},
 respire:{dur:66,f:t=>{const ph=(t%10)/10,b=ph<.5?sm(ph*2):1-sm((ph-.5)*2);return{w:{mains:1},c:{l:.2,r:.2},m:{sourire:.3,cligne:.55},x:{spine_03:[-5*b,0,0],clavicle_l:[0,0,4*b],clavicle_r:[0,0,-4*b],head:[-4*b,0,0]},breath:b}}}
};
const pick=a=>a[Math.floor(Math.random()*a.length)];
/* un salut différent à chaque appui : coucou, salut martial (on s'incline), poing dans la paume, check des gants */
const SALUTS=[
 // coucou : main ouverte, paume vers l'avant, qui pivote de gauche à droite depuis le poignet
 {say:['Salut !','Coucou !','Content de te voir.'],f:t=>{const s=Math.sin(t*9)*sm((t-.3)/.3),a=(12+22*s)*D2R;return{w:{repos:1},c:{l:.25,r:.05},m:{sourire:1,sourcils:.5*pulse(t,.2,1)},
  ik:{r:{t:[-0.31-0.02*s,1.62,0.11],p:[-1,-0.7,-0.1],hf:[-Math.sin(a),Math.cos(a),0.05],hn:[-0.1,0,1]}},x:{head:[0,0,-4],spine_03:[0,0,2*s]}}}},
 // salut martial (rei) : buste penché depuis les hanches, mains qui glissent le long des cuisses, regard vers le bas
 {say:['Oss !','Respect.','Salut, champion.'],f:t=>{const b=pulse(t,.35,1.9);return{w:{repos:1},c:{l:.12,r:.12},m:{sourire:.25+.5*(1-b),moue:.2*b,cligne:.3*b},
  ik:{l:{t:[0.03,-0.14-0.26*b,0.17+0.05*b],rel:'thigh_l',p:[0.4,0.3,-1],hf:[-0.05,-1,0.25],hn:[0,0.1,-1]},r:{t:[-0.03,-0.14-0.26*b,0.17+0.05*b],rel:'thigh_r',p:[-0.4,0.3,-1],hf:[0.05,-1,0.25],hn:[0,0.1,-1]}},
  y:-.035*b,x:{pelvis:[38*b,0,0],thigh_l:[-47*b,0,0],thigh_r:[-47*b,0,0],calf_l:[16*b,0,0],calf_r:[16*b,0,0],foot_l:[-7*b,0,0],foot_r:[-7*b,0,0],spine_01:[8*b,0,0],spine_02:[5*b,0,0],neck_01:[2*b,0,0],head:[6*b,0,0]}}}},
 // wai (salut du Muay Thaï) : paumes jointes devant le visage, tête inclinée
 {say:['Sawasdee !','Respect.','Que le meilleur gagne.'],f:t=>{const b=pulse(t,.55,2);return{w:{repos:1},c:{l:.08,r:.08},m:{sourire:.45,cligne:.25*b},
  ik:{r:{t:[-0.04,1.33,0.22],p:[-0.7,-1,-0.1],hf:[-0.1,0.96,0.25],hn:[1,0,-0.05]},l:{t:[0.04,1.33,0.22],p:[0.7,-1,-0.1],hf:[0.1,0.96,0.25],hn:[-1,0,-0.05]}},
  x:{spine_02:[5*b,0,0],neck_01:[6*b,0,0],head:[14*b,0,0]}}}},
 // check des gants : on passe en garde puis les deux poings avancent, phalanges en avant
 {say:['On touche les gants ?','Check !','Allez, au boulot.'],f:t=>{const g=pulse(t,.55,1.55),q=sm((t-.15)/.3)*(1-sm((t-2)/.3));return{w:{garde:q,repos:1-q},c:{l:1,r:1},m:{sourire:.8},
  ik:{l:{t:[0.065,1.38,0.36+0.14*g],p:[0.6,-1,0],hf:[-0.15,0.25,1],hn:[-0.5,-0.85,0]},r:{t:[-0.065,1.38,0.36+0.14*g],p:[-0.6,-1,0],hf:[0.15,0.25,1],hn:[0.5,-0.85,0]}},x:{spine_02:[8*g,0,0]}}}}];

/* ---------- chargement ---------- */
async function avFetch(id,meta,label){const key='av:'+id;let buf=null;const c=await idbGet('glb',key);if(c&&c.modified===meta.modified&&c.buf)buf=c.buf;
 if(!buf){// morceaux de 384 Ko téléchargés 4 par 4 : plus rapide, et la progression avance vraiment
  const CH=384*1024,u=new Uint8Array(meta.size),parts=[];for(let o=0;o<meta.size;o+=CH)parts.push(o);let done=0,next=0;
  figMsg(`${label} 0 %`,0);
  const one=async off=>{let tries=0;for(;;){try{const r=(await mcp.callTool('MoussHub','glb_chunk',{id,start:off,len:Math.min(CH,meta.size-off)})).payload;const part=b64u8(r.b64);if(!part.length)throw new Error('morceau vide');u.set(part,off);return part.length}catch(e){if(++tries>=4)throw new Error('téléchargement interrompu');await new Promise(r=>setTimeout(r,600*tries))}}};
  const worker=async()=>{while(next<parts.length){const off=parts[next++];done+=await one(off);figMsg(`${label} ${Math.round(done/meta.size*100)} %`,done/meta.size*100)}};
  await Promise.all([0,1,2,3].map(worker));
  buf=u.buffer;idbPut('glb',key,{modified:meta.modified,buf,name:meta.name});(await idbKeys('glb')).filter(k=>String(k).startsWith('av:')&&k!==key).forEach(k=>idbDel('glb',k))}
 return buf}
async function avLoad(){if(AV.ready||AV.loading||AV.missing)return;AV.loading=true;AV.err='';
 try{if(!mcp)throw new Error('connexion Google indisponible');
  const meta=(await mcp.callTool('MoussHub','avatar_meta',{})).payload||{};
  if(!meta.id){AV.missing=true;throw new Error('missing')}
  const buf=await avFetch(meta.id,meta,'Arrivée de ta figurine…');
  figMsg('Préparation…',100);await new Promise(r=>setTimeout(r,20));
  const L=new THREE.GLTFLoader();if(window.MeshoptDecoder){await MeshoptDecoder.ready;L.setMeshoptDecoder(MeshoptDecoder)}const g=await new Promise((ok,ko)=>L.parse(buf,'',ok,ko));
  avPrep(g.scene);AV.ready=true;figMsg('');figShowScan();avStyle();figPaint();AV.lastInt=performance.now();avLoop();
  setTimeout(avGreet,500)}
 catch(e){if(!AV.missing)AV.err='Figurine non chargée : '+(e&&e.message||e);figMsg('');if(!FG.sil)figBuildSil();figShowScan()}
 finally{AV.loading=false;if(typeof render==='function')render()}}
function avPrep(model){const root=new THREE.Group();root.add(model);const ms=[];
 model.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const m=o.material;m.vertexColors=false;
  ms.push(o)});
 // le corps porte les zones (couleur de sommet) ; ensuite le short, puis les yeux (le plus petit)
 AV.body=ms.find(o=>/corps/.test(o.name))||ms.find(o=>o.geometry.attributes.color)||ms[0];
 const rest=ms.filter(o=>o!==AV.body).sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count);
 AV.short=ms.find(o=>/short/.test(o.name))||rest[0]||null;AV.eyes=rest.find(o=>o!==AV.short)||null;
 const b=AV.body,g=b.geometry,ca=g.attributes.color,n=g.attributes.position.count;
 // zones : index rangé dans la couleur de sommet (R × 8)
 AV.lab=new Uint8Array(n);const hm=new Float32Array(n);for(let i=0;i<n;i++){AV.lab[i]=ca?Math.round(ca.getX(i)*255/8):0;hm[i]=ca?Math.min(1,Math.max(0,(ca.getY(i)-.15)/.7)):0}if(ca)g.deleteAttribute('color');g.setAttribute('hairm',new THREE.BufferAttribute(hm,1));
 // voisinage (sommets fusionnés aux coutures) pour adoucir les surlignages
 const P=g.attributes.position,map=new Map(),canon=new Int32Array(n);let nc=0;
 for(let i=0;i<n;i++){const k=Math.round(P.getX(i)*2e3)+','+Math.round(P.getY(i)*2e3)+','+Math.round(P.getZ(i)*2e3);let c=map.get(k);if(c===undefined){c=nc++;map.set(k,c)}canon[i]=c}
 const nb=Array.from({length:nc},()=>new Set()),ix=g.index.array;for(let t=0;t<ix.length;t+=3){const a=canon[ix[t]],b2=canon[ix[t+1]],c=canon[ix[t+2]];nb[a].add(b2).add(c);nb[b2].add(a).add(c);nb[c].add(a).add(b2)}
 AV.canon=canon;AV.nc=nc;AV.adj=nb.map(s=>Int32Array.from(s));
 // sommet représentatif de chaque zone (le plus proche du centre)
 const sum={};for(let i=0;i<n;i++){const z=AV.lab[i];if(!z)continue;const s=sum[z]||(sum[z]=[0,0,0,0]);s[0]+=P.getX(i);s[1]+=P.getY(i);s[2]+=P.getZ(i);s[3]++}
 for(const z in sum){const s=sum[z],c=[s[0]/s[3],s[1]/s[3],s[2]/s[3]];let best=-1,bd=1e9;for(let i=0;i<n;i++)if(AV.lab[i]==z){const d=(P.getX(i)-c[0])**2+(P.getY(i)-c[1])**2+(P.getZ(i)-c[2])**2+(P.getZ(i)<0?.002:0);if(d<bd){bd=d;best=i}}AV.rep[AV_ZL[z]]=best}
 AV.tint=new THREE.BufferAttribute(new Float32Array(n*4),4);g.setAttribute('tint',AV.tint);
 const m=b.material;m.metalness=0;m.envMapIntensity=.32;AV.mat=m;
 m.userData.u={uSkin:{value:new THREE.Vector3(1,1,1)},uHair:{value:new THREE.Vector3(1,1,1)},uShave:{value:0}};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,m.userData.u);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 tint;\nattribute float hairm;\nvarying vec4 vTint;\nvarying float vHair;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTint=tint;vHair=hairm;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vTint;\nvarying float vHair;\nuniform vec3 uSkin;\nuniform vec3 uHair;\nuniform float uShave;')
   .replace('#include <map_fragment>',`#include <map_fragment>
 float hm=smoothstep(.2,.8,vHair);
 diffuseColor.rgb*=mix(uSkin,mix(uHair,uSkin*3.2,uShave),hm);
 diffuseColor.rgb=mix(diffuseColor.rgb,vTint.rgb*.9,vTint.a*.55);`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vTint.rgb*vTint.a*.1;')};
 m.customProgramCacheKey=()=>'mh-avatar';m.needsUpdate=true;
 if(AV.eyes){AV.eyes.material.roughness=.12;AV.eyes.material.envMapIntensity=1}
 if(AV.short)avShortMat(AV.short);
 AV.R=avRig(model);avIKPrep(AV.R,model);AV.morph=b.morphTargetDictionary||{};AV.root=root;AV.model=model;
 FG.scene.add(root);avPose(0)}
/* teint, cheveux, short, silhouette (taille, poids, muscles) */
const lin=h=>{const c=new THREE.Color(h);return new THREE.Vector3(c.r,c.g,c.b)};
/* short de boxe thaï : satin, ceinture noire haute à liseré doré, ourlet doré (bandes calculées au pixel, en pose de repos) */
function avShortMat(o){const m=o.material,P=o.geometry.attributes.position;let y0=1e9,y1=-1e9,w1=-1e9;for(let i=0;i<P.count;i++){const y=P.getY(i),w=y+.35*P.getZ(i);if(y<y0)y0=y;if(y>y1)y1=y;if(w>w1)w1=w}const bb={min:{y:y0},max:{y:w1}},h=w1-y0;
 m.roughness=.48;m.metalness=0;m.envMapIntensity=.5;m.sheen=0;
 // hauteur réelle du short ≈ 0,36 m : ceinture 7 cm, liseré 1 cm, ourlet 1,3 cm
 const u={uTop:{value:bb.max.y},uBot:{value:bb.min.y},uH:{value:h},uT:{value:0},uMv:{value:0}};m.userData.su=u;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vRy,vRw,vF;varying vec3 vP;uniform float uTop,uH,uT,uMv;').replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
 {float tt=clamp((uTop-position.y-.35*position.z)/uH,0.,1.),lg=sign(position.x+1e-4),an=atan(position.z,position.x-lg*.1),lo=smoothstep(.2,1.,tt)*smoothstep(.0,.035,abs(position.x));
  float df=cos(an*6.+lg*1.7+.6*sin(uT*1.1+lg*2.))*3.3+cos(an*11.-1.3)*2.75;
  vec3 ta=normalize(vec3(-position.z,0.,position.x-lg*.1)+1e-5);objectNormal=normalize(objectNormal-ta*df*lo*.2);}`).replace('#include <begin_vertex>',`#include <begin_vertex>
 vRy=position.y;vRw=position.y+.35*position.z;vP=position;
 float tt=clamp((uTop-vRw)/uH,0.,1.),lg=sign(position.x+1e-4),an=atan(position.z,position.x-lg*.1);
 float lo=smoothstep(.2,1.,tt)*smoothstep(.0,.035,abs(position.x)),fo=sin(an*6.+lg*1.7+.6*sin(uT*1.1+lg*2.))*.55+sin(an*11.-1.3)*.25;
 vF=fo*lo;
 vec3 rd=normalize(vec3(position.x-lg*.1,0.,position.z)+1e-5);transformed+=rd*(.016*fo*lo+.005*lo);
 transformed.z+=lo*lo*(.006*sin(uT*1.9+position.x*9.)+.012*uMv*sin(uT*7.+position.x*6.));
 transformed.x+=lo*lo*.004*sin(uT*1.4+position.z*12.);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vRy,vRw,vF;varying vec3 vP;\nuniform float uTop,uBot,uH;')
   .replace('#include <color_fragment>',`#include <color_fragment>
 float t=(uTop-vRw)/uH,b=(vRy-uBot)/uH,aa=fwidth(t)*1.2;
 vec3 gold=vec3(.66,.42,.06),blk=vec3(.035,.033,.035);
 float wb=1.-smoothstep(.19-aa,.19+aa,t);
 float gl=smoothstep(.20-aa,.20+aa,t)*(1.-smoothstep(.228-aa,.228+aa,t));
 float gs=smoothstep(.035-aa,.035+aa,t)*(1.-smoothstep(.05-aa,.05+aa,t))+smoothstep(.145-aa,.145+aa,t)*(1.-smoothstep(.16-aa,.16+aa,t));
 float hm=1.-smoothstep(.035-aa,.035+aa,b);
 diffuseColor.rgb=mix(diffuseColor.rgb,blk,wb);diffuseColor.rgb=mix(diffuseColor.rgb,gold,clamp(gl+gs*wb+hm,0.,1.));
 // fente latérale (côté extérieur de la jambe, en bas) bordée d'or
 float sd=abs(atan(vP.z,abs(vP.x)-.1));
 float sh=.075*(1.-b/.2),slit=(1.-smoothstep(sh-.01,sh+.01,sd))*step(b,.2);
 float sp=(1.-smoothstep(sh+.03,sh+.05,sd))*(1.-slit)*step(b,.21);
 diffuseColor.rgb=mix(diffuseColor.rgb,blk*1.6,slit);diffuseColor.rgb=mix(diffuseColor.rgb,gold,sp*.9);
 // écusson rond doré sur le devant de la jambe gauche
 vec2 em=vec2(vP.x-.105,vRy-(uBot+uH*.42));float er=length(em),ef=step(.0,vP.z);
 float ring=(1.-smoothstep(.027,.030,er))*smoothstep(.021,.024,er)*ef,dot2=(1.-smoothstep(.012,.015,er))*ef;
 diffuseColor.rgb=mix(diffuseColor.rgb,gold,clamp(ring+dot2,0.,1.)*(1.-wb));
 // plis : creux plus sombres, crêtes plus claires
 diffuseColor.rgb*=(1.-wb)*(.86+.2*vF)+wb;`)};
 m.customProgramCacheKey=()=>'mtshort';m.needsUpdate=true}
function avStyle(){if(!AV.ready)return;const cfg=figCfg(),u=AV.mat.userData.u,base=lin('#96593b'),hb=lin('#16110f');
 if(cfg.skinAv){const t=lin(cfg.skinAv);u.uSkin.value.set(t.x/base.x,t.y/base.y,t.z/base.z)}else u.uSkin.value.set(1,1,1);
 const hc=lin(cfg.hc||'#1d1612'),cl=v=>Math.min(14,v);u.uHair.value.set(cl(hc.x/hb.x),cl(hc.y/hb.y),cl(hc.z/hb.z));u.uShave.value=cfg.hair==='crane'?1:cfg.hair==='rase'?.55:0;
 if(AV.short)AV.short.material.color.set(cfg.short||'#b3202b');
 const bmi=cfg.w/((cfg.h/100)**2),b=+cfg.b||3,set=(k,v)=>{const i=AV.morph[k];if(i==null)return;[AV.body,AV.short].forEach(o=>{if(o&&o.morphTargetInfluences&&o.morphTargetDictionary&&o.morphTargetDictionary[k]!=null)o.morphTargetInfluences[o.morphTargetDictionary[k]]=v})};
 set('lourd',Math.max(0,Math.min(1,(bmi-24.5)/7)));set('fin',Math.max(0,Math.min(1,(22.5-bmi)/4.5)));set('muscle',Math.max(0,Math.min(1,(b-3)/2)));set('sec',Math.max(0,Math.min(1,(3-b)/2)));
 const s=(+cfg.h||178)/181;AV.model.scale.setScalar(s);figReq()}
function avMorph(k,v){const set=o=>{if(o&&o.morphTargetDictionary&&o.morphTargetDictionary[k]!=null)o.morphTargetInfluences[o.morphTargetDictionary[k]]=v};set(AV.body);set(AV.short)}

/* ---------- animation ---------- */
function avPose(now){const R=AV.R;if(!R)return;const t=now/1000,dt=Math.min(.1,(now-(AV.lastPose||now))/1000);AV.lastPose=now;{const su=AV.short&&AV.short.material.userData.su;if(su){su.uT.value=t;const g=AV.sw.garde||0;su.uMv.value+=((g>.3||AV.act?1:0)-su.uMv.value)*Math.min(1,dt*3)}}
 // transition douce vers la posture choisie (repos, flex, garde)
 const sw=AV.sw,tg=AV.stance,rate=1-Math.exp(-dt*5);for(const k in STANCES){const v=(sw[k]||0)+((k===tg?1:0)-(sw[k]||0))*rate;if(v<.001&&k!==tg)delete sw[k];else sw[k]=v}
 const W={...sw};let cs=0;for(const k in sw)cs+=STANCES[k].c*sw[k];let C={l:cs,r:cs},M={sourire:AV.smile,bouche:0,cligne:0,sourcils:0,moue:0},X={},y=0,yaw=0;
 for(const k in sw)for(const mk in STANCES[k].m)M[mk]=M[mk]*(1-sw[k])+STANCES[k].m[mk]*sw[k];
 // garde vivante : petit rebond, jab puis cross de temps en temps
 const gw=sw.garde||0;if(gw>.01&&!AV.act){const ph=t%4.6,j=Math.max(pulse(ph,.9,1.12),pulse(ph,2.3,2.52)),c2=pulse(ph,2.72,3.02),st=Math.max(j,c2);W.garde=gw*(1-j-c2);W.jab=gw*j;W.cross=gw*c2;y-=.018*gw;y+=.008*gw*Math.abs(Math.sin(t*4.6))*(1-st)}
 const fw=sw.flex||0;if(fw>.01)pAdd(X,{spine_03:[-1.5*Math.sin(t*1.7),0,0]},fw);
 // respiration et petits mouvements naturels
 const br=Math.sin(t*2*Math.PI/4.4);pAdd(X,{spine_03:[-1.4*br,0,0],clavicle_l:[0,0,.8*br],clavicle_r:[0,0,-.8*br],pelvis:[0,0,1.1*Math.sin(t*.45)],spine_01:[0,0,-.9*Math.sin(t*.45)],head:[1.2*Math.sin(t*.7),0,.8*Math.sin(t*.33)]},1);
 // la tête suit l'appareil photo (donc toi)
 const cp=FG.cam.position,az=Math.atan2(cp.x,cp.z)/D2R,el=Math.atan2(cp.y-1.55,Math.hypot(cp.x,cp.z))/D2R,tgt=Math.abs(az)<110?Math.max(-38,Math.min(38,az*.55)):0;
 AV.look+=(tgt-AV.look)*.08;AV.lookX+=(Math.max(-15,Math.min(15,-el*.5))-AV.lookX)*.08;pAdd(X,{head:[AV.lookX*.6,AV.look*.6,0],neck_01:[AV.lookX*.4,AV.look*.4,0]},1);
 // clignement
 if(now>AV.blinkAt){AV.blinkT=now;AV.blinkAt=now+2200+Math.random()*3800}const bt=(now-AV.blinkT)/1000;M.cligne=bt<.16?Math.sin(bt/.16*Math.PI):0;
 // parole (bulle)
 if(now<AV.talkUntil)M.bouche=.25+.25*Math.sin(t*22)*Math.sin(t*7.3);
 let br2=null,actIK=null,Wik=null;
 if(AV.act){const a=AV.act,lt=(now-a.t0)/1000;if(lt>=a.dur){AV.act=null;if(a.done)a.done()}else{const k=Math.min(sm(lt/.35),sm((a.dur-lt)/.4)),r=a.f(lt);
   for(const p in W)W[p]*=1-k;Wik={...W};for(const p in r.w){W[p]=(W[p]||0)+r.w[p]*k}C={l:C.l+((r.c||{}).l??C.l)*k-C.l*k,r:C.r+((r.c||{}).r??C.r)*k-C.r*k};
   for(const mk in r.m||{})M[mk]=M[mk]*(1-k)+r.m[mk]*k;pAdd(X,r.x,k);y=(r.y||0)*k;yaw=(r.yaw||0)*k;if(r.breath!=null)br2=r.breath;if(r.ik)actIK=[r.ik,k]}}
 const P={};for(const p in W)pAdd(P,POSES[p],W[p]);pAdd(P,X,1);avApply(R,P,C);
 // bras en cinématique inverse (garde, coups, saluts) : mélangés par cibles, donc trajectoires droites
 if(R.__ik){let tw=0;const L=[];for(const p in W)tw+=W[p];const WI=Wik||W;for(const p in WI)if(IKP[p])L.push([IKP[p],WI[p]]);if(actIK)L.push(actIK);
  if(L.length){R.__root.updateMatrixWorld(true);const mx=avIKMix(R,L);for(const s in mx)avIK(R,s,mx[s],Math.min(1,mx[s].w/Math.max(tw,1e-3)))}}
 for(const mk in M)avMorph(mk,Math.max(0,Math.min(1,M[mk]||0)));
 AV.model.position.y=y;AV.root.position.y=0;AV.model.rotation.y=yaw*D2R;AV.breath=br2}
function avLoop(){if(AV.raf)return;let last=0;const step=now=>{AV.raf=0;if(!AV.ready)return;
  const L=FG_LV[FG.lvl||0],menu=document.getElementById('app')?.classList.contains('open');
  const idle=!AV.act&&now-AV.lastInt>L.idle&&now-(AV.stanceT||0)>(AV.stance==='garde'?40000:1500),vis=FG.vis&&FG.canvas&&FG.canvas.isConnected&&!document.hidden&&FG.mode!=='scan'&&!menu;
  FG.animating=vis&&!idle;
  if(FG.animating){if(now-last>=1000/L.fps-2){last=now;const t0=performance.now();avPose(now);avBreathUI();figDrawNow();FG.blk+=performance.now()-t0;FG.nDraw=(FG.nDraw||0)+1}figGovern(now)}else FG.blkT=0;
  AV.raf=requestAnimationFrame(step)};AV.raf=requestAnimationFrame(step)}
function avWake(){AV.lastInt=performance.now()}
const STANCE_SAY={flex:['Force et régularité.','Ça paie, les séances !','On lâche rien.'],garde:['En garde.','Menton rentré, mains hautes.','Jab, cross.'],repos:[]};
function avStance(k,quiet){if(!AV.ready||!STANCES[k])return false;avWake();if(AV.act&&AV.act.k==='respire')avBreathEnd();if(AV.act&&AV.act.k!=='hoche')AV.act=null;AV.stance=k;AV.stanceT=performance.now();if(!quiet&&STANCE_SAY[k].length)avSay(pick(STANCE_SAY[k]));
 document.querySelectorAll('.figact [data-a="pact"]').forEach(b=>b.classList.toggle('on',b.dataset.v===k));return true}
function avDo(k,opt={}){if(STANCES[k])return avStance(k,opt.quiet);if(!AV.ready)return false;const a=ACTS[k];if(!a)return false;avWake();
 if(AV.act&&AV.act.k==='respire'&&k!=='respire')avBreathEnd();
 let say=a.say;if(k==='salut'){AV.salN=((AV.salN??-1)+1)%SALUTS.length;AV.salV=SALUTS[AV.salN];say=()=>pick(AV.salV.say)}
 AV.act={k,t0:performance.now(),dur:opt.dur||a.dur,f:a.f,done:opt.done};if(say&&!opt.quiet)avSay(say());if(a.fx)confetti(document.getElementById('fig-host'),70);return true}
function avSay(t,ms){const el=document.getElementById('fig-bub');if(!el)return;el.textContent=t;el.hidden=false;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');
 AV.talkUntil=performance.now()+Math.min(1600,400+t.length*45);clearTimeout(AV.bubT);AV.bubT=setTimeout(()=>{el.hidden=true},ms||Math.max(2600,t.length*80));
 if(pm().voice&&'speechSynthesis'in window){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu,''));u.lang='fr-FR';u.rate=1.05;speechSynthesis.speak(u)}catch(e){}}}
function avGreet(){if(AV.greeted||!AV.ready)return;AV.greeted=true;const h=new Date().getHours();
 if(h>=23||h<5){avDo('baille');return}
 const msg=h<11?'Bonjour !':h<14?'Salut, bon appétit !':h<18?'Salut ! Ça avance aujourd\'hui ?':'Bonsoir !';
 const q=typeof questsToday==='function'?questsToday():[],left=q.filter(x=>!x.done);
 avDo('salut',{quiet:true});avSay(left.length?msg+' '+left.length+' chose'+(left.length>1?'s':'')+' au programme aujourd\'hui.':msg+' Tout est fait pour aujourd\'hui.')}
/* respiration guidée (cohérence cardiaque 5 s / 5 s, 6 cycles) */
function avBreath(){if(AV.act&&AV.act.k==='respire'){AV.act=null;avBreathEnd();return}
 avDo('respire',{done:()=>{avBreathEnd();avSay('Bravo, une minute de calme.');if(typeof breathDone==='function')breathDone()}});const el=document.getElementById('fig-breath');if(el)el.hidden=false;}
function avBreathEnd(){const el=document.getElementById('fig-breath');if(el)el.hidden=true}
function avBreathUI(){const el=document.getElementById('fig-breath');if(!el||el.hidden)return;const b=AV.breath;if(b==null){el.hidden=true;return}
 const a=AV.act,lt=a?(performance.now()-a.t0)/1000:0,ph=(lt%10)/10;el.querySelector('i').style.transform=`scale(${.55+.45*b})`;el.querySelector('b').textContent=ph<.5?'Inspire…':'Expire…';el.querySelector('small').textContent=Math.max(0,Math.ceil(a.dur-lt))+' s'}

/* ---------- zones : sélection et carte de chaleur (teinte douce sur la peau) ---------- */
function avPaint(){if(!AV.ready)return;const n=AV.lab.length,nc=AV.nc,canon=AV.canon,hv=FG.heat?muscleSets(7):null,sel=FG.sel,grp=SZ_GROUP[sel]||[];
 const cr=new Float32Array(nc*4),cs=new THREE.Color(),hs={},selC=new THREE.Color('#ffa63d');
 for(let i=0;i<n;i++){const z=AV_ZL[AV.lab[i]],c=canon[i]*4;if(!z)continue;let a=0;
  if(sel&&(z===sel||grp.includes(z))){cs.copy(selC);a=/head|face|mouth/.test(z)?.4:.62}else if(hv&&MU[z]&&hv[z]){cs.set(hs[z]||(hs[z]=heatCol(hv[z])));a=.85}
  if(a){cr[c]=cs.r*a;cr[c+1]=cs.g*a;cr[c+2]=cs.b*a;cr[c+3]=a}}
 // deux passes de lissage
 let A=cr;for(let it=0;it<(sel&&!hv?2:3);it++){const B=new Float32Array(nc*4);for(let v=0;v<nc;v++){const nb=AV.adj[v];let r=A[v*4]*2,g=A[v*4+1]*2,b=A[v*4+2]*2,a=A[v*4+3]*2,k=2;for(let j=0;j<nb.length;j++){const o=nb[j]*4;r+=A[o];g+=A[o+1];b+=A[o+2];a+=A[o+3];k++}B[v*4]=r/k;B[v*4+1]=g/k;B[v*4+2]=b/k;B[v*4+3]=a/k}A=B}
 const T=AV.tint.array;for(let i=0;i<n;i++){const c=canon[i]*4,a=A[c+3];T[i*4]=a?A[c]/a:0;T[i*4+1]=a?A[c+1]/a:0;T[i*4+2]=a?A[c+2]/a:0;T[i*4+3]=a}AV.tint.needsUpdate=true;figReq()}
function avPick(e){if(!AV.ready)return null;const rc=figRay(e),h=rc.intersectObject(AV.body,false);if(!h.length)return{none:true};const f=h[0].face,z=AV_ZL[AV.lab[f.a]]||AV_ZL[AV.lab[f.b]]||AV_ZL[AV.lab[f.c]]||'';return{zone:z,v:f.a,point:h[0].point}}
function avZonePos(z,out){const v=FG.selV!=null&&AV_ZL[AV.lab[FG.selV]]===z?FG.selV:AV.rep[z]??AV.rep[(SZ_GROUP[z]||[])[0]];if(v==null||v<0)return null;out.fromBufferAttribute(AV.body.geometry.attributes.position,v);AV.body.boneTransform(v,out);return out.applyMatrix4(AV.body.matrixWorld)}

/* ---------- confettis ---------- */
function confetti(host,n=80){host=host||document.body;const cv=document.createElement('canvas'),r=host.getBoundingClientRect(),fixed=host===document.body;cv.className='confetti'+(fixed?' fix':'');
 const W=fixed?innerWidth:r.width,H=fixed?innerHeight:r.height;cv.width=W*Math.min(2,devicePixelRatio||1);cv.height=H*Math.min(2,devicePixelRatio||1);cv.style.width=W+'px';cv.style.height=H+'px';host.append(cv);
 const x=cv.getContext('2d'),k=cv.width/W,cols=['#ff6b6b','#ffd166','#06d6a0','#4cc9f0','#b388ff','#ff9f1c'],P=Array.from({length:n},()=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.55,vx:(Math.random()-.5)*9,vy:-6-Math.random()*8,r:Math.random()*6.28,vr:(Math.random()-.5)*.4,c:pick(cols),s:4+Math.random()*5}));
 const t0=performance.now();const f=now=>{const dt=now-t0;x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,W,H);P.forEach(p=>{p.vy+=.28;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.globalAlpha=Math.max(0,1-dt/2600);x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);x.restore()});
  if(dt<2600)requestAnimationFrame(f);else cv.remove()};requestAnimationFrame(f)}

/* ---------- ciel selon l'heure ---------- */
function skyNow(){const h=new Date().getHours()+new Date().getMinutes()/60;return h>=21.5||h<5.5?'nuit':h<9?'matin':h<17.5?'jour':'soir'}
const SKY={matin:{hs:'#fff1e4',hg:'#8a7a6c',k:'#ffe9d2',ki:2.1,ex:1},jour:{hs:'#f4f6fa',hg:'#857c72',k:'#fff7ee',ki:2.2,ex:1},soir:{hs:'#ffe6d2',hg:'#7d6a5c',k:'#ffd2a6',ki:2,ex:1},nuit:{hs:'#c9cfe6',hg:'#40404a',k:'#e8ecff',ki:1.8,ex:1.05}};
function figSky(){if(!FG.r)return;const sk=(typeof ui!=='undefined'&&ui.skyOv)||skyNow(),s=SKY[sk],L=FG.L;if(!L)return;if(typeof roomSky==='function')roomSky(sk);L.hemi.color.set(s.hs);L.hemi.groundColor.set(s.hg);L.key.color.set(s.k);L.key.intensity=s.ki;FG.r.toneMappingExposure=s.ex;
 if(AV.disco>performance.now()){const c=new THREE.Color().setHSL((performance.now()/900)%1,.8,.6);L.hemi.color.copy(c);L.rim.color.copy(c)}else L.rim.color.set('#cfe0ff')}
