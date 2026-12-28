/* ================= Développement perso : figurine 3D ================= */
/* Three.js r147 (UMD), chargé à la demande. Rendu « à la demande » : une image n'est calculée
   que si quelque chose change, et jamais quand la figurine n'est pas visible. */
const TJS='https://cdn.jsdelivr.net/npm/three@0.147.0/';
const TJS_FILES=['build/three.min.js','examples/js/controls/OrbitControls.js','examples/js/loaders/GLTFLoader.js','examples/js/environments/RoomEnvironment.js','examples/js/libs/meshopt_decoder.js'];
const IS_MOB=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const GLB_MAX_MB=80,GLB_ADV_MB=20;
let tjsP=null;
function loadScript(u){return new Promise((ok,ko)=>{const s=document.createElement('script');s.src=u;s.async=false;s.onload=ok;s.onerror=()=>ko(new Error('script'));document.head.append(s)})}
function figLib(){if(tjsP)return tjsP;tjsP=(async()=>{if(!window.THREE){await loadScript(TJS+TJS_FILES[0])}for(const f of TJS_FILES.slice(1)){const k=f.split('/').pop().replace('.js','');if(k==='meshopt_decoder'?!window.MeshoptDecoder:!THREE[k])await loadScript(TJS+f)}return true})().catch(e=>{tjsP=null;throw e});return tjsP}
let _hasGL=null,_glSoft=false;
const FG_GL={name:''};
function hasWebGL(){if(_hasGL!==null)return _hasGL;try{const c=document.createElement('canvas'),g=window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl'));_hasGL=!!g;if(g){try{const di=g.getExtension('WEBGL_debug_renderer_info'),rn=String(di?g.getParameter(di.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER));_glSoft=/swiftshader|llvmpipe|softpipe|software|basic render/i.test(rn);FG_GL.name=rn}catch(e){}const x=g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}}catch(e){_hasGL=false}return _hasGL}

/* ---------- silhouette : description partagée par la 3D et le repli SVG ----------
   [zone, x, y, z, rx, ry, rz, rotZ, type, miroir]   type : s = peau, m = muscle, z = zone (peau cliquable), l = lèvres, c = cœur, h = cheveux
   Repère : mètres, pieds à y = 0, la figurine regarde vers +z ; x > 0 = son côté gauche. */
const SIL=[
 // corps (peau)
 [null,0,1.25,0,.165,.25,.105,0,'s'],[null,0,1.04,0,.135,.12,.095,0,'s'],[null,0,.93,0,.155,.10,.10,0,'s'],
 [null,.19,1.405,0,.055,.055,.055,0,'s',1],[null,.225,1.23,0,.04,.15,.04,.08,'s',1],[null,.245,1.075,0,.038,.038,.038,0,'s',1],
 [null,.27,.80,.01,.026,.022,.022,0,'s',1],[null,.085,.70,0,.07,.20,.07,0,'s',1],[null,.09,.49,.01,.048,.05,.05,0,'s',1],
 [null,.09,.29,.012,.042,.17,.042,0,'s',1],[null,.09,.09,0,.03,.03,.03,0,'s',1],[null,.09,.035,.045,.04,.032,.1,0,'s',1],
 [null,.088,1.65,0,.013,.026,.016,0,'s',1],
 // tête
 ['head',0,1.655,0,.088,.115,.1,0,'z'],['face',0,1.64,.045,.075,.09,.065,0,'z'],['face',0,1.625,.106,.012,.022,.015,0,'z'],['mouth',0,1.585,.103,.024,.009,.01,0,'l'],
 // cou
 ['neck',0,1.50,0,.052,.075,.055,0,'m'],['neck',.03,1.49,.035,.018,.06,.02,-.3,'m',1],
 // tronc
 ['traps',.085,1.45,-.025,.085,.04,.05,-.38,'m',1],['traps',0,1.36,-.085,.07,.1,.03,0,'m'],
 ['pecs',.072,1.34,.075,.078,.058,.04,.12,'m',1],
 ['delt_a',.19,1.395,.04,.042,.065,.038,0,'m',1],['delt_l',.215,1.39,0,.04,.07,.045,0,'m',1],['delt_p',.19,1.395,-.04,.042,.065,.038,0,'m',1],
 ['abs',.033,1.205,.088,.03,.03,.018,0,'m',1],['abs',.033,1.135,.09,.03,.03,.018,0,'m',1],['abs',.033,1.065,.088,.03,.03,.018,0,'m',1],['abs',0,.99,.085,.05,.04,.02,0,'m'],
 ['obliques',.115,1.09,.045,.04,.1,.055,.1,'m',1],
 ['lats',.12,1.25,-.055,.065,.14,.045,-.15,'m',1],['upback',.055,1.33,-.085,.05,.07,.03,0,'m',1],['lowback',.035,1.07,-.085,.03,.09,.03,0,'m',1],
 ['coeur',.028,1.385,.108,.013,.013,.01,0,'c'],
 // bras
 ['biceps',.228,1.225,.03,.036,.095,.035,.08,'m',1],['triceps',.232,1.235,-.025,.04,.11,.038,.08,'m',1],
 ['forearm',.26,.945,.008,.04,.13,.037,.06,'m',1],['fists',.275,.74,.015,.035,.05,.032,0,'z',1],
 // jambes
 ['glutes',.075,.92,-.075,.085,.085,.065,0,'m',1],
 ['quads',.088,.70,.04,.068,.18,.055,0,'m',1],['quads',.06,.56,.045,.035,.05,.035,0,'m',1],
 ['hams',.09,.70,-.035,.062,.17,.052,0,'m',1],['adduct',.045,.74,.005,.035,.13,.045,0,'m',1],
 ['calves',.09,.33,-.03,.045,.11,.05,0,'m',1]
];
const ZN={head:'Tête · habitudes et mental',face:'Visage · skincare',mouth:'Bouche · diction',fists:'Poings · boxe et MMA',coeur:'Cœur · cardio'};
const zoneName=z=>MU[z]||ZN[z]||SZ_NAMES[z]||z;
const SKINS=['#f3d3bd','#e8b896','#c68a62','#a0663f','#7a4a2c','#4e2f1d'];
const HAIRS={court:'Court',rase:'Rasé',boucle:'Bouclé',afro:'Afro',long:'Long',aucun:'Sans'};
function figCfg(){const c={h:178,w:78,b:3,skin:'#a0663f',skinAv:'',hair:'court',hc:'#1d1612',short:'#b3202b',...(S.pset.fig||{})};if(c.short==='#2e4a7d')c.short='#b3202b';return c}
function silParts(cfg){const g=Math.max(.85,Math.min(1.4,.86+(cfg.w/((cfg.h/100)**2)-22)*.03)),b=+cfg.b||3,mb=.9+.05*b,sw=(b-3)*.01;
 const out=[];SIL.forEach(p=>{let[z,x,y,zz,rx,ry,rz,rot,k,mir]=p;const torso=y>.85&&y<1.47&&Math.abs(x)<.17;
  if(torso||(k==='s'&&Math.abs(x)<.2&&y>.6)){rx*=g;rz*=g}else if(y<1.47&&k!=='z'){rx*=Math.sqrt(g);rz*=Math.sqrt(g)}
  if(k==='m'){rx*=mb;rz*=mb;ry*=(1+(mb-1)*.4)}
  if(Math.abs(x)>.17&&y>.7&&y<1.5)x+=Math.sign(x)*sw+(x>0?1:-1)*(g-1)*.06;else if(torso&&Math.abs(x)>.03)x*=1+(g-1)*.35;
  if(torso&&k==='m'&&zz>0)zz*=1+(g-1)*.9;if(torso&&k==='m'&&zz<0)zz*=1+(g-1)*.9;
  out.push([z,x,y,zz,rx,ry,rz,rot,k]);if(mir)out.push([z,-x,y,zz,rx,ry,rz,-rot,k])});
 // cheveux
 const H={court:[[0,1.705,-.01,.094,.075,.105]],boucle:[[0,1.72,-.01,.1,.075,.108],[.05,1.73,.03,.04,.035,.04],[-.05,1.73,.03,.04,.035,.04],[0,1.75,.02,.045,.035,.045],[.07,1.69,-.05,.04,.04,.04],[-.07,1.69,-.05,.04,.04,.04]],afro:[[0,1.72,-.02,.13,.11,.13]],long:[[0,1.705,-.01,.095,.078,.106],[0,1.58,-.07,.09,.12,.045]],rase:[[0,1.69,-.005,.09,.08,.102]]}[cfg.hair]||[];
 H.forEach(([x,y,zz,rx,ry,rz])=>out.push(['hair',x,y,zz,rx,ry,rz,0,'h']));
 return out}

/* ---------- état du moteur ---------- */
const FG={ok:false,r:null,scene:null,cam:null,ctl:null,canvas:null,lab:null,host:null,sil:null,scan:null,scanId:'',scanMeta:null,zones:null,
 mode:'sil',sel:'',heat:false,dirty:false,raf:0,anim:null,vis:false,cal:false,calKey:'',tapT:0,tapX:0,tapY:0,downX:0,downY:0,downT:0,lost:false,err:''};
const MAT={};
function figInit(){if(FG.r)return true;if(!window.THREE||!THREE.OrbitControls)return false;
 try{if(THREE.ColorManagement)THREE.ColorManagement.legacyMode=false;const c=document.createElement('canvas');c.className='figcv';
  hasWebGL();if(_glSoft||figEco())FG.lvl=2;
  const r=new THREE.WebGLRenderer({canvas:c,antialias:!_glSoft&&(!IS_MOB||devicePixelRatio<3),alpha:true,powerPreference:'high-performance'});
  r.setPixelRatio(figPR());r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.setClearColor(0,0);
  const sc=new THREE.Scene();
  if(THREE.RoomEnvironment&&!_glSoft){try{const pm=new THREE.PMREMGenerator(r);sc.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;FG.envI=.35;pm.dispose()}catch(e){}}
  // éclairage de studio photo : lumière principale latérale (modelé des muscles), contre-jour, peu d'ambiance
  const hemi=new THREE.HemisphereLight(0xf4f6fa,0x857c72,.42);sc.add(hemi);
  const k=new THREE.DirectionalLight(0xfff7ee,2.2);k.position.set(2.2,3.1,2.2);sc.add(k);
  const fill=new THREE.DirectionalLight(0xe6eeff,.28);fill.position.set(-2.4,1.2,1.6);sc.add(fill);
  const rim=new THREE.DirectionalLight(0xffffff,1.1);rim.position.set(-1.4,2.6,-2.6);sc.add(rim);FG.L={hemi,key:k,rim};
  // ombre de contact au sol (pas de socle)
  const pod=new THREE.Group();
  const g=document.createElement('canvas');g.width=g.height=128;const gx=g.getContext('2d'),gr=gx.createRadialGradient(64,64,2,64,64,62);gr.addColorStop(0,'#fff');gr.addColorStop(.35,'#aaa');gr.addColorStop(1,'#000');gx.fillStyle=gr;gx.fillRect(0,0,128,128);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.8),new THREE.MeshBasicMaterial({color:'#2a211b',alphaMap:new THREE.CanvasTexture(g),transparent:true,opacity:.42,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.002;pod.add(sh);sc.add(pod);FG.pod=pod;
  const cam=new THREE.PerspectiveCamera(30,1,.05,50);cam.position.set(0,1.0,4.6);
  const ctl=new THREE.OrbitControls(cam,c);ctl.target.set(0,.8,0);ctl.enablePan=false;ctl.enableDamping=false;ctl.rotateSpeed=.85;ctl.zoomSpeed=.9;ctl.minDistance=.95;ctl.maxDistance=7;ctl.minPolarAngle=.25;ctl.maxPolarAngle=Math.PI/2+.12;ctl.update();
  ctl.addEventListener('change',()=>{figReq();if(typeof avWake==='function')avWake()});
  c.addEventListener('pointerdown',figDown);c.addEventListener('pointerup',figUp);c.addEventListener('pointercancel',()=>clearTimeout(FG.lp));c.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-FG.downX,e.clientY-FG.downY)>8)clearTimeout(FG.lp)});
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();clearTimeout(FG.lostT);FG.lostT=setTimeout(()=>{FG.lost=true;FG.err='Le rendu 3D a été interrompu par le navigateur (mémoire).';render()},4000)});c.addEventListener('webglcontextrestored',()=>{clearTimeout(FG.lostT);figReq()});
  const lab=document.createElement('div');lab.className='figlab';
  Object.assign(FG,{ok:true,r,scene:sc,cam,ctl,canvas:c,lab});
  if(typeof roomBuild==='function'&&!figEco())try{roomBuild(sc,FG.lvl||0)}catch(e){console.warn('chambre',e)}
  figSky();
  new ResizeObserver(()=>figSize()).observe(c);
  if('IntersectionObserver'in window)new IntersectionObserver(es=>{FG.vis=es.some(e=>e.isIntersecting);if(FG.vis)figReq()}).observe(c);else FG.vis=true;
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){figSky();figReq()}});
  return true}catch(e){FG.err='WebGL indisponible ('+(e.message||e)+')';return false}}
/* zoom : molette (ordinateur), boutons + / −, pincement (géré par OrbitControls) */
function figZoom(f){if(!FG.r)return;const t=FG.ctl.target,d=FG.cam.position.clone().sub(t),L=Math.max(FG.ctl.minDistance,Math.min(FG.ctl.maxDistance,d.length()*f));FG.cam.position.copy(t).add(d.setLength(L));FG.ctl.update();figReq();if(typeof avWake==='function')avWake()}
function figWheel(e){if(!FG.r||FG.mini||e.ctrlKey&&!e.deltaY)return;e.preventDefault();e.stopPropagation();const dy=e.deltaMode===1?e.deltaY*33:e.deltaMode===2?e.deltaY*400:e.deltaY;figZoom(Math.pow(1.0018,Math.max(-300,Math.min(300,dy))))}
function figSize(){if(!FG.r||!FG.canvas.isConnected)return;const w=FG.canvas.clientWidth,h=FG.canvas.clientHeight;if(!w||!h)return;FG.r.setPixelRatio(figPR(w*h));FG.r.setSize(w,h,false);FG.cam.aspect=w/h;FG.cam.updateProjectionMatrix();figReq()}
/* ---------- régulateur : la 3D ne doit jamais bloquer l'appli ----------
 niveau 0 : normal · 1 : résolution réduite, 30 img/s · 2 : basse résolution, 15 img/s, s'endort vite · 3 : image fixe (redessinée seulement si on y touche)
 On mesure le temps où la page est bloquée (tâches longues) pendant que la figurine s'anime ; trop élevé → on descend d'un niveau. */
const FG_LV=[{pr:1.25,fps:60,idle:30000},{pr:.9,fps:30,idle:15000},{pr:.65,fps:15,idle:5000},{pr:.6,fps:10,idle:0}];
function figEco(){try{return localStorage.getItem('mh-fig-eco')==='1'}catch(e){return false}}
function figPR(px){const L=FG_LV[FG.lvl||0],dpr=devicePixelRatio||1;let pr=Math.min(dpr,IS_MOB?Math.min(1.6,L.pr*1.3):L.pr);
 if(px&&px*pr*pr>1.6e6)pr=Math.sqrt(1.6e6/px);return Math.max(.5,pr)}
function figDegrade(why){if((FG.lvl||0)>=3)return;FG.lvl=(FG.lvl||0)+1;FG.lvlWhy=why;FG.blk=0;FG.blkT=performance.now();figSize();console.info('figurine : niveau',FG.lvl,why)}
FG.blk=0;FG.blkT=0;
try{new PerformanceObserver(l=>{if(!FG.animating)return;l.getEntries().forEach(e=>{FG.blk+=Math.max(0,e.duration-50)})}).observe({type:'longtask',buffered:false})}catch(e){}
function figGovern(now){if(!FG.blkT){FG.blkT=now;FG.blk=0;FG.nDraw=0;return}const span=now-FG.blkT;if(span<2000)return;
 const ratio=FG.blk/span,fps=FG.nDraw*1000/span,want=FG_LV[FG.lvl||0].fps;FG.blk=0;FG.nDraw=0;FG.blkT=now;FG.fps=Math.round(fps);
 if(ratio>.3)figDegrade('page bloquée '+Math.round(ratio*100)+' %');else if(fps<want*.75)figDegrade(Math.round(fps)+' images/s au lieu de '+want)}
function figReq(){if(FG.raf||!FG.r)return;FG.raf=requestAnimationFrame(figDraw)}
function figDraw(){FG.raf=0;if(!FG.r||!FG.canvas.isConnected||document.hidden||!FG.vis)return;figDrawNow()}
function figDrawNow(){if(typeof figSky==='function'&&AV.disco)figSky();
 if(FG.anim){const a=FG.anim,t=Math.min(1,(performance.now()-a.t0)/a.d),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;FG.cam.position.lerpVectors(a.p0,a.p1,e);FG.ctl.target.lerpVectors(a.q0,a.q1,e);FG.ctl.update();if(t<1)figReq();else FG.anim=null}
 if(FG.anim)figReq();if(typeof roomCull==='function'&&roomCull(FG.cam))figReq();FG.r.render(FG.scene,FG.cam);figLabel()}
function figMini(on){if(!FG.ok||!!FG.mini===on)return;FG.mini=on;const c=FG.ctl,cv=FG.canvas;
 if(on){FG.saveCam={p:FG.cam.position.clone(),t:c.target.clone()};FG.anim=null;Object.assign(c,{enableZoom:false,minAzimuthAngle:-.85,maxAzimuthAngle:.85,minPolarAngle:1.3,maxPolarAngle:1.72,rotateSpeed:.55});
  c.target.set(0,.9,0);FG.cam.position.set(0,1.02,4.15);cv.style.touchAction='pan-y';FG.sel='';if(FG.lab)FG.lab.hidden=true}
 else{Object.assign(c,{enableZoom:true,minAzimuthAngle:-Infinity,maxAzimuthAngle:Infinity,minPolarAngle:.25,maxPolarAngle:Math.PI/2+.12,rotateSpeed:.85});
  if(FG.saveCam){FG.cam.position.copy(FG.saveCam.p);c.target.copy(FG.saveCam.t)}cv.style.touchAction=''}
 if(typeof RM!=='undefined'&&RM.g)RM.g.visible=!on;c.update();figReq()}
function figMount(host){if(!host)return;FG.host=host;if(!FG.canvas.isConnected||FG.canvas.parentNode!==host){host.prepend(FG.canvas);host.append(FG.lab)}if(!host.dataset.wh){host.dataset.wh=1;host.addEventListener('wheel',figWheel,{passive:false,capture:true})}FG.vis=true;requestAnimationFrame(()=>{figSize();figReq()})}

/* ---------- matériaux et construction de la silhouette ---------- */
function shade(hex,f){const c=new THREE.Color(hex);c.offsetHSL(0,f>0?.02:0,f);return c}
function figBuildSil(){const cfg=figCfg();if(FG.sil){FG.scene.remove(FG.sil);FG.sil.traverse(o=>{if(o.geometry&&o.geometry!==MAT.geo)o.geometry.dispose()})}
 MAT.geo=MAT.geo||new THREE.SphereGeometry(1,32,22);
 const mk=c=>new THREE.MeshStandardMaterial({color:c,roughness:.58,metalness:.04});
 MAT.skin=mk(cfg.skin);MAT.mus=mk(shade(cfg.skin,-.025));MAT.lip=mk(shade(cfg.skin,-.12).lerp(new THREE.Color('#a8505a'),.35));MAT.hair=mk(cfg.hc);MAT.hair.roughness=.85;
 MAT.heart=new THREE.MeshStandardMaterial({color:'#d64550',emissive:'#7a1018',emissiveIntensity:.6,roughness:.4});
 const grp=new THREE.Group();const s=(+cfg.h||178)/180;grp.scale.set(s,s,s);
 silParts(cfg).forEach(([z,x,y,zz,rx,ry,rz,rot,k])=>{const m=new THREE.Mesh(MAT.geo,k==='m'?MAT.mus.clone():k==='l'?MAT.lip:k==='h'?MAT.hair:k==='c'?MAT.heart.clone():MAT.skin.clone());m.position.set(x,y,zz);m.scale.set(rx,ry,rz);m.rotation.z=rot;if(z&&k!=='h')m.userData.zone=z;grp.add(m)});
 FG.sil=grp;FG.scene.add(grp);figPaint();figReq()}

/* Carte de chaleur : séries des 7 derniers jours par muscle */
const HEAT=[[0,'#8d94a3','0'],[.01,'#4f8fdc','< 4'],[4,'#2f9a6a','4–9'],[10,'#e08a3c','10–20'],[20.01,'#c9474d','> 20']];
const heatCol=v=>{let c=HEAT[0][1];HEAT.forEach(([t,col])=>{if(v>=t)c=col});return c};
function figPaint(){if(AV.ready)avPaint();if(!FG.sil)return;const hv=FG.heat?muscleSets(7):null;
 FG.sil.traverse(o=>{if(!o.isMesh||!o.userData.zone||o.material===MAT.lip)return;const z=o.userData.zone,mat=o.material;
  if(MU[z]){mat.color.set(hv?heatCol(hv[z]||0):MAT.mus.color)}
  else if(z!=='coeur'&&mat!==MAT.hair)mat.color.set(hv?'#c7cbd3':MAT.skin.color);
  const on=FG.sel&&(z===FG.sel||(SZ_GROUP[FG.sel]||[]).includes(z));mat.emissive=mat.emissive||new THREE.Color(0);
  if(z==='coeur'){mat.emissive.set(on?'#ff6b78':'#7a1018');mat.emissiveIntensity=on?1:.6}else{mat.emissive.set(on?'#5865d0':'#000');mat.emissiveIntensity=on?.55:0}});
 figReq()}

/* ---------- scan .glb ---------- */
const SZ=[ // zones du scan : [clé, action, x, y, z, rx, ry, rz, paire]
 ['face','face',0,1.64,.07,.075,.085,.06],['mouth','mouth',0,1.585,.105,.035,.018,.03],['head','head',0,1.71,-.02,.1,.07,.1],['neck','neck',0,1.5,0,.06,.06,.065],
 ['coeur','coeur',.05,1.31,.09,.024,.024,.024],['pecs','pecs',.075,1.34,.065,.075,.06,.05,1],['shoulders','g-shoulders',.2,1.39,0,.06,.07,.07,1],
 ['abs','abs',0,1.1,.07,.09,.14,.05],['back','g-back',0,1.25,-.08,.15,.2,.05],['arms','g-arms',.24,1.12,0,.05,.22,.05,1],['fists','fists',.275,.74,.015,.045,.06,.045,1],
 ['glutes','glutes',0,.92,-.08,.15,.09,.06],['thighs','g-thighs',.09,.7,0,.08,.2,.08,1],['calves','calves',.09,.32,-.01,.06,.13,.06,1]];
const SZ_NAMES={'g-shoulders':'Épaules','g-back':'Dos','g-arms':'Bras','g-thighs':'Cuisses'};
const SZ_GROUP={'g-shoulders':['delt_a','delt_l','delt_p'],'g-back':['lats','upback','traps','lowback'],'g-arms':['biceps','triceps','forearm'],'g-thighs':['quads','hams','adduct']};
const szKeys=()=>SZ.flatMap(z=>z[8]?[z[0]+'_l',z[0]+'_r']:[z[0]]);
const szDef=k=>SZ.find(z=>z[0]===k.replace(/_[lr]$/,''));
function zonesDoc(){const d=S.pset.zones||{};return d.glb===FG.scanId?d:{glb:FG.scanId,orient:{rx:0,ry:0},z:{}}}
function autoZone(k,box){const d=szDef(k),side=k.endsWith('_r')?-1:1,wr=Math.max(.6,Math.min(1.7,box.w/.62)),dr=Math.max(.6,Math.min(1.7,box.d/.3));
 return{x:d[2]*side*wr,y:d[3],z:d[4]*dr,sx:d[5]*1.2*(d[8]?1:wr),sy:d[6]*1.2,sz:d[7]*1.2*dr}}
async function idb(){return new Promise((ok,ko)=>{const q=indexedDB.open('mousshub-perso',2);q.onupgradeneeded=()=>{const db=q.result;if(!db.objectStoreNames.contains('glb'))db.createObjectStore('glb');if(!db.objectStoreNames.contains('rec'))db.createObjectStore('rec')};q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)})}
async function idbGet(st,k){try{const db=await idb();return await new Promise(ok=>{const r=db.transaction(st).objectStore(st).get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)})}catch(e){return null}}
async function idbPut(st,k,v){try{const db=await idb();await new Promise(ok=>{const t=db.transaction(st,'readwrite');t.objectStore(st).put(v,k);t.oncomplete=ok;t.onerror=ok;t.onabort=ok})}catch(e){}}
async function idbDel(st,k){try{const db=await idb();await new Promise(ok=>{const t=db.transaction(st,'readwrite');t.objectStore(st).delete(k);t.oncomplete=ok;t.onerror=ok})}catch(e){}}
async function idbKeys(st){try{const db=await idb();return await new Promise(ok=>{const r=db.transaction(st).objectStore(st).getAllKeys();r.onsuccess=()=>ok(r.result||[]);r.onerror=()=>ok([])})}catch(e){return[]}}
const b64u8=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
function figMsg(t,pct){FG.msg=t;FG.pct=pct;const el=document.getElementById('fig-msg');if(el){el.hidden=!t;el.innerHTML=t?`<span>${esc(t)}</span>${pct!=null?`<span class="bar"><i style="width:${pct}%"></i></span>`:''}`:''}}
async function figLoadScan(id,force){if(!id)return;if(FG.loading===id)return;if(FG.scan&&FG.scanId===id&&!force){figShowScan();return}
 FG.loading=id;FG.err='';try{
  if(!mcp)throw new Error('connexion Google indisponible');
  figMsg('Vérification du fichier…',0);
  const meta=(await mcp.callTool('MoussHub','glb_meta',{id})).payload;const mb=meta.size/1048576;
  if(mb>GLB_MAX_MB)throw new Error(`fichier trop lourd (${mb.toFixed(0)} Mo, maximum ${GLB_MAX_MB} Mo). Réexporte-le en qualité plus basse.`);
  let buf=null;const c=await idbGet('glb',id);if(c&&c.modified===meta.modified&&c.buf)buf=c.buf;
  if(!buf){const CH=3*1024*1024,u=new Uint8Array(meta.size);let off=0;
   while(off<meta.size){figMsg(`Téléchargement depuis Drive… ${Math.round(off/meta.size*100)} %`,off/meta.size*100);
    let r,tries=0;for(;;){try{r=(await mcp.callTool('MoussHub','glb_chunk',{id,start:off,len:Math.min(CH,meta.size-off)})).payload;break}catch(e){if(++tries>=3)throw new Error('téléchargement interrompu ('+(e.code||e.message||'erreur')+')')}}
    const part=b64u8(r.b64);if(!part.length)throw new Error('morceau vide');u.set(part,off);off+=part.length}
   buf=u.buffer;idbPut('glb',id,{modified:meta.modified,buf,name:meta.name});(await idbKeys('glb')).filter(k=>k!==id&&!String(k).startsWith('av:')).forEach(k=>idbDel('glb',k))}
  figMsg('Préparation du modèle…',100);await new Promise(r=>setTimeout(r,30));
  const gltf=await new Promise((ok,ko)=>new THREE.GLTFLoader().parse(buf,'',ok,e=>ko(e)));
  await figPrepScan(gltf.scene,meta);FG.scanMeta={...meta,mb};figMsg('');figShowScan();render()}
 catch(e){const m=String(e&&e.message||e);FG.err=/draco|meshopt|KHR_draco|EXT_meshopt/i.test(m)?'Ce scan est compressé (Draco ou Meshopt). Réexporte-le sans compression depuis Scaniverse ou Polycam.':'Scan non chargé : '+m;figMsg('');FG.scanId='';render()}
 finally{FG.loading=''}}
function figPrepScan(model,meta){const zd=S.pset.zones||{},o=(zd.glb===meta.id&&zd.orient)||{rx:0,ry:0};
 if(FG.scan){FG.scene.remove(FG.scan);FG.scan.traverse(x=>{x.geometry&&x.geometry.dispose();if(x.material){[].concat(x.material).forEach(m=>{m.map&&m.map.dispose();m.dispose()})}})}
 const maxTex=IS_MOB?2048:4096,lim=IS_MOB?250000:1000000;let tris=0;
 model.traverse(x=>{if(x.isMesh){const g=x.geometry;tris+=(g.index?g.index.count:g.attributes.position.count)/3;
  [].concat(x.material).forEach(m=>{['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap'].forEach(k=>{const t=m[k];if(t&&t.image&&(t.image.width>maxTex||t.image.height>maxTex)){const sc=maxTex/Math.max(t.image.width,t.image.height),cv=document.createElement('canvas');cv.width=Math.round(t.image.width*sc);cv.height=Math.round(t.image.height*sc);cv.getContext('2d').drawImage(t.image,0,0,cv.width,cv.height);t.image=cv;t.needsUpdate=true}});if(m.metalness>.5&&!m.metalnessMap)m.metalness=.1})}});
 let after=tris;if(tris>lim){after=0;model.traverse(x=>{if(x.isMesh){const g=x.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3;x.geometry=simplifyGeo(g,Math.max(500,Math.round(n*lim/tris)));g.dispose();after+=x.geometry.index.count/3}})}
 const inner=new THREE.Group();inner.add(model);inner.rotation.set(o.rx*Math.PI/2,o.ry*Math.PI/2,0,'YXZ');
 const outer=new THREE.Group();outer.add(inner);inner.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(inner),sz=bx.getSize(new THREE.Vector3());
 const sc=1.8/(sz.y||1);outer.scale.setScalar(sc);outer.position.set(-(bx.min.x+sz.x/2)*sc,-bx.min.y*sc,-(bx.min.z+sz.z/2)*sc);
 FG.scanBox={w:sz.x*sc,d:sz.z*sc};FG.scan=new THREE.Group();FG.scan.add(outer);FG.scanModel=outer;FG.scanId=meta.id;FG.tris={before:Math.round(tris),after:Math.round(after)};
 FG.zones=new THREE.Group();FG.scan.add(FG.zones);figZones();FG.scene.add(FG.scan);FG.scan.visible=FG.mode==='scan';
 if(tris>lim)toast(`Scan allégé : ${Math.round(tris/1000)} k → ${Math.round(after/1000)} k triangles`)}
function figZones(){if(!FG.zones)return;while(FG.zones.children.length){const c=FG.zones.children.pop();c.material.dispose()}
 MAT.geo=MAT.geo||new THREE.SphereGeometry(1,32,22);const zd=zonesDoc();
 szKeys().forEach(k=>{const v=(zd.z||{})[k]||autoZone(k,FG.scanBox||{w:.62,d:.3});const m=new THREE.Mesh(MAT.geo,new THREE.MeshBasicMaterial({color:'#5865d0',transparent:true,opacity:0,depthWrite:false,colorWrite:false}));
  m.position.set(v.x,v.y,v.z);m.scale.set(v.sx,v.sy,v.sz);m.userData.zone=szDef(k)[1];m.userData.key=k;m.renderOrder=2;FG.zones.add(m)});figPaintZones()}
function figPaintZones(){if(!FG.zones)return;FG.zones.children.forEach(m=>{const on=FG.cal?(m.userData.key===FG.calKey||(FG.calSym&&m.userData.key.replace(/_[lr]$/,'')===FG.calKey.replace(/_[lr]$/,''))):(FG.sel&&m.userData.zone===FG.sel);const show=FG.cal||on;
  m.material.colorWrite=show;m.material.opacity=on?(FG.cal?.5:.35):show?.12:0;m.material.color.set(on?'#5865d0':'#9aa3ff')});figReq()}
function figShowScan(){const sc=FG.mode==='scan';if(AV.root)AV.root.visible=!sc&&AV.ready;if(FG.sil)FG.sil.visible=!sc&&!AV.ready;if(FG.scan)FG.scan.visible=sc;figReq()}
function figSetMode(m){if(m==='sil')m='avatar';FG.mode=m;if(m!=='scan'&&!AV.ready)avLoad();FG.sel='';FG.cal=false;if(m==='scan'&&!FG.scan){const id=(S.pset.main||{}).glb;if(id)figLoadScan(id)}figShowScan();figPaint();figPaintZones()}

/* Allègement par regroupement de sommets (position + UV) : garde la texture lisible. */
function simplifyGeo(geo,target){const pos=geo.attributes.position,uv=geo.attributes.uv,n=pos.count;
 const idx=geo.index?geo.index.array:Uint32Array.from({length:n},(_,i)=>i);geo.computeBoundingBox();const bb=geo.boundingBox,size=Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z)||1;
 let cell=size/Math.cbrt(target*1.6),res=null;
 for(let it=0;it<7;it++){const map=new Map(),cl=new Int32Array(n);let nc=0;const sum=[];
  for(let i=0;i<n;i++){const kx=Math.floor((pos.getX(i)-bb.min.x)/cell),ky=Math.floor((pos.getY(i)-bb.min.y)/cell),kz=Math.floor((pos.getZ(i)-bb.min.z)/cell);let k=kx+ky*4096+kz*16777216;
   if(uv){const uq=Math.max(1,Math.round(size/cell/4));k=k+'|'+Math.floor(uv.getX(i)*uq)+','+Math.floor(uv.getY(i)*uq)}
   let c=map.get(k);if(c===undefined){c=nc++;map.set(k,c);sum.push([0,0,0,0,0,0])}cl[i]=c;const s=sum[c];s[0]+=pos.getX(i);s[1]+=pos.getY(i);s[2]+=pos.getZ(i);if(uv){s[3]+=uv.getX(i);s[4]+=uv.getY(i)}s[5]++}
  const tri=[];for(let t=0;t<idx.length;t+=3){const a=cl[idx[t]],b=cl[idx[t+1]],c=cl[idx[t+2]];if(a!==b&&b!==c&&a!==c)tri.push(a,b,c)}
  res={sum,tri,nc};const nt=tri.length/3;if(nt<=target*1.1||it===6)break;cell*=Math.sqrt(nt/target)*1.05}
 const P=new Float32Array(res.nc*3),U=uv?new Float32Array(res.nc*2):null;res.sum.forEach((s,i)=>{P[i*3]=s[0]/s[5];P[i*3+1]=s[1]/s[5];P[i*3+2]=s[2]/s[5];if(U){U[i*2]=s[3]/s[5];U[i*2+1]=s[4]/s[5]}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));if(U)g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(res.nc>65535?new THREE.Uint32BufferAttribute(res.tri,1):new THREE.Uint16BufferAttribute(res.tri,1));g.computeVertexNormals();return g}

/* ---------- gestes ---------- */
function figRay(e){const r=FG.canvas.getBoundingClientRect(),v=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),rc=new THREE.Raycaster();rc.setFromCamera(v,FG.cam);return rc}
function figPick(e){const rc=figRay(e);
 if(FG.mode==='scan'&&FG.zones){const h=rc.intersectObjects(FG.zones.children,false);if(!h.length)return null;h.sort((a,b)=>vol(a.object)-vol(b.object));return h[0].object}
 if(!FG.sil)return null;const h=rc.intersectObjects(FG.sil.children,false).filter(x=>x.object.userData.zone||x.object.material===MAT.hair);if(!h.length)return null;return h[0].object.userData.zone?h[0].object:(h.find(x=>x.object.userData.zone)||{}).object||null}
const vol=o=>o.scale.x*o.scale.y*o.scale.z;
function figDown(e){FG.downX=e.clientX;FG.downY=e.clientY;FG.downT=performance.now();clearTimeout(FG.lp);
 if(AV.ready&&FG.mode!=='scan'&&!FG.cal)FG.lp=setTimeout(()=>{const h=avPick({clientX:FG.downX,clientY:FG.downY});if(h&&!h.none){FG.lpDone=true;avDo('rire')}},650)}
function figUp(e){clearTimeout(FG.lp);if(FG.lpDone){FG.lpDone=false;return}if(Math.hypot(e.clientX-FG.downX,e.clientY-FG.downY)>8||performance.now()-FG.downT>450)return;
 if(FG.mini){location.hash='#perso';return}
 if(FG.cal){figCalPlace(e);return}
 const now=performance.now(),dbl=now-FG.tapT<330&&Math.hypot(e.clientX-FG.tapX,e.clientY-FG.tapY)<30;FG.tapT=dbl?0:now;FG.tapX=e.clientX;FG.tapY=e.clientY;
 if(AV.ready&&FG.mode!=='scan'){avWake();const h=avPick(e);
  if(!h||h.none||!h.zone){if(typeof roomTap==='function'&&roomTap(e))return;if(!dbl){FG.sel='';FG.selV=null;figPaint();if(typeof persoZone==='function')persoZone('')}return}
  const z=h.zone;if(z==='head'||z==='face'){AV.headTaps=AV.headTaps.filter(t=>now-t<2500);AV.headTaps.push(now);if(AV.headTaps.length>=5){AV.headTaps=[];FG.sel='';figPaint();if(typeof persoZone==='function')persoZone('');figView('front');avDo('danse');easterFound('tete');return}}
  if(dbl&&z===FG.lastTap){figFocusPt(h.point,z)}else if(!AV.act)avDo('hoche',{quiet:true});
  FG.lastTap=z;FG.sel=z;FG.selV=h.v;figPaint();if(typeof persoZone==='function')persoZone(z);return}
 const o=figPick(e);if(!o){if(!dbl){FG.sel='';figPaint();figPaintZones();if(typeof persoZone==='function')persoZone('')}return}
 const z=o.userData.zone;if(dbl&&z===FG.lastTap)figFocus(o);FG.lastTap=z;FG.sel=z;figPaint();figPaintZones();if(typeof persoZone==='function')persoZone(z)}
const NEAR=['face','mouth','head','coeur','fists','neck'];
function figFocusPt(p,z){const dir=FG.cam.position.clone().sub(FG.ctl.target).normalize();figAnim(p.clone().add(dir.multiplyScalar(NEAR.includes(z)?.75:1.1)),p.clone())}
function figFocus(o){const p=new THREE.Vector3();o.getWorldPosition(p);const dir=FG.cam.position.clone().sub(FG.ctl.target).normalize();figAnim(p.clone().add(dir.multiplyScalar(['face','mouth','head','coeur','fists','neck'].includes(o.userData.zone)?.75:1.1)),p)}
function figAnim(pos,tgt){FG.anim={t0:performance.now(),d:480,p0:FG.cam.position.clone(),p1:pos,q0:FG.ctl.target.clone(),q1:tgt};figReq()}
function figView(v){if(!FG.r)return;const t=new THREE.Vector3(0,.8,0),d=4.6;figAnim(new THREE.Vector3(0,1.0,v==='back'?-d:d),t)}
function figLabel(){const l=FG.lab;if(!l)return;if(!FG.sel||FG.cal){l.hidden=true;return}
 if(AV.ready&&FG.mode!=='scan'){const p=avZonePos(FG.sel,new THREE.Vector3());if(!p){l.hidden=true;return}p.project(FG.cam);const w=FG.canvas.clientWidth,h=FG.canvas.clientHeight;l.hidden=false;l.textContent=zoneName(FG.sel);l.style.left=Math.max(8,Math.min(w-8,(p.x+1)/2*w))+'px';l.style.top=Math.max(20,(1-p.y)/2*h-18)+'px';return}
 let o=null;const root=FG.mode==='scan'?FG.zones:FG.sil,grp=SZ_GROUP[FG.sel]||[];if(root)root.children.forEach(m=>{const z=m.userData.zone;if(!o&&(z===FG.sel||grp.includes(z)))o=m});if(!o){l.hidden=true;return}
 const p=new THREE.Vector3();o.getWorldPosition(p);p.project(FG.cam);const w=FG.canvas.clientWidth,h=FG.canvas.clientHeight;l.hidden=false;l.textContent=zoneName(FG.sel);
 l.style.left=Math.max(8,Math.min(w-8,(p.x+1)/2*w))+'px';l.style.top=Math.max(20,(1-p.y)/2*h-18)+'px'}

/* ---------- calibration du scan ---------- */
function figCalStart(){FG.cal=true;FG.calKey=FG.calKey||'face';FG.calSym=FG.calSym!==false;FG.calDraft=clone(zonesDoc());FG.calDraft.z=FG.calDraft.z||{};szKeys().forEach(k=>{if(!FG.calDraft.z[k])FG.calDraft.z[k]=autoZone(k,FG.scanBox||{w:.62,d:.3})});figApplyDraft();figView('front')}
function figApplyDraft(){if(!FG.zones)return;FG.zones.children.forEach(m=>{const v=FG.calDraft.z[m.userData.key];if(v){m.position.set(v.x,v.y,v.z);m.scale.set(v.sx,v.sy,v.sz)}});figPaintZones()}
function figCalSet(k,fn){const d=FG.calDraft.z;fn(d[k]);if(FG.calSym&&/_[lr]$/.test(k)){const o=k.endsWith('_l')?k.replace(/_l$/,'_r'):k.replace(/_r$/,'_l');d[o]={...d[k],x:-d[k].x}}figApplyDraft()}
function figCalPlace(e){if(!FG.scanModel)return;const rc=figRay(e),h=rc.intersectObject(FG.scanModel,true);if(!h.length){toast('Touche directement le scan');return}
 const k=FG.calKey,dir=rc.ray.direction.clone().normalize();
 figCalSet(k,v=>{const t=h[0].point.clone().add(dir.multiplyScalar(v.sz*.7));v.x=t.x;v.y=t.y;v.z=t.z})}
function figCalSave(){const d=FG.calDraft;put('pset','zones',{glb:FG.scanId,orient:d.orient||{rx:0,ry:0},z:d.z,at:Date.now()});FG.cal=false;figZones();toast('Zones enregistrées')}
function figCalReset(){FG.calDraft.z={};szKeys().forEach(k=>FG.calDraft.z[k]=autoZone(k,FG.scanBox||{w:.62,d:.3}));figApplyDraft()}
function figOrient(ax,ok){const z0=zonesDoc();if(!ok&&z0.at&&Object.keys(z0.z||{}).length){pconfirm('Pivoter le scan remet les zones en placement automatique. Continuer ?','Pivoter',()=>{figOrient(ax,true);render(true)});return}const zd=clone(z0);zd.orient=zd.orient||{rx:0,ry:0};zd.orient[ax]=((zd.orient[ax]||0)+1)%4;zd.z={};put('pset','zones',{...zd,glb:FG.scanId,at:Date.now()});if(FG.calDraft){FG.calDraft.orient=zd.orient;FG.calDraft.z={}}
 const id=FG.scanId;FG.scan&&FG.scene.remove(FG.scan);FG.scan=null;figLoadScan(id,true).then(()=>{if(FG.cal)figCalStart()})}

/* ---------- repli 2D (SVG) ---------- */
function figSVG(view,heat,sel){const cfg=figCfg(),hv=heat?muscleSets(7):null,P=silParts(cfg).map(p=>view==='back'?[p[0],-p[1],p[2],-p[3],p[4],p[5],p[6],-p[7],p[8]]:p).sort((a,b)=>a[3]-b[3]);
 const X=x=>(x+.42)*260,Y=y=>(1.86-y)*260;
 const fill=(z,k)=>k==='h'?cfg.hc:k==='l'?'#a8505a':k==='c'?'#d64550':MU[z]?(hv?heatCol(hv[z]||0):shadeHex(cfg.skin,-12)):hv?'#c7cbd3':cfg.skin;
 return`<svg class="fig2d" viewBox="0 0 218 484" role="img" aria-label="Silhouette ${view==='back'?'de dos':'de face'}">${P.map(([z,x,y,zz,rx,ry,rz,rot,k])=>`<ellipse ${z&&k!=='h'?`data-a="pzone" data-z="${z}" class="z${sel&&(z===sel||(SZ_GROUP[sel]||[]).includes(z))?' on':''}"`:''} cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" rx="${(rx*260).toFixed(1)}" ry="${(ry*260).toFixed(1)}" transform="rotate(${(-rot*57.3).toFixed(1)} ${X(x).toFixed(1)} ${Y(y).toFixed(1)})" fill="${fill(z,k)}"/>`).join('')}</svg>`}
function shadeHex(h,d){const n=parseInt(h.slice(1),16),f=c=>Math.max(0,Math.min(255,c+d));return'#'+[f(n>>16),f(n>>8&255),f(n&255)].map(x=>x.toString(16).padStart(2,'0')).join('')}
