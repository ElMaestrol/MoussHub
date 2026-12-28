/* ================= Développement perso : vues et logique ================= */
const PD=(window.MH_PERSO&&window.MH_PERSO.persoDefaults)||{};
const DOW=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'],DOWL=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
function pm(){return{mode:'avatar',goal:{cours:2,travail:3},cardio:90,budget:0,chrono:false,cardioRem:true,slots:PD.slots||[],skip:[],wk:{},prog:'tpl-fb2',rest:90,...(S.pset.main||{})}}
function putMain(o){put('pset','main',{...clone(S.pset.main),...o})}
const today=()=>dkey(new Date());
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isNaN(n)?null:n};
const kgF=n=>n==null?'–':(Math.round(n*100)/100).toString().replace('.',',');
const dFr=k=>k?fmtD(parseD(k),{weekday:'short',day:'numeric',month:'short'}):'';
const mondayOf=d=>{const m=sod(d);m.setDate(m.getDate()-((m.getDay()+6)%7));return m};
const wkKey=d=>dkey(mondayOf(d));
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const list=c=>Object.entries(S[c]||{}).map(([id,v])=>({id,...v}));
const ytUrl=n=>'https://www.youtube.com/results?search_query='+encodeURIComponent(n+' technique exécution musculation');
const pNotice=t=>`<p class="mut" style="font-size:14px;margin:6px 0">${t}</p>`;

/* ---------- suppression avec « Annuler » ---------- */
let undoT=null;
function pdel(col,id,label){const old=S[col][id];if(old===undefined)return;del(col,id);const prev=document.querySelector('.utoast');if(prev)prev.remove();
 const b=document.createElement('div');b.className='utoast';b.innerHTML=`<span>${esc(label||'Supprimé')}</span><button class="btn s">Annuler</button>`;document.body.append(b);
 b.querySelector('button').onclick=()=>{put(col,id,old);b.remove();toast('Rétabli')};clearTimeout(undoT);undoT=setTimeout(()=>b.remove(),8000)}
function pconfirm(msg,okLab,fn){const ov=document.getElementById('ov');ov.innerHTML=`<div class="ov" data-a="close"><div class="md-box" style="max-width:420px"><h2 style="margin-bottom:8px">${esc(msg)}</h2><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn g" data-a="close">Annuler</button><button class="btn" id="pcok" style="background:var(--bad)">${esc(okLab)}</button></div></div></div>`;
 ov.querySelector('#pcok').onclick=()=>{ov.innerHTML='';fn()}}

/* ---------- exercices (intégrés + mes ajouts / modifications / masqués) ---------- */
function exoList(all){const o=S.pexo||{};const b=EXOS.map(e=>({...e,...(o[e.id]||{}),builtin:true}));const c=Object.entries(o).filter(([,v])=>v.custom).map(([id,v])=>({id,m:[],s:[],st:[],er:[],va:[],eq:'C',inc:2.5,...v}));
 return b.concat(c).filter(e=>all||!e.hide).sort((a,b)=>a.n.localeCompare(b.n,'fr'))}
// exercices d'un muscle : ceux dont c'est le muscle principal d'abord, les exercices au poids du corps « généraux » ensuite
const exoFor=z=>exoList().map((e,i)=>({e,i})).filter(x=>x.e.m.includes(z)).sort((a,b)=>a.e.m.indexOf(z)-b.e.m.indexOf(z)||a.i-b.i).map(x=>x.e);
const exoById=id=>exoList(true).find(e=>e.id===id);
const exoName=id=>exoById(id)?.n||'Exercice supprimé';
/* ---------- séances ---------- */
const sessions=()=>list('pws').filter(w=>w.st==='done').sort((a,b)=>b.start-a.start);
const liveSess=()=>list('pws').find(w=>w.st==='live');
const okSets=it=>(it.sets||[]).filter(x=>x.ok);
const e1rm=(kg,r)=>!kg||!r?0:r===1?kg:kg*(1+r/30);
function lastFor(exId,before){for(const w of sessions()){if(before&&w.start>=before)continue;const it=(w.items||[]).find(x=>x.e===exId);if(it&&okSets(it).length)return{w,it}}return null}
function suggest(exId,tr){const L=lastFor(exId,liveSess()?.start);if(!L)return null;const ex=exoById(exId),sets=okSets(L.it),top=Math.max(...sets.map(x=>+x.kg||0));
 const [lo,hi]=String(tr||'').match(/\d+/g)?.map(Number)||[8,12];const hiR=hi||lo||10;const topSets=sets.filter(x=>(+x.kg||0)===top);
 const allHit=topSets.length&&topSets.every(x=>+x.r>=hiR)&&topSets.every(x=>!x.rpe||+x.rpe<=9);const inc=ex?.inc||2.5;
 const desc=`${sets.length}×${Math.round(sets.reduce((a,x)=>a+(+x.r||0),0)/sets.length)}${top?' à '+kgF(top)+' kg':''}`;
 if(!top)return{desc,kg:0,r:Math.max(...sets.map(x=>+x.r||0))+1,txt:`la dernière fois ${desc} → essaie une répétition de plus`};
 if(allHit&&inc)return{desc,kg:top+inc,r:lo||hiR,txt:`la dernière fois ${desc} → essaie ${kgF(top+inc)} kg`};
 return{desc,kg:top,r:Math.min(hiR,Math.max(...topSets.map(x=>+x.r||0))+1),txt:`la dernière fois ${desc} → garde ${kgF(top)} kg et vise une répétition de plus`}}
function records(exId){let best=null,maxKg=null,maxR=null;sessions().forEach(w=>(w.items||[]).filter(x=>x.e===exId).forEach(it=>okSets(it).forEach(s=>{const kg=+s.kg||0,r=+s.r||0,e=e1rm(kg,r);
 if(!best||e>best.v)best={v:e,kg,r,d:w.start};if(!maxKg||kg>maxKg.kg||(kg===maxKg.kg&&r>maxKg.r))maxKg={kg,r,d:w.start};if(!maxR||r>maxR.r)maxR={r,kg,d:w.start}})));return{best,maxKg,maxR}}
function muscleSets(days,from){const t0=(from||Date.now())-days*864e5,t1=from||Date.now()+1,out={};list('pws').forEach(w=>{if(w.start<t0||w.start>t1)return;(w.items||[]).forEach(it=>{const ex=exoById(it.e);if(!ex)return;const n=okSets(it).length;if(!n)return;ex.m.forEach(m=>out[m]=(out[m]||0)+n);ex.s.forEach(m=>out[m]=(out[m]||0)+n*.5)})});return out}
function weekType(d){const m=mondayOf(d||new Date()),k=dkey(m),o=pm().wk[k];if(o)return{t:o,auto:false};
 if(!agendaAll.length)return{t:'cours',auto:true,unk:true};let n=0;for(let i=0;i<5;i++)if(classDays.has(dkey(addDays(m,i))))n++;return{t:n>=2?'cours':'travail',auto:true}}
function weekCount(col,d){const m=mondayOf(d||new Date()).getTime(),e=m+7*864e5;return col==='pws'?sessions().filter(w=>w.start>=m&&w.start<e).length:list(col).filter(x=>{const t=parseD(x.d)?.getTime();return t>=m&&t<e})}
function cardioWeek(d){return weekCount('pcardio',d).reduce((a,x)=>a+(+x.dur||0),0)}
function cardioDue(){const n=new Date(),dow=n.getDay(),g=+pm().cardio||0;if(!g||!pm().cardioRem)return null;const m=cardioWeek();if((dow>=3||dow===0)&&m<g*.5)return`Pense au cardio : ${m} min sur ${g} cette semaine.`;return null}

/* ---------- créneaux (planning) ---------- */
const SLOT_K={mma:'MMA',boxe:'Boxe',salle:'Salle',cardio:'Cardio'};
function persoBusy(k){const d=parseD(k),dow=d.getDay(),st=pm(),out=[];
 (st.slots||[]).forEach(s=>{if(+s.dow!==dow||(st.skip||[]).includes(k+'|'+s.id))return;const a=toMin(s.s),b=toMin(s.e);if(a==null||b==null)return;out.push({id:'s:'+s.id,s:a,e:b,t:(s.lab||SLOT_K[s.kind]||'Sport'),sub:'habituel',kind:s.kind})});
 list('pplan').forEach(p=>{if(p.d!==k)return;const a=toMin(p.s),b=toMin(p.e);if(a==null||b==null)return;out.push({id:'p:'+p.id,s:a,e:b,t:p.t||SLOT_K[p.kind]||'Sport',sub:'prévu',kind:p.kind,done:p.done})});
 return out.sort((x,y)=>x.s-y.s)}
const slotLab=s=>`${s.lab||SLOT_K[s.kind]||'Sport'} ${DOWL[s.dow]} ${String(s.s).replace(':','h')}–${String(s.e).replace(':','h')}`;

/* ---------- vue principale : la figurine en plein écran, les rubriques autour ---------- */
const PT=[['salle','Salle'],['boxe','Boxe / MMA'],['cardio','Cardio'],['skin','Skincare'],['diction','Diction'],['achats','Achats'],['habits','Habitudes']];
const ZONE_TAB={face:'skin',mouth:'diction',coeur:'cardio',head:'habits',fists:'boxe'};
const PTI={salle:'<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',boxe:'<path d="M7 11V7a4 4 0 0 1 4-4h2a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5H9a2 2 0 0 1-2-2zM7 11h5M8 18v3h8v-3"/>',cardio:'<path d="M3 12h4l2-5 3 10 2-5h7"/>',skin:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',diction:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',achats:'<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',habits:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',troph:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>'};
const PTC={salle:'#10a594',boxe:'#e5484d',cardio:'#f08a00',skin:'#e8559b',diction:'#8b5cf6',achats:'#0ea5e9',habits:'#1fae7a',troph:'#c99400'};
const pico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${PTI[k]||''}</svg>`;
function tileInfo(k){const st=pm();
 switch(k){case'salle':{const wt=weekType(),g=+st.goal[wt.t]||0,n=weekCount('pws');return[`${n}/${g}`,'séances cette semaine',g?n/g:0]}
  case'boxe':{const nc=nextComp();if(nc)return['J-'+dayDiff(parseD(nc.d)),esc(nc.org||'compétition'),0];const n=list('pfight').filter(f=>dayDiff(parseD(f.d))>-30).length;return[String(n),'séances sur 30 j',0]}
  case'cardio':{const g=+st.cardio||0,m=cardioWeek();return[`${m}`,`/ ${g} min cette semaine`,g?m/g:0]}
  case'skin':{const r=routineToday(),s=routineStreak();return[`${r.m.done+r.s.done}/${r.m.n+r.s.n}`,s?`routine · série ${s} j`:'routine du jour',(r.m.n+r.s.n)?(r.m.done+r.s.done)/(r.m.n+r.s.n):0]}
  case'diction':{const s=dictStreak();return[s?s+' j':'–',s?'de série':'pas encore aujourd\'hui',0]}
  case'achats':{const n=list('pwish').filter(x=>x.st!=='achete').length;return[String(n),n>1?'envies en attente':'envie en attente',0]}
  case'habits':{const h=habToday(),d=h.filter(x=>x.done).length;return[`${d}/${h.length}`,'faites aujourd\'hui',h.length?d/h.length:0]}
  case'troph':{const T=trophies();return[`${T.filter(t=>t.ok).length}/${T.length}`,'trophées',0]}}return['','',0]}
const RUB_ICO='<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>';
/* rubriques regroupées derrière un seul bouton dans le coin de la scène */
function tilesHTML(tab){const cur=tab?(tab==='troph'?'Trophées':(PT.find(([k])=>k===tab)||[])[1]):'';
 return`<div class="prub ${ui.prub?'open':''}" id="prub"><button class="prubbtn" data-a="prub" aria-expanded="${!!ui.prub}" aria-controls="prub-list"><i>${RUB_ICO}</i><b>Rubriques</b>${cur?`<small style="--tc:${PTC[tab]}">${esc(cur)}</small>`:''}<span class="chev" aria-hidden="true">▾</span></button>
 <div class="ptiles" id="prub-list" role="navigation" aria-label="Rubriques" ${ui.prub?'':'hidden'}>${[...PT,['troph','Trophées']].map(([k,n])=>{const[v,l,p]=tileInfo(k);return`<button class="ptile ${tab===k?'on':''}" data-a="ptab" data-v="${k}" style="--tc:${PTC[k]}" aria-pressed="${tab===k}"><i>${pico(k)}</i><span><b>${esc(n)}</b><small><em>${v}</em> ${l}</small></span>${p?`<u style="--p:${Math.min(1,p)}"></u>`:''}</button>`}).join('')}</div></div>`}
function weekPerso(){const mon=sod(mondayOf(new Date())),m0=mon.getTime(),mk=dkey(mon),P=pm();
 const ws=weekCount('pws'),bx=list('pfight').filter(f=>f.d&&f.d>=mk).length,
  cm=list('pcardio').filter(c=>c.d&&c.d>=mk).reduce((a,c)=>a+(+c.dur||0),0),gs=+(P.goal||{})[weekType().t]||3,cg=+P.cardio||90;
 const H=habs().map(h=>habRate(h)).filter(v=>v!=null),hr=H.length?Math.round(H.reduce((a,b)=>a+b,0)/H.length):null;
 const nc=list('pcomp').filter(c=>c.d&&dayDiff(parseD(c.d))>=0).sort((a,b)=>a.d.localeCompare(b.d))[0];
 const row=(l,v,g,c)=>`<div class="wkr"><span>${l}</span><span class="wkb"><i style="width:${Math.min(100,g?v/g*100:0)}%;background:${c}"></i></span><b>${v}${g?'/'+g:''}</b></div>`;
 return`<section class="pcard pweek"><div class="row" style="justify-content:space-between"><h3>Cette semaine</h3><small>${esc(fmtD(mon,{day:'numeric',month:'short'}))} →</small></div>
 ${row('Salle',ws,gs,'#e0662f')}${row('Boxe / MMA',bx,Math.max(2,(P.slots||[]).length),'#d23c3c')}${row('Cardio',cm,cg,'#1f9e74').replace(/<b>(\d+)\/(\d+)<\/b>/,'<b>$1/$2 min</b>')}
 <div class="wkf"><span>Habitudes <b>${hr==null?'–':hr+' %'}</b></span>${nc?`<span>🥊 ${esc(nc.n||nc.name||'Compétition')} · <b>J-${dayDiff(parseD(nc.d))}</b></span>`:''}</div></section>`}
function todayHTML(){const Q=questsToday(),nq=Q.filter(q=>q.done).length;
 return`<section class="pcard ptoday"><div class="row" style="justify-content:space-between"><h3>Aujourd'hui</h3><small class="${nq===Q.length&&Q.length?'okc':''}">${nq}/${Q.length}</small></div>
 ${Q.length?Q.map(q=>`<button class="qrow ${q.done?'on':''}" ${q.tab?`data-a="ptab" data-v="${q.tab}"`:q.act?`data-a="${q.act}"`:''}><i>${q.done?'✓':''}</i><span><b>${esc(q.t)}</b>${q.sub?`<small>${esc(q.sub)}</small>`:''}</span></button>`).join(''):'<p class="mut" style="font-size:14px;margin:6px 0 0">Rien de prévu. Profite !</p>'}</section>`}
function vPerso(r){if(r==='p-live')return vLive();if(r==='p-reglages')return vPReglages();if(r.startsWith('p-exo-'))return vExo(r.slice(6));if(r.startsWith('p-mu-'))return vMuscle(r.slice(5));if(r.startsWith('p-prog-'))return vProg(r.slice(7));if(r.startsWith('p-ws-'))return vWs(r.slice(5));
 const tab=ui.ptab||'',lv=liveSess(),cd=cardioDue(),TB={salle:tabSalle,boxe:tabBoxe,cardio:tabCardio,skin:tabSkin,diction:tabDiction,achats:tabAchats,habits:tabHabits,troph:trophyPanel};
 const ban=`${lv?`<a href="#p-live" class="pbanner" style="text-decoration:none"><b>Séance en cours</b><span>${esc(liveTitle(lv))} · depuis ${hm(new Date(lv.start))}</span><span class="btn s">Reprendre</span></a>`:''}${cd?`<button class="pbanner warn" data-a="ptab" data-v="cardio"><b>${esc(cd)}</b></button>`:''}`;
 return`<div class="pstudio ${tab?'open':''} ${ui.pzone?'zsel':''}" id="pstudio">
 ${figCard()}
 ${tilesHTML(tab)}
 <div class="pright">${ban}${todayHTML()}${weekPerso()}</div>
 <aside class="pdrawer" id="ptabs" ${tab?'':'hidden'}>${tab?`<div class="pdhead" style="--tc:${PTC[tab]}"><i>${pico(tab)}</i><h2>${esc(tab==='troph'?'Trophées':PT.find(([k])=>k===tab)[1])}</h2><button class="pclose" data-a="ptab" data-v="" aria-label="Fermer la rubrique">✕</button></div><div id="ptab">${(TB[tab]||tabSalle)()}</div>`:''}</aside>
 </div>`}

/* ---------- la scène de la figurine ---------- */
const use3D=()=>!ui.p2d&&hasWebGL()&&!FG.lost;
const curMode=()=>{const m=ui.fmode||pm().mode||'avatar';return m==='scan'?'scan':'avatar'};
const POSE_BTN=[['repos','Repos'],['salut','Salut'],['flex','Flex'],['garde','Garde'],['respire','Respirer']];
function figCard(){const st=pm(),scan=curMode()==='scan',g3=use3D()&&FG.ok,cal=FG.cal&&scan&&g3,sky=ui.skyOv||skyNow();
 return`<section class="pstage figc ${g3?'':'d2'}" id="fig-host" data-sky="${sky}">
  <i class="lamp" data-a="psky" aria-hidden="true"></i>
  ${g3?'<div id="fig-msg" class="figmsg" hidden></div>':(!scan||!st.glb?figSVG(ui.f2v||'front',ui.pheat,ui.pzone):'')}
  <header class="phead"><div><h1>Perso</h1><small>${esc(heroLine())}</small></div>
   <div class="row" style="gap:6px">${st.glb?`<div class="seg mini" role="group" aria-label="Figurine"><button class="${!scan?'on':''}" data-a="pfmode" data-v="avatar">Avatar</button><button class="${scan?'on':''}" data-a="pfmode" data-v="scan">Mon scan</button></div>`:''}${!scan?`<button class="fbtn ${ui.pheat?'on':''}" data-a="pheat" title="Carte de chaleur : séries des 7 derniers jours">Chaleur</button>`:''}${scan&&g3&&FG.scan?`<button class="fbtn" data-a="pcal">${cal?'Fermer':'Calibrer'}</button>`:''}${g3&&!cal?`<button class="fbtn" data-a="pfview" data-v="flip" title="Voir l'autre côté">Retourner</button>`:''}${!g3?`<button class="fbtn" data-a="pf2v" data-v="${ui.f2v==='back'?'front':'back'}">${ui.f2v==='back'?'Face':'Dos'}</button>`:''}<a href="#p-reglages" class="fbtn" aria-label="Réglages" title="Réglages"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></a></div></header>
  ${g3?`<div class="figzoom"><button class="fbtn" data-a="pzoom" data-v="in" aria-label="Zoomer">+</button><button class="fbtn" data-a="pzoom" data-v="out" aria-label="Dézoomer">−</button><button class="fbtn" data-a="pfview" data-v="reset" aria-label="Recentrer">⟲</button></div>
  <div id="fig-bub" class="figbub" hidden></div>
  <div id="fig-breath" class="figbreath" hidden><i></i><b>Inspire…</b><small></small></div>`:''}
  ${g3&&!scan?`<div class="figact" role="group" aria-label="Poses">${POSE_BTN.map(([k,n])=>`<button data-a="pact" data-v="${k}" class="${(AV.act?.k||'')===k||(k==='repos'&&!AV.act)?'on':''}">${n}</button>`).join('')}</div>`:''}
  <div class="pzbox ${ui.pzone||cal?'on':''}">${cal?calPanel():`<div id="pzone">${zonePanel()}</div>`}</div>
  ${ui.pheat&&!scan?`<div class="heatleg"><small>Séries sur 7 jours :</small>${HEAT.map(([,c,l])=>`<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>`:''}
  ${scan&&!st.glb?`<div class="pnote">Aucun scan choisi.</div>`:''}
  ${FG.err&&scan?`<div class="pnote">${esc(FG.err)} <button class="btn x s" data-a="pscanretry">Réessayer</button></div>`:''}
  ${!scan&&AV.missing&&g3?`<div class="pnote">Figurine introuvable : ajoute le fichier « ${esc(AV_NAME)} » dans ton dossier Drive MoussHub. Silhouette simple en attendant.</div>`:''}
  ${!scan&&AV.err&&g3?`<div class="pnote">${esc(AV.err)} <button class="btn x s" data-a="pavretry">Réessayer</button></div>`:''}
  ${scan&&!g3&&st.glb?`<div class="pnote">${use3D()?'Chargement du moteur 3D…':'La 3D n\'est pas disponible sur cet appareil.'}</div>`:''}
  ${FG.libErr?`<div class="pnote">Le moteur 3D n'a pas pu être chargé (réseau). Silhouette 2D affichée.</div>`:''}
 </section>`}
function calPanel(){const d=FG.calDraft||{z:{}},k=FG.calKey,v=d.z[k]||{x:0,y:1,z:0,sx:.1,sy:.1,sz:.1},nm=x=>{const def=szDef(x),n={face:'Visage',mouth:'Bouche',head:'Tête',neck:'Cou',coeur:'Cœur',pecs:'Pectoral',shoulders:'Épaule',abs:'Abdos',back:'Dos',arms:'Bras',fists:'Poing',glutes:'Fessiers',thighs:'Cuisse',calves:'Mollet'}[def[0]];return n+(x.endsWith('_l')?' G':x.endsWith('_r')?' D':'')};
 const sl=(id,lab,val,min,max,step)=>`<label class="csl">${lab}<input type="range" id="${id}" data-cal="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
 return`<div class="calp"><p style="margin:6px 0 8px;font-size:14px"><b>Calibration.</b> Choisis une zone puis <b>touche ton scan</b> à l'endroit voulu. Ajuste ensuite la taille.</p>
 <div class="chips" style="gap:6px">${szKeys().map(x=>`<button class="chip s ${x===k?'on':''}" data-a="pcalk" data-v="${x}">${esc(nm(x))}</button>`).join('')}</div>
 <div class="calg">${sl('c-sx','Largeur',v.sx,.02,.4,.005)}${sl('c-sy','Hauteur',v.sy,.01,.5,.005)}${sl('c-sz','Profondeur',v.sz,.01,.3,.005)}${sl('c-z','Avant / arrière',v.z,-.4,.4,.005)}${sl('c-y','Haut / bas',v.y,0,1.9,.005)}${sl('c-x','Gauche / droite',v.x,-.6,.6,.005)}</div>
 <label class="row" style="gap:8px;margin:8px 0"><input type="checkbox" data-cal="sym" ${FG.calSym!==false?'checked':''} style="width:22px;min-height:22px">Symétrie gauche / droite</label>
 <div class="row"><button class="btn g s" data-a="porient" data-v="ry">Pivoter de 90°</button><button class="btn g s" data-a="porient" data-v="rx">Redresser (90°)</button><button class="btn x s" data-a="pcalreset">Placement auto</button><span style="flex:1"></span><button class="btn g s" data-a="pcal">Annuler</button><button class="btn s" data-a="pcalsave">Enregistrer</button></div></div>`}

/* ---------- panneau de la zone touchée ---------- */
function zonePanel(){const z=ui.pzone;if(!z)return`<p class="pzhint">${FG.ok&&use3D()?(IS_MOB?'Touche un muscle pour ses exercices':'Fais-le tourner · touche un muscle · double-touche pour zoomer'):'Touche une zone pour voir ses exercices'}</p>`;
 return`<button class="pzx" data-a="pzone" data-z="" aria-label="Fermer">✕</button>`+zoneBody(z)}
function zoneBody(z){
 if(SZ_GROUP[z])return`<div class="pz"><b>${esc(SZ_NAMES[z])}</b><div class="chips" style="margin-top:8px">${SZ_GROUP[z].map(m=>`<button class="chip" data-a="pzone" data-z="${m}">${esc(MU[m])}</button>`).join('')}</div></div>`;
 if(ZONE_TAB[z]){const t=ZONE_TAB[z],sum={skin:()=>{const r=routineToday();return`Routine : matin ${r.m.done}/${r.m.n}, soir ${r.s.done}/${r.s.n}`},diction:()=>`${dictStreak()?'Série : '+dictStreak()+' j':'Pas encore de séance'}`,cardio:()=>`${cardioWeek()} / ${pm().cardio} min cette semaine`,habits:()=>{const h=habToday();return`${h.filter(x=>x.done).length}/${h.length} habitudes faites aujourd'hui`},boxe:()=>{const n=nextComp();return n?`Prochaine compétition dans ${dayDiff(parseD(n.d))} j`:'Séances et compétitions'}}[t]();
  return`<div class="pz"><b>${esc(ZN[z])}</b><small>${esc(sum)}</small><button class="btn s" data-a="ptab" data-v="${t}">Ouvrir</button></div>`}
 if(!MU[z])return'';const ex=exoFor(z).slice(0,6),ws=sessions().filter(w=>(w.items||[]).some(it=>exoById(it.e)?.m.includes(z)&&okSets(it).length)).slice(0,3),ms=muscleSets(7)[z]||0;
 const rec=exoList().filter(e=>e.m.includes(z)).map(e=>({e,r:records(e.id).best})).filter(x=>x.r&&x.r.v).sort((a,b)=>b.r.v-a.r.v).slice(0,3);
 return`<div class="pz"><div class="row" style="justify-content:space-between"><b>${esc(MU[z])}</b><small>${kgF(ms)} série${ms>1?'s':''} sur 7 jours</small></div>
 <div class="pzg"><div><small class="mut">Exercices</small>${ex.map(e=>`<a href="#p-exo-${esc(e.id)}">${esc(e.n)}</a>`).join('')}</div>
 <div><small class="mut">Dernières séances</small>${ws.map(w=>`<a href="#p-ws-${esc(w.id)}">${esc(fmtD(new Date(w.start)))} · ${esc(liveTitle(w))}</a>`).join('')||'<span class="mut">aucune</span>'}</div>
 <div><small class="mut">Records (1RM estimé)</small>${rec.map(x=>`<a href="#p-exo-${esc(x.e.id)}">${esc(x.e.n)} · ${kgF(Math.round(x.r.v))} kg</a>`).join('')||'<span class="mut">aucun</span>'}</div></div>
 <a class="btn g s" href="#p-mu-${z}" style="text-decoration:none;margin-top:8px">Fiche complète</a></div>`}
function zoneSync(){const el=document.getElementById('pzone');if(el)el.innerHTML=zonePanel();document.querySelector('.pzbox')?.classList.toggle('on',!!ui.pzone);document.getElementById('pstudio')?.classList.toggle('zsel',!!ui.pzone);return!!el}
function persoZone(z){ui.pzone=z;if(!zoneSync()&&!FG.ok)render(true)}

/* ---------- mini-figurine de l'Accueil ----------
   Le même rendu 3D que dans Perso, en petite maquette : on la fait pivoter un peu, elle bouge de temps en temps,
   et un appui ouvre Perso. Chargée quand le navigateur est libre, pour ne pas ralentir l'ouverture de l'appli. */
function homeFigHTML(){if(!use3D())return'';return`<div class="hfig${AV.ready&&FG.ok?' on':''}" id="hfig" role="link" tabindex="0" title="Ma figurine · ouvrir Perso" aria-label="Ma figurine : ouvrir Développement perso"
 onclick="if(!event.target.closest('canvas'))location.hash='#perso'" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();location.hash='#perso'}"><div class="hfig-host" id="hfig-host"></div></div>`}
function homeFigMount(){const host=document.getElementById('hfig-host');if(!host||!use3D())return;
 const go=()=>{if(route()!=='accueil'||!document.getElementById('hfig-host'))return;
  if(!FG.ok){if(FG.libErr||FG.booting)return;FG.booting=true;figLib().then(()=>{FG.booting=false;try{if(figInit()){FG.mode='avatar';homeFigMount()}}catch(e){console.warn('fig',e)}},e=>{console.warn('lib3d',e);FG.booting=false;FG.libErr=true});return}
  const h=document.getElementById('hfig-host');if(!h)return;figMini(true);figMount(h);FG.mode=FG.mode==='scan'?'avatar':FG.mode||'avatar';
  if(!AV.ready&&!AV.loading&&!AV.missing&&!AV.err)avLoad();else if(AV.ready){avLoop();figShowScan()}
  document.getElementById('hfig')?.classList.toggle('on',!!AV.ready);homeIdle()};
 if(FG.ok)go();else if(!FG.hwait){FG.hwait=1;const w=()=>{FG.hwait=0;go()};window.requestIdleCallback?requestIdleCallback(()=>setTimeout(w,600),{timeout:3000}):setTimeout(w,1800)}}
// petits gestes au hasard, de temps en temps
function homeIdle(){clearTimeout(FG.miniT);FG.miniT=setTimeout(()=>{if(!FG.mini||route()!=='accueil')return;
 if(AV.ready&&FG.vis&&!document.hidden&&!AV.act){const r=Math.random(),back=ms=>setTimeout(()=>{if(FG.mini&&AV.stance!=='repos')avStance('repos',true)},ms);
  if(r<.34)avDo('salut',{quiet:true});else if(r<.58){avStance('garde',true);back(2800)}else if(r<.76){avStance('flex',true);back(2300)}else if(r<.9)avDo('hoche',{quiet:true});else avDo('rire',{quiet:true})}
 homeIdle()},8000+Math.random()*9000)}

/* ---------- après chaque rendu ---------- */
function persoAfter(r){if(r==='accueil')homeFigMount();if(r==='perso'){const host=document.getElementById('fig-host');if(host){
  if(use3D()){if(FG.ok){figMini(false);figMount(host);if(FG.msg)figMsg(FG.msg,FG.pct);const st=pm(),mode=curMode();if(FG.mode!==mode)figSetMode(mode);
    if(mode==='scan'&&st.glb&&(FG.scanId!==st.glb||!FG.scan)&&!FG.loading&&!FG.err)figLoadScan(st.glb);
    if(mode!=='scan'&&!AV.ready&&!AV.loading&&!AV.missing&&!AV.err)avLoad();
    if(FG.heat!==!!ui.pheat){FG.heat=!!ui.pheat;figPaint()}if(AV.ready)avLoop()}
   else if(!FG.libErr&&!FG.booting){FG.booting=true;figLib().then(()=>{FG.booting=false;try{if(figInit()){FG.mode=curMode();if(FG.mode!=='scan')avLoad()}else FG.lost=true}catch(e){console.warn('fig',e)}render(true)},e=>{console.warn('lib3d',e);FG.libErr=true;FG.booting=false;ui.p2d=true;render(true)})}}}
  persoMig();checkRewards();nightEgg()}
 if(r==='p-live'||r==='perso')persoTick();
 document.querySelectorAll('audio[data-rec]').forEach(a=>{if(a.src)return;idbGet('rec',a.dataset.rec).then(x=>{if(x&&x.blob)a.src=URL.createObjectURL(x.blob)})})}

/* ================= SALLE ================= */
const SUBS=[['jour','Aujourd\'hui'],['lib','Exercices'],['progs','Programmes'],['suivi','Suivi'],['corps','Corps']];
function allProgs(){return PROG_TPL.map(p=>({...p,tpl:true})).concat(list('pprog').sort((a,b)=>(a.at||0)-(b.at||0)))}
const progById=id=>allProgs().find(p=>p.id===id);
function nextDay(p){if(!p)return 0;const last=sessions().find(w=>w.prog===p.id);return last?((+last.day||0)+1)%p.days.length:0}
function tabSalle(){const s=ui.psub||'jour';return`<div class="seg" role="group" style="margin:12px 0">${SUBS.map(([k,n])=>`<button class="${s===k?'on':''}" data-a="psub" data-v="${k}">${n}</button>`).join('')}</div>`+({jour:salleJour,lib:salleLib,progs:salleProgs,suivi:salleSuivi,corps:salleCorps}[s]||salleJour)()}
function salleJour(){const st=pm(),wt=weekType(),goal=+st.goal[wt.t]||0,nw=weekCount('pws'),p=progById(st.prog),nd=nextDay(p),lv=liveSess(),tk=today(),pl=persoBusy(tk).filter(x=>x.kind==='salle');
 const last=sessions()[0];
 return`<div class="grid pgrid">
 <section class="card"><h2>Cette semaine</h2><p style="margin:0 0 8px">Semaine de <b>${wt.t}</b>${wt.auto?` <small class="mut">(${wt.unk?'agenda pas encore chargé':'détectée avec ton agenda CY Tech'})</small>`:' <small class="mut">(choisie)</small>'} : objectif <b>${goal} séance${goal>1?'s':''}</b>.</p>
  <div class="bar" style="height:14px"><i style="width:${goal?Math.min(100,nw/goal*100):0}%;background:var(--ok)"></i></div><p style="margin:6px 0 10px"><b>${nw}</b> faite${nw>1?'s':''}${nw>=goal&&goal?' · objectif atteint ✓':''}</p>
  <div class="row"><small>Type de semaine :</small><select data-pwk="${wkKey(new Date())}" aria-label="Type de semaine"><option value="">Auto</option><option value="cours" ${!wt.auto&&wt.t==='cours'?'selected':''}>Cours</option><option value="travail" ${!wt.auto&&wt.t==='travail'?'selected':''}>Travail</option></select></div></section>
 <section class="card"><h2>Démarrer</h2>${lv?`<a href="#p-live" class="btn" style="text-decoration:none;display:block;text-align:center">Reprendre la séance en cours</a>`:`
  ${p?`<p style="margin:0 0 8px">Programme : <b>${esc(p.n)}</b><br><small>Prochaine séance : ${esc(p.days[nd]?.n||'')} · ${(p.days[nd]?.x||[]).length} exercices</small></p><button class="btn big" data-a="pstart" data-p="${esc(p.id)}" data-d="${nd}">Démarrer ${esc(p.days[nd]?.n||'')}</button>
   <div class="row" style="margin-top:8px">${p.days.map((d,i)=>i===nd?'':`<button class="btn g s" data-a="pstart" data-p="${esc(p.id)}" data-d="${i}">${esc(d.n)}</button>`).join('')}</div>`:''}
  <button class="btn g" data-a="pstart" data-p="" style="margin-top:10px;width:100%">Séance libre</button>`}
  ${pl.length?`<p style="margin:10px 0 0;font-size:14px">Prévu aujourd'hui : ${pl.map(x=>`${hhm(x.s)}–${hhm(x.e)}`).join(', ')}</p>`:''}</section>
 ${last?`<section class="card"><h2>Dernière séance</h2><a href="#p-ws-${esc(last.id)}" class="hist" style="text-decoration:none"><b>${esc(fmtD(new Date(last.start),{weekday:'long',day:'numeric',month:'long'}))}</b><span>${esc(liveTitle(last))} · ${fmtM(last.dur||0)} · ${(last.items||[]).reduce((a,it)=>a+okSets(it).length,0)} séries</span></a></section>`:''}
 </div>`}
function salleLib(){const q=ui.pq||'',mf=ui.pmf||'',ef=ui.peq||'',all=exoList(ui.phid);const L=all.filter(e=>(!mf||e.m.includes(mf)||e.s.includes(mf))&&(!ef||e.eq===ef));
 return`<div class="row" style="margin-bottom:10px"><input id="pexq" type="search" placeholder="Chercher un exercice…" value="${esc(q)}" style="flex:2 1 200px" aria-label="Chercher"><select data-pf="peq" aria-label="Matériel"><option value="">Tout matériel</option>${Object.entries(EQ).map(([k,n])=>`<option value="${k}" ${ef===k?'selected':''}>${n}</option>`).join('')}</select></div>
 <div class="chips" style="margin-bottom:10px"><button class="chip ${!mf?'on':''}" data-a="pmf" data-v="">Tous</button>${Object.entries(MU).map(([k,n])=>`<button class="chip ${mf===k?'on':''}" data-a="pmf" data-v="${k}">${n}</button>`).join('')}</div>
 <div class="exl2" id="pexl">${L.map(e=>`<a href="#p-exo-${esc(e.id)}" class="exr ${e.hide?'hid':''}" data-q="${esc(nrm(e.n+' '+e.m.map(m=>MU[m]).join(' ')))}"><b>${esc(e.n)}${e.custom?' <span class="tag">perso</span>':''}${e.hide?' <span class="tag">masqué</span>':''}</b><small>${esc(e.m.map(m=>MU[m]).join(', '))}${e.s.length?' · '+esc(e.s.map(m=>MU[m]).join(', ')):''} · ${EQ[e.eq]||''}</small></a>`).join('')||'<p class="mut">Aucun exercice.</p>'}</div>
 <div class="row" style="margin-top:10px"><small class="mut">${all.length} exercices</small><button class="btn x s" data-a="phid">${ui.phid?'Cacher les masqués':'Afficher les masqués'}</button></div>
 <details class="card" style="margin-top:14px"${ui.pexOpen?' open':''}><summary><b>Ajouter un exercice</b></summary>${exoForm(null)}</details>`}
function exoForm(e){const v=e||{n:'',m:[],s:[],eq:'M',inc:2.5,st:[],er:[],va:[]},id=e?.id||'';
 const mus=(name,sel)=>`<div class="mchk">${Object.entries(MU).map(([k,n])=>`<label><input type="checkbox" name="${name}" value="${k}" ${sel.includes(k)?'checked':''}>${n}</label>`).join('')}</div>`;
 return`<form class="form" data-f="ps-exo" data-id="${esc(id)}" style="margin-top:10px;grid-template-columns:minmax(0,1fr)"><label>Nom<input id="px-n" required value="${esc(v.n)}"></label>
 <label>Matériel<select id="px-eq">${Object.entries(EQ).map(([k,n])=>`<option value="${k}" ${v.eq===k?'selected':''}>${n}</option>`).join('')}</select></label>
 <label>Incrément de charge (kg)<input id="px-inc" type="number" step="0.25" min="0" value="${esc(v.inc??2.5)}"></label>
 <fieldset><legend>Muscles principaux</legend>${mus('px-m',v.m)}</fieldset><fieldset><legend>Muscles secondaires</legend>${mus('px-s',v.s)}</fieldset>
 <label>Étapes (une par ligne)<textarea id="px-st" rows="4">${esc(v.st.join('\n'))}</textarea></label><label>Erreurs fréquentes (une par ligne)<textarea id="px-er" rows="3">${esc(v.er.join('\n'))}</textarea></label><label>Variantes (une par ligne)<textarea id="px-va" rows="2">${esc(v.va.join('\n'))}</textarea></label>
 <button class="btn">${e?'Enregistrer':'Ajouter'}</button></form>`}
function vExo(id){const e=exoById(id);if(!e)return`<p class="mut">Exercice introuvable.</p><a href="#perso">← Perso</a>`;const rc=records(id),lv=liveSess(),hist=sessions().map(w=>({w,it:(w.items||[]).find(x=>x.e===id)})).filter(x=>x.it&&okSets(x.it).length);
 const pts=hist.map(({w,it})=>({x:w.start,y:Math.max(...okSets(it).map(s=>e1rm(+s.kg||0,+s.r||0)))})).reverse(),sg=suggest(id,'8-12');
 return`<a href="#perso" data-a="pback" data-v="lib" class="mut" style="text-decoration:none">← Exercices</a>
 <header class="shead" style="margin-top:10px"><h1 style="font-size:clamp(26px,4vw,36px)">${esc(e.n)}</h1><div class="pmcs" style="margin-top:8px">${e.m.map(m=>`<a class="pmc on2" href="#p-mu-${m}">${esc(MU[m])}</a>`).join('')}${e.s.map(m=>`<a class="pmc" href="#p-mu-${m}">${esc(MU[m])}</a>`).join('')}<span class="pmc">${esc(EQ[e.eq]||'')}</span></div>
 <div class="row" style="margin-top:12px"><a class="btn g s" href="${esc(ytUrl(e.n))}" target="_blank" rel="noopener">Voir une démo ↗</a>${lv?`<button class="btn s" data-a="paddex" data-v="${esc(id)}">Ajouter à la séance</button>`:''}<button class="btn x s" data-a="pexedit">${ui.pexEdit?'Fermer':'Modifier'}</button><button class="btn x s" data-a="pexhide" data-v="${esc(id)}">${e.hide?'Afficher':'Masquer'}</button>${e.custom?`<button class="btn x s" data-a="pexdel" data-v="${esc(id)}">Supprimer</button>`:''}</div></header>
 ${ui.pexEdit?`<section class="card" style="margin-bottom:16px">${exoForm(e)}${e.builtin&&S.pexo[id]&&!S.pexo[id].custom?`<button class="btn x s" data-a="pexreset" data-v="${esc(id)}">Revenir à la fiche d'origine</button>`:''}</section>`:''}
 <div class="grid pgrid"><section class="card"><h2>Exécution</h2><ol class="steps">${e.st.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
 ${e.er.length?`<h3 style="margin-top:14px">Erreurs fréquentes</h3><ul class="steps">${e.er.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${e.va.length?`<h3 style="margin-top:14px">Variantes</h3><ul class="steps">${e.va.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</section>
 <section class="card"><h2>Mes chiffres</h2>${rc.best?`<div class="prec"><div><small>1RM estimé</small><b>${kgF(Math.round(rc.best.v*10)/10)} kg</b><small>${kgF(rc.best.kg)} kg × ${rc.best.r}</small></div><div><small>Charge max</small><b>${kgF(rc.maxKg.kg)} kg</b><small>× ${rc.maxKg.r}</small></div><div><small>Reps max</small><b>${rc.maxR.r}</b><small>à ${kgF(rc.maxR.kg)} kg</small></div></div>
  ${sg?`<p class="sugg">💡 ${esc(sg.txt)}</p>`:''}${pts.length>1?lineChart(pts,'kg'):'<p class="mut" style="font-size:14px">La courbe apparaît après deux séances.</p>'}
  <div class="tbl">${hist.slice(0,10).map(({w,it})=>`<a href="#p-ws-${esc(w.id)}"><span>${esc(fmtD(new Date(w.start)))}</span><span>${okSets(it).map(s=>`${s.r}×${kgF(+s.kg||0)}`).join(' · ')}</span></a>`).join('')}</div>`:'<p class="mut">Pas encore de série enregistrée pour cet exercice.</p>'}</section></div>`}
function vMuscle(m){if(!MU[m])return`<p class="mut">Muscle introuvable.</p>`;const ex=exoFor(m),ex2=exoList().filter(e=>!e.m.includes(m)&&e.s.includes(m)),wk=[0,1,2,3].map(i=>muscleSets(7,Date.now()-i*7*864e5)[m]||0);
 const ws=sessions().filter(w=>(w.items||[]).some(it=>{const e=exoById(it.e);return e&&(e.m.includes(m)||e.s.includes(m))&&okSets(it).length})).slice(0,8);
 return`<a href="#perso" class="mut" style="text-decoration:none">← Perso</a><header class="shead" style="margin-top:10px"><h1>${esc(MU[m])}</h1><div class="mut">Séries par semaine (principal = 1, secondaire = ½) : ${wk.map((v,i)=>`<b style="color:var(--ink)">${kgF(v)}</b> ${['cette semaine','S-1','S-2','S-3'][i]}`).join(' · ')}</div></header>
 <div class="grid pgrid"><section class="card"><h2>Exercices principaux</h2>${ex.map(e=>{const r=records(e.id).best;return`<a class="exr" href="#p-exo-${esc(e.id)}"><b>${esc(e.n)}</b><small>${EQ[e.eq]}${r?` · record ${kgF(Math.round(r.v))} kg (1RM est.)`:''}</small></a>`}).join('')||'<p class="mut">Aucun.</p>'}
 ${ex2.length?`<h3 style="margin-top:12px">Le travaillent aussi</h3>${ex2.map(e=>`<a class="exr" href="#p-exo-${esc(e.id)}"><b>${esc(e.n)}</b></a>`).join('')}`:''}</section>
 <section class="card"><h2>Dernières séances</h2>${ws.map(w=>`<a class="hist" href="#p-ws-${esc(w.id)}" style="text-decoration:none"><b>${esc(fmtD(new Date(w.start)))}</b><span>${esc((w.items||[]).filter(it=>{const e=exoById(it.e);return e&&(e.m.includes(m)||e.s.includes(m))}).map(it=>exoName(it.e)+' '+okSets(it).length+'×').join(', '))}</span></a>`).join('')||'<p class="mut">Pas encore de séance.</p>'}</section></div>`}
function salleProgs(){const st=pm();return`<div class="grid pgrid">${allProgs().map(p=>`<section class="card ${st.prog===p.id?'pact':''}"><div class="row" style="justify-content:space-between"><h3>${esc(p.n)}</h3>${st.prog===p.id?'<span class="tag" style="background:var(--ok);color:#fff">actif</span>':''}</div><small class="mut">${esc(p.d||'')}</small>
 <ul class="steps" style="margin:8px 0">${p.days.map(d=>`<li><b>${esc(d.n)}</b> · ${d.x.map(x=>esc(exoName(x[0]))).join(', ')}</li>`).join('')}</ul>
 <div class="row">${st.prog!==p.id?`<button class="btn s" data-a="pprogact" data-v="${esc(p.id)}">Utiliser</button>`:''}<button class="btn g s" data-a="pprogcopy" data-v="${esc(p.id)}">${p.tpl?'Copier pour modifier':'Dupliquer'}</button>${!p.tpl?`<a class="btn g s" href="#p-prog-${esc(p.id)}" style="text-decoration:none">Modifier</a>`:''}</div></section>`).join('')}</div>
 <button class="btn g" data-a="pprognew" style="margin-top:14px">Nouveau programme vide</button>`}
function vProg(id){const p=S.pprog[id];if(!p)return`<p class="mut">Programme introuvable.</p><a href="#perso">← Perso</a>`;const ex=exoList();
 return`<a href="#perso" data-a="pback" data-v="progs" class="mut" style="text-decoration:none">← Programmes</a><h1 style="margin:10px 0 14px">${esc(p.n)}</h1>
 <form class="row" data-f="ps-progname" data-id="${esc(id)}" style="margin-bottom:14px"><input id="pp-n" value="${esc(p.n)}" aria-label="Nom du programme"><input id="pp-d" value="${esc(p.d||'')}" placeholder="Description" aria-label="Description"><button class="btn s">Renommer</button></form>
 ${(p.days||[]).map((d,i)=>`<section class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><h3>${esc(d.n)}</h3><button class="btn x s" data-a="pprogdelday" data-id="${esc(id)}" data-i="${i}">Retirer ce jour</button></div>
  ${d.x.map((x,j)=>`<div class="prow"><span>${esc(exoName(x[0]))}</span><small>${x[1]} × ${esc(x[2])} · repos ${x[3]} s</small><button class="btn x s" data-a="pprogmv" data-id="${esc(id)}" data-i="${i}" data-j="${j}" data-d="-1" aria-label="Monter" ${j?'':'disabled'}>↑</button><button class="btn x s" data-a="pprogdelx" data-id="${esc(id)}" data-i="${i}" data-j="${j}" aria-label="Retirer">✕</button></div>`).join('')||'<p class="mut">Aucun exercice.</p>'}
  <form class="form" data-f="ps-progx" data-id="${esc(id)}" data-i="${i}" style="margin-top:10px"><label>Exercice<select id="ppx-e-${i}">${ex.map(e=>`<option value="${esc(e.id)}">${esc(e.n)}</option>`).join('')}</select></label><label>Séries<input id="ppx-s-${i}" type="number" min="1" max="10" value="3"></label><label>Répétitions<input id="ppx-r-${i}" value="8-12"></label><label>Repos (s)<input id="ppx-rest-${i}" type="number" min="15" step="15" value="90"></label><button class="btn s">Ajouter</button></form></section>`).join('')}
 <form class="row" data-f="ps-progday" data-id="${esc(id)}"><input id="ppd-n" placeholder="Nom du jour (ex. Jour C, Jambes…)" aria-label="Nouveau jour"><button class="btn g">Ajouter un jour</button></form>
 <button class="btn x" data-a="pprogdel" data-v="${esc(id)}" style="margin-top:16px">Supprimer ce programme</button>`}
function vWs(id){const w=S.pws[id];if(!w)return`<p class="mut">Séance introuvable.</p><a href="#perso">← Perso</a>`;const vol=(w.items||[]).reduce((a,it)=>a+okSets(it).reduce((b,s)=>b+(+s.kg||0)*(+s.r||0),0),0);
 return`<a href="#perso" data-a="pback" data-v="suivi" class="mut" style="text-decoration:none">← Suivi</a><h1 style="margin:10px 0 4px">${esc(liveTitle(w))}</h1><p class="mut" style="margin:0 0 14px">${esc(fmtD(new Date(w.start),{weekday:'long',day:'numeric',month:'long'}))} · ${hm(new Date(w.start))} · ${fmtM(w.dur||0)} · volume ${kgF(Math.round(vol))} kg</p>
 ${(w.items||[]).map(it=>`<section class="card" style="margin-bottom:10px"><a href="#p-exo-${esc(it.e)}"><b>${esc(exoName(it.e))}</b></a><div class="tbl">${okSets(it).map((s,j)=>`<div><span>Série ${j+1}</span><span>${s.r} × ${kgF(+s.kg||0)} kg${s.rpe?' · RPE '+s.rpe:''}</span></div>`).join('')||'<p class="mut">Aucune série validée.</p>'}</div></section>`).join('')}
 ${w.notes?`<p>${esc(w.notes)}</p>`:''}<div class="row"><button class="btn g s" data-a="pwsreopen" data-v="${esc(id)}">Rouvrir pour corriger</button><button class="btn x s" data-a="pwsdel" data-v="${esc(id)}">Supprimer la séance</button></div>`}
function salleSuivi(){const ss=sessions(),m0=mondayOf(new Date());const wk=[...Array(4)].map((_,i)=>{const from=addDays(m0,-7*i).getTime();return muscleSets(7,from+7*864e5-1)});
 const recs=exoList().map(e=>({e,r:records(e.id).best})).filter(x=>x.r&&x.r.v).sort((a,b)=>b.r.d-a.r.d).slice(0,12);
 return`<div class="grid pgrid"><section class="card" style="grid-column:1/-1"><h2>Régularité · 16 semaines</h2>${regGrid()}<div class="heatleg"><span><i style="background:var(--ma)"></i>Salle</span><span><i style="background:var(--bad)"></i>Boxe / MMA</span><span><i style="background:var(--ok)"></i>Cardio</span></div></section>
 <section class="card"><h2>Séries par muscle</h2><div class="vtab"><div class="vh"><span></span><span>Cette sem.</span><span>S-1</span><span>S-2</span><span>S-3</span></div>${Object.keys(MU).map(m=>`<a href="#p-mu-${m}" class="vr"><span>${esc(MU[m])}</span>${wk.map(w=>{const v=w[m]||0;return`<span style="background:${v?heatCol(v):'transparent'};color:${v?'#fff':'var(--mut)'}">${v?kgF(v):'·'}</span>`}).join('')}</a>`).join('')}</div><small class="mut">Repère courant : 10 à 20 séries par muscle et par semaine.</small></section>
 <section class="card"><h2>Records récents</h2>${recs.map(x=>`<a class="exr" href="#p-exo-${esc(x.e.id)}"><b>${esc(x.e.n)}</b><small>1RM estimé ${kgF(Math.round(x.r.v*10)/10)} kg (${kgF(x.r.kg)} × ${x.r.r}) · ${esc(fmtD(new Date(x.r.d)))}</small></a>`).join('')||'<p class="mut">Aucun record pour l\'instant.</p>'}</section>
 <section class="card" style="grid-column:1/-1"><h2>Historique</h2>${ss.slice(0,ui.phAll?200:15).map(w=>`<a href="#p-ws-${esc(w.id)}" class="hist" style="text-decoration:none"><b>${esc(fmtD(new Date(w.start)))}</b><span>${esc(liveTitle(w))} · ${fmtM(w.dur||0)} · ${(w.items||[]).reduce((a,it)=>a+okSets(it).length,0)} séries</span></a>`).join('')||'<p class="mut">Pas encore de séance.</p>'}${ss.length>15&&!ui.phAll?'<button class="btn g s" data-a="phall">Tout voir</button>':''}</section></div>`}
function regGrid(){const m0=addDays(mondayOf(new Date()),-15*7),act={};const mark=(k,c)=>{(act[k]=act[k]||new Set()).add(c)};
 sessions().forEach(w=>mark(dkey(new Date(w.start)),'s'));list('pfight').forEach(f=>mark(f.d,'b'));list('pcardio').forEach(c=>mark(c.d,'c'));const tk=today();
 let h='<div class="reg"><div class="regl">'+['L','','M','','V','','D'].map(x=>`<span>${x}</span>`).join('')+'</div>';for(let w=0;w<16;w++){h+='<div class="regw">';for(let i=0;i<7;i++){const d=addDays(m0,w*7+i),k=dkey(d),a=act[k];h+=`<span class="${k===tk?'tdy':''}${k>tk?' fut':''}" title="${esc(fmtD(d))}">${a?[...a].map(c=>`<i class="${c}"></i>`).join(''):''}</span>`}h+='</div>'}return h+'</div>'}
function lineChart(pts,unit){if(pts.length<2)return'';const W=320,H=140,p=26,xs=pts.map(x=>x.x),ys=pts.map(x=>x.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys)*.95,y1=Math.max(...ys)*1.03||1;
 const X=x=>p+(x1===x0?0:(x-x0)/(x1-x0))*(W-p-8),Y=y=>H-18-(y1===y0?0:(y-y0)/(y1-y0))*(H-30);const d=pts.map((q,i)=>(i?'L':'M')+X(q.x).toFixed(1)+' '+Y(q.y).toFixed(1)).join(' ');
 return`<svg class="lchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Progression"><text x="2" y="${Y(y1)+4}" font-size="10">${kgF(Math.round(y1))}</text><text x="2" y="${Y(y0)+4}" font-size="10">${kgF(Math.round(y0))}</text><line x1="${p}" y1="${H-18}" x2="${W}" y2="${H-18}"/><path d="${d}"/>${pts.map(q=>`<circle cx="${X(q.x).toFixed(1)}" cy="${Y(q.y).toFixed(1)}" r="3"/>`).join('')}<text x="${p}" y="${H-4}" font-size="10">${esc(fmtD(new Date(x0),{day:'numeric',month:'short'}))}</text><text x="${W-8}" y="${H-4}" font-size="10" text-anchor="end">${esc(fmtD(new Date(x1),{day:'numeric',month:'short'}))}</text></svg><small class="mut">1RM estimé (${unit}), formule d'Epley.</small>`}
const MEAS=[['kg','Poids (kg)'],['waist','Tour de taille (cm)'],['chest','Poitrine (cm)'],['arm','Bras (cm)'],['thigh','Cuisse (cm)'],['hips','Hanches (cm)'],['neck','Cou (cm)']];
function salleCorps(){const L=list('pbody').sort((a,b)=>b.d.localeCompare(a.d)),e=ui.pedit?.col==='pbody'?S.pbody[ui.pedit.id]:null,mk=ui.pmeas||'kg',pts=L.filter(x=>num(x[mk])!=null).map(x=>({x:parseD(x.d).getTime(),y:num(x[mk])})).reverse();
 return`<div class="grid pgrid"><section class="card"><h2>${e?'Modifier la mesure':'Nouvelle mesure'}</h2><form class="form" data-f="ps-body" data-id="${esc(e?ui.pedit.id:'')}"><label>Date<input id="pb-d" type="date" value="${esc(e?.d||today())}" required></label>${MEAS.map(([k,n])=>`<label>${n}<input id="pb-${k}" inputmode="decimal" value="${esc(e?.[k]??'')}"></label>`).join('')}<label style="grid-column:1/-1">Notes<input id="pb-notes" value="${esc(e?.notes||'')}"></label><button class="btn">${e?'Enregistrer':'Ajouter'}</button>${e?'<button type="button" class="btn x" data-a="pcanceledit">Annuler</button>':''}</form></section>
 <section class="card"><h2>Évolution</h2><div class="chips" style="margin-bottom:8px">${MEAS.map(([k,n])=>`<button class="chip s ${mk===k?'on':''}" data-a="pmeas" data-v="${k}">${n.replace(/ \(.*/,'')}</button>`).join('')}</div>${pts.length>1?lineChart(pts,mk==='kg'?'kg':'cm').replace(/1RM estimé \((kg|cm)\), formule d'Epley\./,MEAS.find(x=>x[0]===mk)[1]):'<p class="mut">Ajoute au moins deux mesures pour voir la courbe.</p>'}</section>
 <section class="card" style="grid-column:1/-1"><h2>Historique</h2>${L.map(x=>`<div class="lrow"><b>${esc(dFr(x.d))}</b><span>${MEAS.filter(([k])=>x[k]!=null&&x[k]!=='').map(([k,n])=>`${n.replace(/ \(.*/,'')} ${esc(x[k])}`).join(' · ')}</span><button class="btn x s" data-a="pedit" data-c="pbody" data-id="${esc(x.id)}">Modifier</button><button class="btn x s" data-a="pdel" data-c="pbody" data-id="${esc(x.id)}" aria-label="Supprimer">✕</button></div>`).join('')||'<p class="mut">Aucune mesure.</p>'}</section></div>`}

/* ---------- séance en direct ---------- */
function liveTitle(w){const p=progById(w.prog);return p?(p.n.replace(/ · .*/,'')+' · '+(p.days[w.day]?.n||'')):(w.title||'Séance libre')}
function startLive(pid,day){if(liveSess()){location.hash='p-live';return}const p=progById(pid),id=uid(),now=Date.now();
 const items=p?(p.days[day]?.x||[]).map(([e,n,tr,rest])=>({e,tr,rest:+rest||pm().rest,sets:[...Array(+n||3)].map(()=>({}))})):[];
 put('pws',id,{st:'live',start:now,prog:p?p.id:'',day:p?day:0,items,at:now});unlockAudio();location.hash='p-live'}
function vLive(){const w=liveSess();if(!w)return`<p class="mut">Aucune séance en cours.</p><a href="#perso" class="btn" style="text-decoration:none">Retour</a>`;
 return`<div class="lvtop"><div><small class="mut">${esc(liveTitle(w))}</small><div class="disp" id="pl-el" style="font-size:34px;font-weight:700">${clock(Date.now()-w.start)}</div></div><div class="row"><button class="btn x s" data-a="plquit">Abandonner</button><button class="btn" data-a="plfinish">Terminer</button></div></div>
 ${(w.items||[]).map((it,i)=>liveItem(w,it,i)).join('')||'<div class="empty">Ajoute ton premier exercice.</div>'}
 <button class="btn g big" data-a="pladd" style="margin:10px 0 16px">+ Ajouter un exercice</button>
 <form data-f="ps-lnotes"><label>Notes de séance<textarea id="pl-notes" rows="2">${esc(w.notes||'')}</textarea></label><button class="btn g s" style="margin-top:6px">Enregistrer la note</button></form>
 <div class="prest" id="prest" hidden></div><div style="height:90px"></div>`}
function liveItem(w,it,i){const ex=exoById(it.e),L=lastFor(it.e,w.start),sg=suggest(it.e,it.tr),done=okSets(it).length;
 return`<section class="card lvc ${done&&done===(it.sets||[]).length?'done':''}"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div><a href="#p-exo-${esc(it.e)}"><b style="font-size:18px">${esc(ex?.n||'Exercice')}</b></a><br><small class="mut">${esc((ex?.m||[]).map(m=>MU[m]).join(', '))}${it.tr?' · objectif '+esc(it.tr):''}</small></div><button class="btn x s" data-a="plrm" data-i="${i}" aria-label="Retirer l'exercice">✕</button></div>
 ${L?`<p class="last">Dernière fois (${esc(fmtD(new Date(L.w.start),{day:'numeric',month:'short'}))}) : ${okSets(L.it).map(s=>`${s.r}×${kgF(+s.kg||0)}`).join(' · ')} kg</p>`:'<p class="last">Première fois sur cet exercice.</p>'}${sg?`<p class="sugg">💡 ${esc(sg.txt)}</p>`:''}
 <form data-f="ps-sets" data-id="${i}" class="sets"><div class="srow sh"><span>#</span><span>Reps</span><span>kg</span><span>RPE</span><span></span></div>
 ${(it.sets||[]).map((s,j)=>{const pv=L?okSets(L.it)[j]||okSets(L.it).slice(-1)[0]:null,dr=s.r??(sg?sg.r:pv?.r??''),dk=s.kg??(sg?sg.kg:pv?.kg??'');return`<div class="srow ${s.ok?'ok':''}"><span>${j+1}</span><input id="pr-${i}-${j}" inputmode="numeric" value="${esc(dr)}" aria-label="Répétitions série ${j+1}"><input id="pk-${i}-${j}" inputmode="decimal" value="${esc(dk===''?'':kgF(+dk))}" aria-label="Charge série ${j+1}"><select id="pe-${i}-${j}" aria-label="RPE">${['',6,7,7.5,8,8.5,9,9.5,10].map(v=>`<option ${String(s.rpe??'')===String(v)?'selected':''} value="${v}">${v||'–'}</option>`).join('')}</select><button type="button" class="okb" data-a="plok" data-i="${i}" data-j="${j}" aria-label="Valider la série ${j+1}">${s.ok?'✓':'OK'}</button></div>`}).join('')}</form>
 <div class="row" style="margin-top:8px"><button class="btn g s" data-a="plset" data-i="${i}">+ Série</button><label class="row" style="gap:6px;font-size:14px">Repos<select data-plrest="${i}">${[45,60,90,120,150,180,240].map(v=>`<option value="${v}" ${+it.rest===v?'selected':''}>${v>=60?Math.floor(v/60)+' min'+(v%60?' '+v%60:''):v+' s'}</option>`).join('')}</select></label></div></section>`}
function liveUpd(fn){const w=liveSess();if(!w)return;const d=clone(S.pws[w.id]);fn(d);put('pws',w.id,d)}
/* enregistrement sans redessin : la saisie en cours (et le clavier sur iPhone) reste en place */
function liveQuiet(fn){const w=liveSess();if(!w)return;const d=clone(S.pws[w.id]);fn(d);S.pws[w.id]=d;if(db)Promise.resolve(db.collection('pws').doc(w.id).set(d)).catch(()=>{})}
function readSetInputs(d,i){(d.items[i].sets||[]).forEach((s,j)=>{const r=document.getElementById(`pr-${i}-${j}`),k=document.getElementById(`pk-${i}-${j}`),e=document.getElementById(`pe-${i}-${j}`);if(r){const v=num(r.value);s.r=v==null?s.r:v}if(k){const v=num(k.value);s.kg=v==null?s.kg:v}if(e)s.rpe=e.value?+e.value:null})}
function finishLive(addChrono){const w=liveSess();if(!w)return;const d=clone(S.pws[w.id]);d.items=(d.items||[]).map(it=>({...it,sets:(it.sets||[]).filter(s=>s.ok)})).filter(it=>it.sets.length);
 const end=Date.now();d.st='done';d.end=end;d.dur=Math.max(1,Math.round((end-d.start)/60000));delete d.restEnd;
 if(!d.items.length){pconfirm('Aucune série validée. Supprimer cette séance ?','Supprimer',()=>{pdel('pws',w.id,'Séance supprimée');location.hash='perso'});return}
 put('pws',w.id,d);if(addChrono)addMin('sport',d.dur,dkey(new Date(d.start)));try{localStorage.removeItem('mh-rest')}catch(e){}ui.ptab='salle';ui.psub='suivi';location.hash='p-ws-'+w.id;toast('Séance enregistrée · '+fmtM(d.dur))}
function openAddEx(){const ov=document.getElementById('ov');const L=exoList();ov.innerHTML=`<div class="ov" data-a="close" style="align-items:end"><div class="md-box" style="max-width:560px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Ajouter un exercice</h2><button class="btn x" data-a="close" aria-label="Fermer">✕</button></div>
 <input id="paq" type="search" placeholder="Chercher…" style="width:100%;margin:10px 0" aria-label="Chercher"><div class="exl2" id="paql">${L.map(e=>`<button class="exr" data-a="paddex" data-v="${esc(e.id)}" data-q="${esc(nrm(e.n+' '+e.m.map(m=>MU[m]).join(' ')))}"><b>${esc(e.n)}</b><small>${esc(e.m.map(m=>MU[m]).join(', '))} · ${EQ[e.eq]}</small></button>`).join('')}</div></div></div>`;setTimeout(()=>ov.querySelector('#paq')?.focus(),50)}

/* ---------- minuteurs (1 s) ---------- */
let pTickN=0;
function persoTick(){const w=liveSess(),el=document.getElementById('pl-el');if(el&&w)el.textContent=clock(Date.now()-w.start);
 const pr=document.getElementById('prest');if(pr){const end=w?.restEnd||0,left=end-Date.now();if(w&&end&&left>-1500){pr.hidden=false;pr.innerHTML=`<span>Repos</span><b>${mmss(Math.max(0,left))}</b><button class="btn g s" data-a="plrestadd" data-v="-15">−15 s</button><button class="btn g s" data-a="plrestadd" data-v="15">+15 s</button><button class="btn s" data-a="plrestskip">Passer</button>`}else pr.hidden=true}
 if(w&&w.restEnd&&Date.now()>=w.restEnd){let own=false;try{own=localStorage.getItem('mh-rest')===String(w.restEnd)}catch(e){}if(own){try{localStorage.removeItem('mh-rest')}catch(e){}ring('Repos terminé : série suivante')}if(own||Date.now()-w.restEnd>5000)liveUpd(d=>{delete d.restEnd})}
 document.querySelectorAll('[data-dt]').forEach(x=>{const end=+x.dataset.dt;const l=end-Date.now();x.textContent=l>0?mmss(l):'Terminé ✓';if(l<=0&&!x.dataset.rung){x.dataset.rung=1;delete ui.dtim[x.dataset.id];beep()}});
 if(++pTickN%30===1)persoReminders()}
setInterval(()=>{if(!document.hidden)persoTick()},1000);
function beep(){try{unlockAudio();if(!actx)return;const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=988;g.gain.setValueAtTime(.0001,actx.currentTime);g.gain.exponentialRampToValueAtTime(.3,actx.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+.45);o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+.5)}catch(e){}try{if(navigator.vibrate&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))navigator.vibrate(200)}catch(e){}}
function persoNotify(key,msg){const k='mh-pn-'+today()+'-'+key;try{if(localStorage.getItem(k))return;localStorage.setItem(k,'1')}catch(e){}beep();const b=document.createElement('div');b.className='alarm';b.innerHTML=`<b>${esc(msg)}</b><button class="btn" data-a="alarmok">OK</button>`;document.body.append(b);try{if(window.Notification&&Notification.permission==='granted')new Notification('MoussHub',{body:msg})}catch(e){}}
function persoReminders(){if(!synced)return;const n=new Date(),nm=n.getHours()*60+n.getMinutes();
 habToday().forEach(h=>{const r=h.rem||{};if(!r.app||!r.t||h.done)return;const t=toMin(r.t);if(t!=null&&nm>=t&&nm<t+180)persoNotify('h'+h.id,`⏰ ${h.icon||''} ${h.n}`)});
 const cd=cardioDue();if(cd&&n.getHours()>=12)persoNotify('cardio','🏃 '+cd)}

/* ================= BOXE / MMA ================= */
function nextComp(){return list('pcomp').filter(c=>c.d&&dayDiff(parseD(c.d))>=0).sort((a,b)=>a.d.localeCompare(b.d))[0]}
function lastWeight(){const L=list('pbody').filter(x=>num(x.kg)!=null).sort((a,b)=>b.d.localeCompare(a.d));return L[0]?{kg:num(L[0].kg),d:L[0].d}:null}
function catCheck(cat){const m=/([+-])\s*(\d+(?:[.,]\d+)?)/.exec(cat||''),w=lastWeight();if(!m||!w)return'';const lim=num(m[2]),diff=w.kg-lim;
 if(m[1]==='-')return diff>0?`<span class="bad">${kgF(Math.round(diff*10)/10)} kg au-dessus de la limite (${kgF(w.kg)} kg le ${dFr(w.d)})</span>`:`<span class="ok">Dans la catégorie : marge ${kgF(Math.round(-diff*10)/10)} kg (${kgF(w.kg)} kg)</span>`;
 return diff>=0?`<span class="ok">Dans la catégorie (${kgF(w.kg)} kg)</span>`:`<span class="bad">${kgF(Math.round(-diff*10)/10)} kg sous le minimum de la catégorie</span>`}
function tabBoxe(){const st=pm(),sl=(st.slots||[]).filter(s=>s.kind==='mma'||s.kind==='boxe'),e=ui.pedit?.col==='pfight'?S.pfight[ui.pedit.id]:null,ce=ui.pedit?.col==='pcomp'?S.pcomp[ui.pedit.id]:null,nc=nextComp();
 const F=list('pfight').sort((a,b)=>(b.d+b.s).localeCompare(a.d+a.s)),C=list('pcomp').sort((a,b)=>b.d.localeCompare(a.d)),past=C.filter(c=>dayDiff(parseD(c.d))<0||COMP_RES.includes(c.res));
 const med=k=>past.filter(c=>c.res===k).length,v=past.filter(c=>c.res==='Victoire').length,dft=past.filter(c=>c.res==='Défaite').length;
 return`<div class="grid pgrid"><div class="pcol">
 ${roundCard()}
 ${nc?`<section class="card" style="--c:var(--bad)"><small>Prochaine compétition</small><div class="disp" style="font-size:34px;font-weight:700;color:var(--bad)">J-${dayDiff(parseD(nc.d))}</div><p style="margin:4px 0">${esc(dFr(nc.d))} · ${esc(nc.org||'')} · ${esc(nc.disc||'')} ${esc(nc.cat||'')}</p>${nc.cat?`<p style="margin:0;font-size:14px">${catCheck(nc.cat)||'<span class="mut">Ajoute ton poids dans Salle → Corps pour comparer à la catégorie.</span>'}</p>`:''}</section>`:''}
 <section class="card"><h2>Palmarès</h2><div class="medals"><span>🥇 <b>${med('1re place')}</b></span><span>🥈 <b>${med('2e place')}</b></span><span>🥉 <b>${med('3e place')}</b></span><span>V <b>${v}</b></span><span>D <b>${dft}</b></span></div>
  ${C.map(c=>`<div class="lrow"><b>${esc(dFr(c.d))}</b><span>${esc([c.org,c.disc,c.cat].filter(Boolean).join(' · '))}${c.opp?' · contre '+esc(c.opp):''}<br><b>${esc(c.res||'À venir')}</b>${c.notes?' · '+esc(c.notes):''}</span><button class="btn x s" data-a="pedit" data-c="pcomp" data-id="${esc(c.id)}">Modifier</button><button class="btn x s" data-a="pdel" data-c="pcomp" data-id="${esc(c.id)}" aria-label="Supprimer">✕</button></div>`).join('')||'<p class="mut">Aucune compétition.</p>'}
  <details ${ce?'open':''} style="margin-top:10px"><summary><b>${ce?'Modifier la compétition':'Ajouter une compétition'}</b></summary><form class="form" data-f="ps-comp" data-id="${esc(ce?ui.pedit.id:'')}" style="margin-top:8px"><label>Date<input id="pc-d" type="date" required value="${esc(ce?.d||'')}"></label><label>Organisateur<input id="pc-org" placeholder="ex. fédération, club" value="${esc(ce?.org||'')}"></label><label>Discipline<select id="pc-disc">${FIGHT_DISC.map(x=>`<option ${(ce?.disc||'Kickboxing')===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Catégorie<input id="pc-cat" placeholder="ex. -75 kg ou +85 kg" value="${esc(ce?.cat||'')}"></label><label>Adversaire<input id="pc-opp" value="${esc(ce?.opp||'')}"></label><label>Résultat<select id="pc-res"><option value="">À venir</option>${COMP_RES.map(x=>`<option ${ce?.res===x?'selected':''}>${x}</option>`).join('')}</select></label><label style="grid-column:1/-1">Notes<input id="pc-notes" value="${esc(ce?.notes||'')}"></label><button class="btn">${ce?'Enregistrer':'Ajouter'}</button>${ce?'<button type="button" class="btn x" data-a="pcanceledit">Annuler</button>':''}</form></details></section>
</div>
 <section class="card"><h2>${e?'Modifier la séance':'Nouvelle séance'}</h2>${sl.length&&!e?`<div class="row" style="margin-bottom:10px">${sl.map(s=>`<button class="btn g s" data-a="pfquick" data-v="${esc(s.id)}">+ ${esc(slotLab(s))}</button>`).join('')}</div>`:''}
  <form class="form" data-f="ps-fight" data-id="${esc(e?ui.pedit.id:'')}"><label>Date<input id="pf-d" type="date" required value="${esc(e?.d||today())}"></label><label>Heure<input id="pf-s" type="time" value="${esc(e?.s||'')}"></label><label>Discipline<select id="pf-disc">${FIGHT_DISC.map(x=>`<option ${(e?.disc||'MMA')===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Type<select id="pf-type">${Object.entries(FIGHT_TYPES).map(([k,n])=>`<option value="${k}" ${(e?.type||'tech')===k?'selected':''}>${n}</option>`).join('')}</select></label><label>Durée (min)<input id="pf-dur" type="number" min="1" value="${esc(e?.dur??90)}"></label><label>Rounds<input id="pf-rounds" type="number" min="0" value="${esc(e?.rounds??'')}"></label><label>Intensité (1–10)<input id="pf-int" type="number" min="1" max="10" value="${esc(e?.int??6)}"></label><label style="grid-column:1/-1">Notes<textarea id="pf-notes" rows="2">${esc(e?.notes||'')}</textarea></label><button class="btn">${e?'Enregistrer':'Ajouter'}</button>${e?'<button type="button" class="btn x" data-a="pcanceledit">Annuler</button>':''}</form></section>
 <section class="card" style="grid-column:1/-1"><h2>Mes séances</h2>${F.slice(0,ui.pfAll?300:12).map(f=>`<div class="lrow"><b>${esc(dFr(f.d))}${f.s?' '+esc(f.s.replace(':','h')):''}</b><span>${esc(f.disc||'')} · ${esc(FIGHT_TYPES[f.type]||'')} · ${fmtM(+f.dur||0)}${f.rounds?' · '+esc(f.rounds)+' rounds':''} · intensité ${esc(f.int||'–')}/10${f.notes?'<br><small>'+esc(f.notes)+'</small>':''}</span><button class="btn x s" data-a="pedit" data-c="pfight" data-id="${esc(f.id)}">Modifier</button><button class="btn x s" data-a="pdel" data-c="pfight" data-id="${esc(f.id)}" aria-label="Supprimer">✕</button></div>`).join('')||'<p class="mut">Aucune séance.</p>'}${F.length>12&&!ui.pfAll?'<button class="btn g s" data-a="pfall">Tout voir</button>':''}</section></div>`}

/* ================= CARDIO ================= */
function tabCardio(){const st=pm(),g=+st.cardio||0,e=ui.pedit?.col==='pcardio'?S.pcardio[ui.pedit.id]:null,L=list('pcardio').sort((a,b)=>b.d.localeCompare(a.d)),cd=cardioDue();
 const w8=[...Array(8)].map((_,i)=>cardioWeek(addDays(new Date(),-7*(7-i)))),mx=Math.max(g,...w8,30);
 return`<div class="grid pgrid"><section class="card"><h2>Cette semaine</h2><div class="disp" style="font-size:34px;font-weight:700;color:var(--ok)">${w8[7]} <span style="font-size:16px;color:var(--mut)">/ ${g} min</span></div><div class="bar" style="height:14px;margin:8px 0"><i style="width:${g?Math.min(100,w8[7]/g*100):0}%;background:var(--ok)"></i></div>${cd?`<p class="perr" style="color:var(--warm)">🏃 ${esc(cd)}</p>`:''}
  <div class="bars b8" style="margin-top:10px">${w8.map((m,i)=>`<div><small>${m||''}</small><span class="col" style="${g&&m>=g?'outline:2px solid var(--ok)':''}"><i style="height:${m/mx*100}%;background:var(--ok)"></i></span><small>${i===7?'Cette sem.':esc(fmtD(addDays(mondayOf(new Date()),-7*(7-i)),{day:'numeric',month:'numeric'}))}</small></div>`).join('')}</div></section>
 <section class="card"><h2>${e?'Modifier':'Nouvelle séance'}</h2><form class="form" data-f="ps-cardio" data-id="${esc(e?ui.pedit.id:'')}"><label>Date<input id="pk2-d" type="date" required value="${esc(e?.d||today())}"></label><label>Activité<select id="pk2-type">${CARDIO_TYPES.map(x=>`<option ${(e?.type||'Course')===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Durée (min)<input id="pk2-dur" type="number" min="1" required value="${esc(e?.dur??'')}"></label><label>Distance (km)<input id="pk2-dist" inputmode="decimal" value="${esc(e?.dist??'')}"></label><label>Intensité<select id="pk2-int">${[1,2,3,4,5].map(i=>`<option value="${i}" ${+(e?.int||3)===i?'selected':''}>${INT_LAB[i]}</option>`).join('')}</select></label><label style="grid-column:1/-1">Notes<input id="pk2-notes" value="${esc(e?.notes||'')}"></label><button class="btn">${e?'Enregistrer':'Ajouter'}</button>${e?'<button type="button" class="btn x" data-a="pcanceledit">Annuler</button>':''}</form></section>
 <section class="card" style="grid-column:1/-1"><h2>Historique</h2>${L.slice(0,ui.pcAll?300:12).map(c=>`<div class="lrow"><b>${esc(dFr(c.d))}</b><span>${esc(c.type)} · ${fmtM(+c.dur||0)}${num(c.dist)?' · '+kgF(num(c.dist))+' km':''}${num(c.dist)&&+c.dur?' · '+(()=>{const p=+c.dur/num(c.dist);return Math.floor(p)+"'"+pad(Math.round(p%1*60))+'/km'})():''} · ${esc(INT_LAB[c.int]||'')}</span><button class="btn x s" data-a="pedit" data-c="pcardio" data-id="${esc(c.id)}">Modifier</button><button class="btn x s" data-a="pdel" data-c="pcardio" data-id="${esc(c.id)}" aria-label="Supprimer">✕</button></div>`).join('')||'<p class="mut">Aucune séance.</p>'}${L.length>12&&!ui.pcAll?'<button class="btn g s" data-a="pcall">Tout voir</button>':''}</section></div>`}

/* ================= SKINCARE ================= */
const prodActive=()=>list('pprod').filter(p=>!p.fin);
function prodDue(p,d){const dow=d.getDay();if(p.freq==='days')return(p.days||[]).includes(dow);if(/^\d$/.test(p.freq||''))return true;return true}
const prodReq=p=>!/^\d$/.test(p.freq||'');
function prodWeekCount(p,mom){const m=mondayOf(new Date());let n=0;for(let i=0;i<7;i++){const k=dkey(addDays(m,i));if(((S.prout[k]||{})[mom]||{})[p.id])n++}return n}
function routineFor(d,mom){const ord=mom==='m'?SKIN_ORDER_M:SKIN_ORDER_S;return prodActive().filter(p=>(p.when||'ms').includes(mom)&&prodDue(p,d)).sort((a,b)=>(ord.indexOf(a.type)+1||99)-(ord.indexOf(b.type)+1||99))}
function routineToday(){const d=new Date(),k=dkey(d),lg=S.prout[k]||{},f=m=>{const L=routineFor(d,m);return{L,n:L.filter(prodReq).length,done:L.filter(p=>prodReq(p)&&(lg[m]||{})[p.id]).length}};return{m:f('m'),s:f('s')}}
function dayComplete(d){const k=dkey(d),lg=S.prout[k]||{};let any=false;for(const m of['m','s']){const L=routineFor(d,m).filter(prodReq);if(L.length)any=true;if(L.some(p=>!(lg[m]||{})[p.id]))return false}return any}
function routineStreak(){if(!prodActive().length)return 0;let d=new Date(),n=0;if(!dayComplete(d))d=addDays(d,-1);for(let i=0;i<400&&dayComplete(d);i++){n++;d=addDays(d,-1)}return n}
function expiry(p){if(!p.open||!+p.pao)return null;const d=parseD(p.open);d.setMonth(d.getMonth()+(+p.pao));return{d,left:dayDiff(d)}}
function routineList(mom){const d=new Date(),k=dkey(d),lg=(S.prout[k]||{})[mom]||{},L=routineFor(d,mom);
 return L.map(p=>`<button class="skl ${lg[p.id]?'on':''}" data-a="prout" data-m="${mom}" data-id="${esc(p.id)}" style="--c:${mom==='m'?'var(--warm)':'var(--cu)'}"><i></i><span><b>${esc(p.n)}</b> <small class="mut">${esc(p.type)}${!prodReq(p)?` · ${prodWeekCount(p,mom)}/${p.freq} cette semaine`:''}</small></span></button>`).join('')||'<p class="mut" style="font-size:14px">Aucun produit pour ce moment. Ajoute tes produits plus bas.</p>'}
function tabSkin(){const e=ui.pedit?.col==='pprod'?S.pprod[ui.pedit.id]:null,rs=routineStreak(),P=list('pprod').sort((a,b)=>(a.fin?1:0)-(b.fin?1:0)||(SKIN_TYPES.indexOf(a.type)-SKIN_TYPES.indexOf(b.type))),r=routineToday();
 const exp=prodActive().map(p=>({p,x:expiry(p)})).filter(o=>o.x&&o.x.left<=30);
 return`<div class="grid pgrid"><section class="card" style="--c:var(--warm)"><div class="row" style="justify-content:space-between"><h2 style="margin:0">☀️ Matin</h2><small>${r.m.done}/${r.m.n}</small></div>${routineList('m')}</section>
 <section class="card" style="--c:var(--cu)"><div class="row" style="justify-content:space-between"><h2 style="margin:0">🌙 Soir</h2><small>${r.s.done}/${r.s.n}</small></div>${routineList('s')}</section>
 <section class="card"><h2>Série</h2><div class="disp" style="font-size:34px;font-weight:700">${rs?'🔥 '+rs:'0'} <span style="font-size:16px;color:var(--mut)">jour${rs>1?'s':''} tenu${rs>1?'s':''}</span></div><small class="mut">Un jour compte quand les routines du matin et du soir sont complètes.</small>
  ${exp.length?`<h3 style="margin-top:12px">À surveiller</h3>${exp.map(({p,x})=>`<p style="margin:4px 0;font-size:14px" class="${x.left<0?'bad':''}">${x.left<0?'⚠️ Périmé':'⏳ Expire dans '+x.left+' j'} · ${esc(p.n)} (${esc(fmtD(x.d,{day:'numeric',month:'short',year:'numeric'}))})</p>`).join('')}`:''}</section>
 <section class="card" style="grid-column:1/-1"><h2>Mes produits</h2>${P.map(p=>{const x=expiry(p);return`<div class="lrow ${p.fin?'hid':''}"><b>${esc(p.n)}</b><span>${esc(p.type)} · ${{m:'matin',s:'soir',ms:'matin et soir'}[p.when||'ms']} · ${p.freq==='days'?(p.days||[]).map(d=>DOW[d]).join(' '):/^\d$/.test(p.freq||'')?p.freq+'×/semaine':'tous les jours'}${p.open?' · ouvert le '+esc(dFr(p.open)):''}${x?` · <span class="${x.left<0?'bad':x.left<=30?'warn':''}">${x.left<0?'périmé':'jusqu\'au '+esc(fmtD(x.d,{day:'numeric',month:'short',year:'numeric'}))}</span>`:''}${num(p.price)!=null?' · '+kgF(num(p.price))+' €':''}${safeUrl(p.url)?` · <a href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener">lien ↗</a>`:''}${p.fin?' · <b>fini</b>':''}</span>
  <button class="btn x s" data-a="pprodfin" data-id="${esc(p.id)}">${p.fin?'Remettre':'Fini'}</button><button class="btn x s" data-a="pedit" data-c="pprod" data-id="${esc(p.id)}">Modifier</button><button class="btn x s" data-a="pdel" data-c="pprod" data-id="${esc(p.id)}" aria-label="Supprimer">✕</button></div>`}).join('')||'<p class="mut">Aucun produit.</p>'}
  <details ${e||ui.pprodOpen?'open':''} style="margin-top:10px"><summary><b>${e?'Modifier le produit':'Ajouter un produit'}</b></summary>${prodForm(e)}</details></section>
 <section class="card" style="grid-column:1/-1"><h2>Conseils de base</h2>${SKIN_TIPS.map(([t,x])=>`<details class="tip"><summary>${esc(t)}</summary><p>${esc(x)}</p></details>`).join('')}<small class="mut">Conseils généraux, pas un avis médical.</small></section></div>`}
function prodForm(e){const v=e||{};return`<form class="form" data-f="ps-prod" data-id="${esc(e?ui.pedit.id:'')}" style="margin-top:8px"><label>Nom<input id="pp2-n" required value="${esc(v.n||'')}"></label><label>Type<select id="pp2-type">${SKIN_TYPES.map(x=>`<option ${v.type===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Moment<select id="pp2-when"><option value="m" ${v.when==='m'?'selected':''}>Matin</option><option value="s" ${v.when==='s'?'selected':''}>Soir</option><option value="ms" ${!v.when||v.when==='ms'?'selected':''}>Matin et soir</option></select></label>
 <label>Fréquence<select id="pp2-freq"><option value="daily">Tous les jours</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${String(v.freq)===String(n)?'selected':''}>${n}× par semaine</option>`).join('')}<option value="days" ${v.freq==='days'?'selected':''}>Certains jours</option></select></label>
 <fieldset style="grid-column:1/-1"><legend>Jours (si « certains jours »)</legend><div class="mchk">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" name="pp2-days" value="${d}" ${(v.days||[]).includes(d)?'checked':''}>${DOWL[d]}</label>`).join('')}</div></fieldset>
 <label>Date d'ouverture<input id="pp2-open" type="date" value="${esc(v.open||'')}"></label><label>Se garde après ouverture<select id="pp2-pao"><option value="">—</option>${[3,6,9,12,18,24,36].map(n=>`<option value="${n}" ${+v.pao===n?'selected':''}>${n} mois</option>`).join('')}</select></label><label>Prix (€)<input id="pp2-price" inputmode="decimal" value="${esc(v.price??'')}"></label><label>Lien<input id="pp2-url" type="url" value="${esc(v.url||'')}"></label><label style="grid-column:1/-1">Notes<input id="pp2-notes" value="${esc(v.notes||'')}"></label><button class="btn">${e?'Enregistrer':'Ajouter'}</button>${e?'<button type="button" class="btn x" data-a="pcanceledit">Annuler</button>':''}</form>`}

/* ================= DICTION ================= */
const dictList=all=>{const o=S.pdict||{};return DICT.map(d=>({...d,...(o[d.id]||{})})).concat(Object.entries(o).filter(([,v])=>v.custom).map(([id,v])=>({id,...v}))).filter(d=>all||!d.hide)};
const dayNo=()=>Math.floor(sod(new Date()).getTime()/864e5);
function dictToday(){const L=dictList(),by=c=>L.filter(d=>d.c===c),n=dayNo(),pick=a=>a.length?a[n%a.length]:null,rot=[['lec','proj'],['ryt','proj'],['lec','ryt']][n%3];
 return[pick(by('resp')),pick(by('art')),pick(by('vir')),pick(by(rot[0]).concat(by(rot[1])))].filter(Boolean)}
function dictStreak(){const ds=new Set(list('pdlog').map(x=>x.d));let d=new Date(),n=0;if(!ds.has(dkey(d)))d=addDays(d,-1);while(ds.has(dkey(d))){n++;d=addDays(d,-1)}return n}
function micState(){if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return'none';try{return localStorage.getItem('mh-mic')||'?'}catch(e){return'?'}}
let rec=null;
function tabDiction(){const T=dictToday(),done=ui.ddone||{},lg=list('pdlog').sort((a,b)=>b.d.localeCompare(a.d)),st=dictStreak(),ds=new Set(lg.map(x=>x.d)),mic=micState();ui.dtim=ui.dtim||{};
 return`<div class="grid pgrid"><section class="card" style="grid-column:1/-1"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Séance du jour</h2><small>${st?'🔥 '+st+' j de suite':''}</small></div><small class="mut">Quatre exercices qui changent chaque jour (environ ${T.reduce((a,x)=>a+(+x.min||0),0)} min).</small>
  ${T.map(d=>`<div class="dex ${done[d.id]?'on':''}"><div class="row" style="justify-content:space-between"><b>${esc(d.n)}</b><span class="tag">${esc(DICT_CAT[d.c]||'')}</span></div><p>${esc(d.tx)}</p>${d.say?`<blockquote>${esc(d.say)}</blockquote>`:''}
   <div class="row"><button class="btn g s" data-a="pdtimer" data-id="${esc(d.id)}" data-v="${+d.min||2}">${ui.dtim[d.id]?'Relancer':'Minuteur '+(+d.min||2)+' min'}</button>${ui.dtim[d.id]?`<b class="dtm" data-dt="${ui.dtim[d.id]}" data-id="${esc(d.id)}">${mmss(ui.dtim[d.id]-Date.now())}</b>`:''}<button class="btn s ${done[d.id]?'':'g'}" data-a="pddone" data-id="${esc(d.id)}">${done[d.id]?'Fait ✓':'Marquer fait'}</button></div></div>`).join('')}
  <form class="form" data-f="ps-dlog" style="margin-top:12px"><label>Comment ça s'est passé ?<select id="pd-score">${[5,4,3,2,1].map(n=>`<option value="${n}" ${n===3?'selected':''}>${'★'.repeat(n)}${'☆'.repeat(5-n)}</option>`).join('')}</select></label><label>Durée (min)<input id="pd-min" type="number" min="1" value="${T.reduce((a,x)=>a+(+x.min||0),0)}"></label><label style="grid-column:1/-1">Notes<input id="pd-notes" placeholder="ce qui coince, ce qui progresse…"></label><button class="btn">Enregistrer la séance</button></form></section>
 <section class="card"><h2>M'enregistrer</h2>${mic==='none'?pNotice('Ce navigateur ne permet pas d\'enregistrer le micro ici. Enregistre-toi avec le Dictaphone puis importe le fichier ci-dessous pour l\'écouter dans MoussHub.'):mic==='blocked'?pNotice('Le micro est bloqué dans MoussHub : Google affiche l\'appli dans un cadre sécurisé, et ton navigateur refuse alors l\'accès au micro. Enregistre-toi avec le Dictaphone et importe le fichier ci-dessous. <button class="btn x s" data-a="pmicretry">Réessayer le micro</button>'):`<button class="btn ${rec?'':'g'}" data-a="precord" style="min-width:180px">${rec?'■ Arrêter':'● Enregistrer'}</button>${rec?' <b id="precel" class="bad">en cours…</b>':''}${mic==='?'?pNotice('Au premier essai, ton navigateur te demande l\'accès au micro.'):''}`}
  <label class="btn g s" style="margin-top:10px;display:inline-flex;align-items:center">Importer un enregistrement<input type="file" accept="audio/*" data-prec="1" hidden></label>
  <div id="precl">${(ui.recs||[]).map(r=>`<div class="recr"><small>${esc(fmtD(new Date(r.t)))} ${hm(new Date(r.t))}${r.imp?' · importé':''}</small><audio controls preload="none" data-rec="${esc(r.k)}"></audio><button class="btn x s" data-a="precdel" data-v="${esc(r.k)}" aria-label="Supprimer l'enregistrement">✕</button></div>`).join('')}</div><small class="mut">Les enregistrements restent sur cet appareil (les 10 derniers), ils ne vont pas sur Drive.</small></section>
 <section class="card"><h2>Régularité</h2><div class="dots30">${[...Array(30)].map((_,i)=>{const k=dkey(addDays(new Date(),i-29));return`<i class="${ds.has(k)?'on':''}" title="${esc(dFr(k))}"></i>`}).join('')}</div><small class="mut">30 derniers jours</small>
  ${lg.slice(0,6).map(x=>`<div class="lrow"><b>${esc(dFr(x.d))}</b><span>${'★'.repeat(+x.score||0)} · ${fmtM(+x.min||0)}${x.notes?' · '+esc(x.notes):''}</span><button class="btn x s" data-a="pdel" data-c="pdlog" data-id="${esc(x.id)}" aria-label="Supprimer">✕</button></div>`).join('')}</section>
 <section class="card" style="grid-column:1/-1"><h2>Bibliothèque</h2>${Object.entries(DICT_CAT).map(([c,n])=>`<h3 style="margin:12px 0 4px">${n}</h3>${dictList(true).filter(d=>d.c===c).map(d=>`<details class="tip ${d.hide?'hid':''}"><summary>${esc(d.n)} <small class="mut">${+d.min||''} min${d.custom?' · perso':''}${d.hide?' · masqué':''}</small></summary><p>${esc(d.tx)}</p>${d.say?`<blockquote>${esc(d.say)}</blockquote>`:''}<button class="btn x s" data-a="pdhide" data-id="${esc(d.id)}">${d.custom?'Supprimer':d.hide?'Afficher':'Masquer'}</button></details>`).join('')}`).join('')}
  <details style="margin-top:12px"><summary><b>Ajouter un exercice</b></summary><form class="form" data-f="ps-dict" style="margin-top:8px"><label>Catégorie<select id="pdx-c">${Object.entries(DICT_CAT).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label><label>Titre<input id="pdx-n" required></label><label>Durée (min)<input id="pdx-min" type="number" min="1" value="3"></label><label style="grid-column:1/-1">Consigne<textarea id="pdx-tx" rows="2" required></textarea></label><label style="grid-column:1/-1">Texte à dire (facultatif)<textarea id="pdx-say" rows="2"></textarea></label><button class="btn">Ajouter</button></form></details></section></div>`}
async function recRefresh(){const ks=(await idbKeys('rec')).sort().reverse();const L=[];for(const k of ks.slice(0,10)){const x=await idbGet('rec',k);if(x)L.push({k,t:x.t,imp:x.imp})}for(const k of ks.slice(10))idbDel('rec',k);ui.recs=L;const el=document.getElementById('precl');if(el&&route()==='perso'&&ui.ptab==='diction')render(true)}
async function recToggle(){if(rec){try{rec.r.stop()}catch(e){}return}
 try{const st=await navigator.mediaDevices.getUserMedia({audio:true});try{localStorage.setItem('mh-mic','ok')}catch(e){}
  const mime=['audio/mp4','audio/webm;codecs=opus','audio/webm',''].find(m=>!m||(MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))),r=new MediaRecorder(st,mime?{mimeType:mime}:undefined),ch=[];
  r.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};r.onstop=async()=>{st.getTracks().forEach(t=>t.stop());const blob=new Blob(ch,{type:r.mimeType||mime||'audio/mp4'}),t=Date.now();rec=null;await idbPut('rec',String(t),{blob,t});await recRefresh();render(true)};
  rec={r,t0:Date.now()};r.start();render(true)}
 catch(e){const n=e&&e.name;if(/NotAllowed|Security|NotFound|NotReadable|Abort/.test(n||'')){try{localStorage.setItem('mh-mic','blocked')}catch(x){}}toast('Micro indisponible ('+(n||'erreur')+')');render(true)}}

/* ================= ACHATS ================= */
function tabAchats(){const st=pm(),e=ui.pedit?.col==='pwish'?S.pwish[ui.pedit.id]:null,f=ui.pwf||'all',mk=dkey(new Date()).slice(0,7);
 const L=list('pwish').filter(x=>f==='all'||x.st===f).sort((a,b)=>(a.st==='achete')-(b.st==='achete')||(+b.prio||0)-(+a.prio||0)||(a.at||0)-(b.at||0));
 const spent=list('pwish').filter(x=>x.st==='achete'&&(x.bought||'').startsWith(mk)).reduce((a,x)=>a+(num(x.price)||0),0),bud=+st.budget||0,plan=list('pwish').filter(x=>x.st==='prevu').reduce((a,x)=>a+(num(x.price)||0),0);
 const byCat={};list('pwish').filter(x=>x.st==='achete'&&(x.bought||'').startsWith(mk)).forEach(x=>byCat[x.cat||'Autre']=(byCat[x.cat||'Autre']||0)+(num(x.price)||0));
 return`<div class="grid pgrid"><section class="card"><h2>Budget du mois</h2><div class="disp" style="font-size:34px;font-weight:700;color:${bud&&spent>bud?'var(--bad)':'var(--ok)'}">${kgF(Math.round(spent*100)/100)} €<span style="font-size:16px;color:var(--mut)">${bud?' / '+kgF(bud)+' €':''}</span></div>${bud?`<div class="bar" style="height:12px;margin:8px 0"><i style="width:${Math.min(100,spent/bud*100)}%;background:${spent>bud?'var(--bad)':'var(--ok)'}"></i></div>`:''}<small class="mut">${plan?'Prévu : '+kgF(Math.round(plan*100)/100)+' € · ':''}${Object.entries(byCat).map(([c,v])=>esc(c)+' '+kgF(Math.round(v))+' €').join(' · ')}</small>
  <form class="row" data-f="ps-budget" style="margin-top:10px"><input id="pw-bud" type="number" min="0" step="5" value="${bud||''}" placeholder="Budget mensuel (€)" aria-label="Budget mensuel"><button class="btn g s">Régler</button></form></section>
 <section class="card"><h2>${e?'Modifier':'Nouvelle envie'}</h2><form class="form" data-f="ps-wish" data-id="${esc(e?ui.pedit.id:'')}"><label>Nom<input id="pw-n" required value="${esc(e?.n||'')}"></label><label>Catégorie<select id="pw-cat">${WISH_CAT.map(x=>`<option ${e?.cat===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Prix (€)<input id="pw-price" inputmode="decimal" value="${esc(e?.price??'')}"></label><label>Priorité<select id="pw-prio">${[3,2,1].map(n=>`<option value="${n}" ${+(e?.prio||2)===n?'selected':''}>${['','Basse','Moyenne','Haute'][n]}</option>`).join('')}</select></label><label>Statut<select id="pw-st">${Object.entries(WISH_ST).map(([k,n])=>`<option value="${k}" ${(e?.st||'envie')===k?'selected':''}>${n}</option>`).join('')}</select></label><label>Date d'achat<input id="pw-bought" type="date" value="${esc(e?.bought||'')}"></label><label style="grid-column:1/-1">Lien<input id="pw-url" type="url" value="${esc(e?.url||'')}"></label><label style="grid-column:1/-1">Notes<input id="pw-notes" value="${esc(e?.notes||'')}"></label><button class="btn">${e?'Enregistrer':'Ajouter'}</button>${e?'<button type="button" class="btn x" data-a="pcanceledit">Annuler</button>':''}</form></section>
 <section class="card" style="grid-column:1/-1"><div class="chips" style="margin-bottom:10px"><button class="chip ${f==='all'?'on':''}" data-a="pwf" data-v="all">Tout</button>${Object.entries(WISH_ST).map(([k,n])=>`<button class="chip ${f===k?'on':''}" data-a="pwf" data-v="${k}">${n}</button>`).join('')}</div>
  ${L.map(x=>`<div class="lrow ${x.st==='achete'?'hid':''}"><b>${esc(x.n)}</b><span>${esc(x.cat||'')}${num(x.price)!=null?' · '+kgF(num(x.price))+' €':''} · ${['','priorité basse','priorité moyenne','priorité haute'][+x.prio||2]}${x.bought?' · acheté le '+esc(dFr(x.bought)):''}${safeUrl(x.url)?` · <a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">lien ↗</a>`:''}${x.notes?'<br><small>'+esc(x.notes)+'</small>':''}</span>
   <select data-pwst="${esc(x.id)}" aria-label="Statut">${Object.entries(WISH_ST).map(([k,n])=>`<option value="${k}" ${x.st===k?'selected':''}>${n}</option>`).join('')}</select>${x.cat==='Skincare'&&x.st==='achete'&&!x.sent?`<button class="btn g s" data-a="pwprod" data-id="${esc(x.id)}">→ Mes produits</button>`:''}<button class="btn x s" data-a="pedit" data-c="pwish" data-id="${esc(x.id)}">Modifier</button><button class="btn x s" data-a="pdel" data-c="pwish" data-id="${esc(x.id)}" aria-label="Supprimer">✕</button></div>`).join('')||'<p class="mut">Rien ici.</p>'}</section></div>`}

/* ================= HABITUDES ================= */
const habs=()=>list('phab').filter(h=>!h.arch).sort((a,b)=>(a.at||0)-(b.at||0));
const habDue=(h,d)=>h.freq==='week'?true:!(h.days&&h.days.length)||h.days.includes(d.getDay());
const habDone=(h,k)=>!!((S.phlog[k]||{})[h.id]);
function habWeekN(h,d){const m=mondayOf(d||new Date());let n=0;for(let i=0;i<7;i++)if(habDone(h,dkey(addDays(m,i))))n++;return n}
function habToday(){const d=new Date(),k=dkey(d);return habs().filter(h=>habDue(h,d)).map(h=>({...h,done:habDone(h,k),wn:h.freq==='week'?habWeekN(h):0}))}
function habStreak(h){if(h.freq==='week'){let m=mondayOf(new Date()),n=0;if(habWeekN(h,m)<(+h.target||1))m=addDays(m,-7);while(habWeekN(h,m)>=(+h.target||1)&&n<200){n++;m=addDays(m,-7)}return n}
 let d=new Date(),n=0;const ok=x=>habDone(h,dkey(x));if(!ok(d))d=addDays(d,-1);for(let i=0;i<500;i++){if(!habDue(h,d)){d=addDays(d,-1);continue}if(!ok(d))break;n++;d=addDays(d,-1)}return n}
function habRate(h){const c0=h.at?sod(new Date(h.at)):addDays(new Date(),-29);if(h.freq==='week'){let ok=0,t=0;for(let i=0;i<4;i++){const m=addDays(mondayOf(new Date()),-7*(i+1));if(addDays(m,6)<c0)continue;t++;if(habWeekN(h,m)>=(+h.target||1))ok++}return t?Math.round(ok/t*100):null}
 let ok=0,t=0;for(let i=0;i<30;i++){const d=addDays(new Date(),-i);if(d<c0)break;if(!habDue(h,d))continue;if(i===0&&!habDone(h,dkey(d)))continue;t++;if(habDone(h,dkey(d)))ok++}return t?Math.round(ok/t*100):null}
function tabHabits(){const T=habToday(),e=ui.pedit?.col==='phab'?S.phab[ui.pedit.id]:null,all=list('phab').sort((a,b)=>(a.arch?1:0)-(b.arch?1:0)||(a.at||0)-(b.at||0));
 return`<div class="grid pgrid"><section class="card" style="--c:var(--ok)"><h2>Aujourd'hui</h2>${T.map(h=>`<button class="skl ${h.done?'on':''}" data-a="phtog" data-id="${esc(h.id)}"><i></i><span>${esc(h.icon||'')} <b>${esc(h.n)}</b>${h.freq==='week'?` <small class="mut">${h.wn}/${h.target||1} cette semaine</small>`:''}${h.rem?.app&&h.rem.t?` <small class="mut">· ⏰ ${esc(h.rem.t)}</small>`:''}</span></button>`).join('')||'<p class="mut">Aucune habitude pour aujourd\'hui.</p>'}</section>
 <section class="card"><h2>${e?'Modifier l\'habitude':'Nouvelle habitude'}</h2>${!e?`<div class="chips" style="margin-bottom:10px">${HAB_SUGG.filter(([,n])=>!habs().some(h=>h.n===n)).map(([i,n,f,t])=>`<button class="chip s" data-a="phsugg" data-n="${esc(n)}" data-i="${i}" data-f="${f}" data-t="${t}">${i} ${esc(n)}</button>`).join('')}</div>`:''}
  <form class="form" data-f="ps-hab" data-id="${esc(e?ui.pedit.id:'')}"><label>Nom<input id="ph-n" required value="${esc(e?.n||'')}"></label><label>Emoji<input id="ph-i" maxlength="4" value="${esc(e?.icon||'✅')}"></label><label>Fréquence<select id="ph-f"><option value="day" ${e?.freq!=='week'?'selected':''}>Quotidienne</option><option value="week" ${e?.freq==='week'?'selected':''}>Hebdomadaire</option></select></label><label id="ph-tl" ${e?.freq==='week'?'':'hidden'}>Fois par semaine<input id="ph-t" type="number" min="1" max="7" value="${esc(e?.target||3)}"></label>
  <fieldset style="grid-column:1/-1"><legend>Jours (quotidienne ; aucun coché = tous les jours)</legend><div class="mchk">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" name="ph-days" value="${d}" ${(e?.days||[]).includes(d)?'checked':''}>${DOWL[d]}</label>`).join('')}</div></fieldset>
  <label>Heure du rappel<input id="ph-rt" type="time" value="${esc(e?.rem?.t||'')}"></label><div class="ckl2"><label class="ckl"><input type="checkbox" id="ph-ra" ${e?.rem?.app!==false?'checked':''}>Rappel dans l'appli</label><label class="ckl"><input type="checkbox" id="ph-rc" ${e?.rem?.cal?'checked':''}>Aussi dans Google Agenda</label></div>
  <button class="btn">${e?'Enregistrer':'Ajouter'}</button>${e?'<button type="button" class="btn x" data-a="pcanceledit">Annuler</button>':''}</form></section>
 <section class="card" style="grid-column:1/-1"><h2>Mes habitudes</h2>${all.map(h=>{const r=habRate(h);return`<div class="lrow ${h.arch?'hid':''}"><b>${esc(h.icon||'')} ${esc(h.n)}</b><span>${h.freq==='week'?`${h.target||1}×/semaine · série ${habStreak(h)} sem.`:`${h.days&&h.days.length?h.days.map(d=>DOW[d]).join(' '):'tous les jours'} · série ${habStreak(h)} j`}${r!=null?` · ${r} % sur 30 j`:''}${h.rem?.t?` · rappel ${esc(h.rem.t)}${h.rem.app?'':' (appli coupé)'}${h.rem.cal?' + agenda':''}`:''}</span>
  ${h.rem?.t?`<button class="btn x s" data-a="phrem" data-id="${esc(h.id)}">${h.rem.app?'Couper le rappel':'Activer le rappel'}</button><button class="btn x s" data-a="phcal" data-id="${esc(h.id)}">${h.rem.cal?'Retirer de l\'agenda':'Mettre dans l\'agenda'}</button>`:''}<button class="btn x s" data-a="pharch" data-id="${esc(h.id)}">${h.arch?'Réactiver':'Archiver'}</button><button class="btn x s" data-a="pedit" data-c="phab" data-id="${esc(h.id)}">Modifier</button><button class="btn x s" data-a="pdel" data-c="phab" data-id="${esc(h.id)}" aria-label="Supprimer">✕</button></div>`}).join('')||'<p class="mut">Aucune habitude. Choisis une suggestion ou crée la tienne.</p>'}</section></div>`}
async function habCal(id,on){const h=S.phab[id];if(!h||!mcp)return toast('Google Agenda indisponible');const r={...(h.rem||{})};
 try{if(on&&!r.calId){if(!r.t)return toast('Choisis d\'abord une heure de rappel');const p=(await mcp.callTool('Google Calendar','create_series',{summary:'Rappel : '+(h.icon?h.icon+' ':'')+h.n,time:r.t,minutes:10,days:h.freq==='day'&&h.days&&h.days.length?h.days:[],description:'Habitude MoussHub. Pour arrêter : MoussHub → Perso → Habitudes → Retirer de l\'agenda.'})).payload;r.calId=p.id;r.cal=true;toast('Rappel ajouté à Google Agenda')}
  else if(!on){if(r.calId)await mcp.callTool('Google Calendar','delete_series',{id:r.calId});delete r.calId;r.cal=false;toast('Rappel retiré de Google Agenda')}
  const cur=S.phab[id];if(cur)put('phab',id,{...clone(cur),rem:r})}catch(e){toast('Agenda : '+(e?.code||'erreur'))}}

/* ================= RÉGLAGES ================= */
function vPReglages(){const st=pm(),f=figCfg(),zd=S.pset.zones||{};
 return`<a href="#perso" class="mut" style="text-decoration:none">← Perso</a><h1 style="margin:10px 0 16px">Réglages · Perso</h1><div class="grid pgrid">
 <section class="card"><h2>Ma figurine</h2><form class="form" data-f="ps-fig"><label>Taille (cm)<input id="pfg-h" type="number" min="140" max="215" value="${esc(f.h)}"></label><label>Poids (kg)<input id="pfg-w" type="number" min="40" max="160" value="${esc(f.w)}"></label><label>Musculature<select id="pfg-b">${[1,2,3,4,5].map(n=>`<option value="${n}" ${+f.b===n?'selected':''}>${['','Fine','Légère','Moyenne','Athlétique','Massive'][n]}</option>`).join('')}</select></label>
  <label>Teint<input id="pfg-skin" type="color" value="${esc(f.skinAv||AV_SKIN0)}"></label><div class="row" style="grid-column:1/-1;gap:6px">${AV_SKINS.map(c=>`<button type="button" class="sw" style="background:${c}" data-a="pskin" data-v="${c}" aria-label="Teinte ${c}"></button>`).join('')}</div>
  <label>Cheveux<select id="pfg-hair">${Object.entries(AV_HAIRS).map(([k,n])=>`<option value="${k}" ${(AV_HAIRS[f.hair]?f.hair:'court')===k?'selected':''}>${n}</option>`).join('')}</select></label><label>Couleur des cheveux<input id="pfg-hc" type="color" value="${esc(f.hc)}"></label><label>Couleur du short<input id="pfg-sh" type="color" value="${esc(f.short==='#2e4a7d'||!f.short?'#b3202b':f.short)}"></label>
  <label class="row" style="gap:8px;grid-column:1/-1"><input type="checkbox" id="pfg-voice" ${st.voice?'checked':''} style="width:22px;min-height:22px">Il parle à voix haute (synthèse vocale)</label><button class="btn">Enregistrer</button></form></section>
 <section class="card"><h2>Mon scan 3D</h2><p style="margin:0 0 8px;font-size:15px">${st.glb?`Fichier : <b>${esc(st.glbName||st.glb)}</b>${FG.scanMeta&&FG.scanMeta.id===st.glb?` · ${FG.scanMeta.mb.toFixed(1)} Mo${FG.tris?` · ${Math.round(FG.tris.after/1000)} k triangles${FG.tris.after<FG.tris.before?` (allégé depuis ${Math.round(FG.tris.before/1000)} k)`:''}`:''}`:''}<br>${zd.glb===st.glb&&zd.at?'Zones calibrées ✓':'Zones pas encore calibrées'}`:'Aucun scan choisi.'}</p>
  <p class="mut" style="font-size:14px;margin:0 0 10px">Scanne-toi avec <b>Scaniverse</b> ou <b>Polycam</b> (gratuits), exporte en <b>.glb</b> sans compression, <b>20 Mo maximum conseillés</b> (refusé au-delà de ${GLB_MAX_MB} Mo), et mets-le dans ton dossier Drive « MoussHub ». Sur iPhone, les textures sont réduites à 2048 px et les modèles de plus de 250 000 triangles sont allégés automatiquement.</p>
  <div class="row"><button class="btn g s" data-a="pglblist">Chercher mes fichiers .glb</button>${st.glb?`<button class="btn x s" data-a="pglbreload">Recharger</button><button class="btn x s" data-a="pglbnone">Ne plus utiliser ce scan</button>`:''}</div>
  ${ui.glbList?`<div style="margin-top:10px">${ui.glbList.err?`<p class="perr">${esc(ui.glbList.err)}</p>`:ui.glbList.files.length?ui.glbList.files.map(g=>`<div class="lrow"><b>${esc(g.name)}</b><span>${(g.size/1048576).toFixed(1)} Mo · ${esc(g.folder||'')} · ${esc(fmtD(new Date(g.modified)))}${g.size/1048576>GLB_ADV_MB?' · <span class="warn">lourd</span>':''}</span><button class="btn s" data-a="pglbpick" data-id="${esc(g.id)}" data-n="${esc(g.name)}">Choisir</button></div>`).join(''):'<p class="mut">Aucun fichier .glb trouvé sur ton Drive.</p>'}</div>`:''}
  <form class="row" data-f="ps-glbid" style="margin-top:10px"><input id="pg-id" placeholder="…ou colle le lien Drive du fichier" aria-label="Lien Drive du scan"><button class="btn g s">Utiliser</button></form></section>
 <section class="card"><h2>Objectifs</h2><form class="form" data-f="ps-goals"><label>Salle · semaine de cours<input id="pgo-c" type="number" min="0" max="14" value="${esc(st.goal.cours)}"></label><label>Salle · semaine de travail<input id="pgo-t" type="number" min="0" max="14" value="${esc(st.goal.travail)}"></label><label>Cardio (min / semaine)<input id="pgo-k" type="number" min="0" step="10" value="${esc(st.cardio)}"></label><label>Repos par défaut (s)<input id="pgo-r" type="number" min="15" step="15" value="${esc(st.rest)}"></label>
  <label class="row" style="gap:8px;grid-column:1/-1"><input type="checkbox" id="pgo-rem" ${st.cardioRem?'checked':''} style="width:22px;min-height:22px">Me rappeler le cardio en milieu de semaine si je suis en retard</label>
  <label class="row" style="gap:8px;grid-column:1/-1"><input type="checkbox" id="pgo-ch" ${st.chrono?'checked':''} style="width:22px;min-height:22px">Ajouter le temps de mes séances (salle, boxe, cardio) aux statistiques du Chrono (rubrique « Sport »)</label><button class="btn">Enregistrer</button></form></section>
 <section class="card"><h2>Créneaux habituels</h2><small class="mut">Ils apparaissent dans le Planning, et aucune révision n'y est proposée.</small>${(st.slots||[]).map(s=>`<div class="lrow"><b>${esc(slotLab(s))}</b><span></span><button class="btn x s" data-a="pslotdel" data-id="${esc(s.id)}" aria-label="Supprimer">✕</button></div>`).join('')||'<p class="mut">Aucun créneau.</p>'}
  <form class="form" data-f="ps-slot" style="margin-top:10px"><label>Activité<select id="psl-k">${Object.entries(SLOT_K).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label><label>Nom (facultatif)<input id="psl-lab" placeholder="ex. MMA"></label><label>Jour<select id="psl-d">${[1,2,3,4,5,6,0].map(d=>`<option value="${d}">${DOWL[d]}</option>`).join('')}</select></label><label>Début<input id="psl-s" type="time" value="18:00" required></label><label>Fin<input id="psl-e" type="time" value="19:30" required></label><button class="btn">Ajouter</button></form>
  <h3 style="margin-top:14px">Séance ponctuelle</h3><form class="form" data-f="ps-plan"><label>Activité<select id="ppl-k">${Object.entries(SLOT_K).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label><label>Date<input id="ppl-d" type="date" value="${today()}" required></label><label>Début<input id="ppl-s" type="time" value="18:00" required></label><label>Fin<input id="ppl-e" type="time" value="19:30" required></label><label>Nom<input id="ppl-t" placeholder="ex. Salle · Push"></label><button class="btn">Prévoir</button></form>
  ${list('pplan').filter(p=>p.d>=today()).sort((a,b)=>(a.d+a.s).localeCompare(b.d+b.s)).map(p=>`<div class="lrow"><b>${esc(dFr(p.d))} ${esc(p.s)}–${esc(p.e)}</b><span>${esc(p.t||SLOT_K[p.kind])}</span><button class="btn x s" data-a="pdel" data-c="pplan" data-id="${esc(p.id)}" aria-label="Supprimer">✕</button></div>`).join('')}</section>
 <section class="card"><h2>Export</h2><p style="margin:0 0 10px;font-size:15px">Toutes les données de la section en CSV (un fichier par rubrique), dans un dossier « Exports perso » à côté de tes données sur Drive.</p><button class="btn g" data-a="pexport">Exporter en CSV</button>${ui.pexp?`<p style="margin:8px 0 0">${ui.pexp.url?`✓ ${ui.pexp.n} fichiers : <a href="${esc(ui.pexp.url)}" target="_blank" rel="noopener">ouvrir le dossier ↗</a>`:esc(ui.pexp.err||'Export…')}</p>`:''}</section>
 <section class="card"><h2>Performances</h2><label class="row" style="gap:8px"><input type="checkbox" data-a="peco" ${figEco()?'checked':''} style="width:22px;min-height:22px">3D allégée (moins fluide, mais plus légère pour l'ordinateur)</label>
  <p class="mut" style="font-size:13px;margin:10px 0 0">Diagnostic : appli prête en ${window.__mhReady?(window.__mhReady/1000).toFixed(1)+' s':'—'} · carte graphique : ${esc((FG_GL.name||'inconnue').replace(/ANGLE \((.*)\)/,'$1').slice(0,80))}${_glSoft?' (rendu logiciel, lent)':''} · 3D niveau ${FG.lvl||0}/3${FG.fps?' · '+FG.fps+' img/s':''}${FG.lvlWhy?' ('+esc(FG.lvlWhy)+')':''}</p></section>
 </div>`}

/* ---------- export CSV ---------- */
function csvOf(rows){if(!rows.length)return'';const cols=[...new Set(rows.flatMap(r=>Object.keys(r)))];const cell=(v,c)=>{if(v==null)return'';if(/^(at|start|end|restEnd)$/.test(c)&&typeof v==='number')v=new Date(v).toISOString().replace('T',' ').slice(0,16);if(typeof v==='object')v=JSON.stringify(v);v=String(v);return/[";\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};return[cols.join(';')].concat(rows.map(r=>cols.map(c=>cell(r[c],c)).join(';'))).join('\r\n')}
function exportFiles(){const t=ms=>ms?new Date(ms).toISOString().replace('T',' ').slice(0,16):'';const F={};
 const series=[];list('pws').forEach(w=>(w.items||[]).forEach(it=>(it.sets||[]).forEach((s,j)=>series.push({seance:w.id,date:t(w.start),statut:w.st,exercice:exoName(it.e),exercice_id:it.e,serie:j+1,reps:s.r,kg:s.kg,rpe:s.rpe,validee:s.ok?'oui':'non'}))));
 F['salle-seances.csv']=csvOf(list('pws').map(w=>({id:w.id,debut:t(w.start),fin:t(w.end),duree_min:w.dur,programme:liveTitle(w),statut:w.st,exercices:(w.items||[]).length,notes:w.notes||''})));F['salle-series.csv']=csvOf(series);
 const plain={pbody:'corps-mesures',pfight:'boxe-seances',pcomp:'competitions',pcardio:'cardio',pprod:'skincare-produits',pdlog:'diction-seances',pwish:'achats',phab:'habitudes',pplan:'seances-prevues',pexo:'exercices-perso',pprog:'programmes-perso',pdict:'diction-perso'};
 Object.entries(plain).forEach(([c,n])=>F[n+'.csv']=csvOf(list(c)));
 F['skincare-routines.csv']=csvOf(Object.entries(S.prout||{}).flatMap(([d,v])=>['m','s'].flatMap(m=>Object.keys(v[m]||{}).map(p=>({date:d,moment:m==='m'?'matin':'soir',produit:S.pprod[p]?.n||p})))));
 F['habitudes-journal.csv']=csvOf(Object.entries(S.phlog||{}).flatMap(([d,v])=>Object.keys(v).filter(k=>v[k]).map(h=>({date:d,habitude:S.phab[h]?.n||h}))));
 F['reglages.csv']=csvOf(list('pset'));Object.keys(F).forEach(k=>{if(!F[k])delete F[k]});return F}

/* ---------- carte d'accueil « Aujourd'hui perso » ---------- */
function persoHomeCard(){const lv=liveSess(),tk=today(),pl=persoBusy(tk),H=habToday(),r=routineToday(),cd=cardioDue(),nc=nextComp(),empty=!pl.length&&!H.length&&!r.m.L.length&&!r.s.L.length&&!lv&&!nc;
 const nm=new Date().getHours()<14?'m':'s';
 return`<section class="card wc phome" style="--c:var(--c-perso);grid-column:1/-1">${wh('var(--c-perso)','Aujourd\'hui perso','<a href="#perso" class="btn g s" style="text-decoration:none">Perso</a>')}
 ${lv?`<a href="#p-live" class="pbanner" style="text-decoration:none;margin:0 0 8px"><b>Séance en cours</b><span class="btn s">Reprendre</span></a>`:''}
 ${pl.map(x=>`<div class="blk"><i style="background:var(--warm)"></i><div><b>${hhm(x.s)} – ${hhm(x.e)} · ${esc(x.t)}</b><br><small>${esc(x.sub)}</small></div>${x.kind==='salle'&&!lv?'<button class="btn s" data-a="phomestart">Démarrer</button>':''}</div>`).join('')}
 ${(r[nm].L.length)?`<small class="mut">${nm==='m'?'☀️ Routine du matin':'🌙 Routine du soir'} · ${r[nm].done}/${r[nm].n}</small>${routineList(nm)}`:''}
 ${H.length?`<small class="mut" style="display:block;margin-top:8px">Habitudes</small>${H.map(h=>`<button class="skl ${h.done?'on':''}" data-a="phtog" data-id="${esc(h.id)}" style="--c:var(--ok)"><i></i><span>${esc(h.icon||'')} ${esc(h.n)}${h.freq==='week'?` <small class="mut">${h.wn}/${h.target||1}</small>`:''}</span></button>`).join('')}`:''}
 ${cd?`<p style="margin:8px 0 0;font-size:14px;color:var(--warm)">🏃 ${esc(cd)}</p>`:''}${nc&&dayDiff(parseD(nc.d))<=30?`<p style="margin:6px 0 0;font-size:14px">🥊 ${esc(nc.org||'Compétition')} dans <b>${dayDiff(parseD(nc.d))} j</b></p>`:''}
 ${empty?'<p class="mut" style="margin:0">Rien de prévu. Ajoute tes habitudes, ta routine ou tes créneaux dans <a href="#perso">Perso</a>.</p>':''}</section>`}

/* ================= ACTIONS (clics) ================= */
const MAIN_P=new Set(['pday','pkeep','plancfg','plopen','pnav','pnext','pno','poff','pomocfg','pomotog','prop','pskip','pv']);
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(!/^p/.test(a)||MAIN_P.has(a))return;
 const d=b.dataset,st=pm();const rr=()=>render(true);
 switch(a){
 case'prub':{ui.prub=!ui.prub;const w=document.getElementById('prub');if(w){w.classList.toggle('open',ui.prub);w.querySelector('.prubbtn').setAttribute('aria-expanded',ui.prub);const l=document.getElementById('prub-list');l.hidden=!ui.prub}break}
 case'ptab':{ui.prub=false;const v=d.v||'',same=v&&ui.ptab===v&&route()==='perso';ui.ptab=same?'':v;ui.pedit=null;const go=()=>{if(ui.ptab&&innerWidth<980)document.getElementById('ptabs')?.scrollIntoView({behavior:'smooth',block:'start'})};if(route()!=='perso'){location.hash='perso';setTimeout(go,80)}else{rr();go()}break}
 case'psub':ui.psub=d.v;ui.pedit=null;rr();break;
 case'pback':e.preventDefault();ui.ptab='salle';ui.psub=d.v;location.hash='perso';break;
 case'pfmode':ui.fmode=d.v;FG.sel='';FG.err='';if(d.v!==st.mode)putMain({mode:d.v});ui.pzone='';if(FG.ok)figSetMode(d.v);rr();break;
 case'peco':{const on=b.checked;try{localStorage.setItem('mh-fig-eco',on?'1':'0')}catch(x){}FG.lvl=on?Math.max(FG.lvl||0,2):(_glSoft?2:0);FG.lvlWhy=on?'choisi dans les réglages':'';if(FG.r)figSize();break}case'pfview':if(d.v==='flip'){figView(FG.cam&&FG.ctl&&FG.cam.position.z<FG.ctl.target.z?'front':'back');break}if(d.v==='reset'){FG.sel='';ui.pzone='';figPaint();figPaintZones();figView('front');rr()}else figView(d.v);break;
 case'pf2v':ui.f2v=d.v;rr();break;
 case'pact':if(d.v==='respire')avBreath();else avDo(d.v);break;
 case'pzoom':figZoom(d.v==='in'?1/1.25:1.25);break;
 case'pavretry':AV.err='';AV.missing=false;avLoad();rr();break;
 case'ptroph':ui.ptab=ui.ptab==='troph'?'':'troph';rr();break;
 case'ptrinfo':toast(d.v);break;
 case'psky':{const now=Date.now();ui.skyT=(ui.skyT||[]).filter(t=>now-t<2000);ui.skyT.push(now);if(ui.skyT.length>=3){ui.skyT=[];const o=['matin','jour','soir','nuit'],c=ui.skyOv||skyNow();ui.skyOv=o[(o.indexOf(c)+1)%4];const h=document.getElementById('fig-host');if(h)h.dataset.sky=ui.skyOv;figSky();figReq();easterFound('ciel')}break}
 case'prt':rtCmd(d.v);break;
 case'pheat':ui.pheat=!ui.pheat;FG.heat=ui.pheat;if(FG.ok)figPaint();rr();break;
 case'pzone':ui.pzone=d.z||'';FG.sel=d.z||'';if(FG.ok){figPaint();figPaintZones()}if(!FG.ok||!use3D())rr();else zoneSync();break;
 case'pcal':if(FG.cal){FG.cal=false;figZones()}else figCalStart();rr();break;
 case'pcalk':FG.calKey=d.v;figPaintZones();rr();break;
 case'pcalsave':figCalSave();rr();break;
 case'pcalreset':figCalReset();rr();break;
 case'porient':figOrient(d.v);rr();break;
 case'pscanretry':FG.err='';if(st.glb)figLoadScan(st.glb,true);rr();break;
 case'pstart':startLive(d.p,+d.d||0);break;
 case'phomestart':{const p=progById(st.prog);startLive(p?p.id:'',nextDay(p));break}
 case'plok':{unlockAudio();const i=+d.i,j=+d.j;const w=liveSess();if(!w)break;const dd=clone(S.pws[w.id]);readSetInputs(dd,i);const s=dd.items[i].sets[j];
  if(!(s.r>0)){toast('Indique le nombre de répétitions');break}if(s.kg!=null&&s.kg<0){toast('Charge invalide');break}
  const was=s.ok;s.ok=!was||true;if(was){s.ok=false;put('pws',w.id,dd);rr();break}
  const rest=+dd.items[i].rest||st.rest||90;dd.restEnd=Date.now()+rest*1000;try{localStorage.setItem('mh-rest',String(dd.restEnd))}catch(x){}put('pws',w.id,dd);rr();break}
 case'plset':liveUpd(dd=>{readSetInputs(dd,+d.i);const L=dd.items[+d.i].sets;L.push({...(L.length?{r:L[L.length-1].r,kg:L[L.length-1].kg}:{})})});rr();break;
 case'plrm':{const w=liveSess();if(!w)break;const old=clone(S.pws[w.id]);const name=exoName(old.items[+d.i].e);liveUpd(dd=>dd.items.splice(+d.i,1));rr();
  const prev=document.querySelector('.utoast');if(prev)prev.remove();const t=document.createElement('div');t.className='utoast';t.innerHTML=`<span>${esc(name)} retiré</span><button class="btn s">Annuler</button>`;document.body.append(t);t.querySelector('button').onclick=()=>{put('pws',w.id,old);t.remove();rr()};setTimeout(()=>t.remove(),8000);break}
 case'pladd':openAddEx();break;
 case'paddex':{const w=liveSess();if(!w){toast('Aucune séance en cours');break}liveUpd(dd=>dd.items.push({e:d.v,tr:'8-12',rest:st.rest||90,sets:[{},{},{}]}));document.getElementById('ov').innerHTML='';if(route()!=='p-live')location.hash='p-live';else rr();break}
 case'plrestadd':liveUpd(dd=>{if(dd.restEnd){dd.restEnd+= +d.v*1000;try{localStorage.setItem('mh-rest',String(dd.restEnd))}catch(x){}}});persoTick();break;
 case'plrestskip':liveUpd(dd=>{delete dd.restEnd});try{localStorage.removeItem('mh-rest')}catch(x){}persoTick();break;
 case'plfinish':{const w=liveSess();if(!w)break;const n=(w.items||[]).reduce((x,it)=>x+okSets(it).length,0),ov=document.getElementById('ov');
  ov.innerHTML=`<div class="ov" data-a="close"><div class="md-box" style="max-width:440px"><h2>Terminer la séance ?</h2><p>${n} série${n>1?'s':''} validée${n>1?'s':''} · ${fmtM(Math.round((Date.now()-w.start)/60000))}</p><label class="row" style="gap:8px"><input type="checkbox" id="pl-ch" ${st.chrono?'checked':''} style="width:22px;min-height:22px">Ajouter au Chrono (Sport)</label><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn g" data-a="close">Continuer</button><button class="btn" id="pl-fin">Terminer</button></div></div></div>`;
  ov.querySelector('#pl-fin').onclick=()=>{const c=ov.querySelector('#pl-ch').checked;ov.innerHTML='';finishLive(c)};break}
 case'plquit':{const w=liveSess();if(!w)break;pconfirm('Abandonner la séance en cours ?','Abandonner',()=>{pdel('pws',w.id,'Séance abandonnée');try{localStorage.removeItem('mh-rest')}catch(x){}location.hash='perso'});break}
 case'pwsdel':pconfirm('Supprimer cette séance ?','Supprimer',()=>{pdel('pws',d.v,'Séance supprimée');ui.ptab='salle';ui.psub='suivi';location.hash='perso'});break;
 case'pwsreopen':{if(liveSess()){toast('Termine d\'abord la séance en cours');break}const w=clone(S.pws[d.v]);w.st='live';delete w.end;put('pws',d.v,w);location.hash='p-live';break}
 case'pmf':ui.pmf=d.v;rr();break;
 case'phid':ui.phid=!ui.phid;rr();break;
 case'pexedit':ui.pexEdit=!ui.pexEdit;rr();break;
 case'pexhide':{const id=d.v,o=clone(S.pexo[id]);o.hide=!o.hide;put('pexo',id,o);toast(o.hide?'Exercice masqué':'Exercice affiché');break}
 case'pexreset':pconfirm('Revenir à la fiche d\'origine ?','Revenir',()=>{const o=S.pexo[d.v];pdel('pexo',d.v,'Fiche d\'origine rétablie');if(o&&o.hide)put('pexo',d.v,{hide:true})});break;
 case'pexdel':pconfirm('Supprimer cet exercice ?','Supprimer',()=>{pdel('pexo',d.v,'Exercice supprimé');location.hash='perso'});break;
 case'pprogact':putMain({prog:d.v});toast('Programme actif');break;
 case'pprogcopy':{const p=progById(d.v);if(!p)break;const id=uid();put('pprog',id,{n:p.n.replace(/ \(copie\)$/,'')+' (copie)',d:p.d||'',days:clone(p.days),at:Date.now()});location.hash='p-prog-'+id;break}
 case'pprognew':{const id=uid();put('pprog',id,{n:'Mon programme',d:'',days:[{n:'Jour A',x:[]}],at:Date.now()});location.hash='p-prog-'+id;break}
 case'pprogdel':pconfirm('Supprimer ce programme ?','Supprimer',()=>{pdel('pprog',d.v,'Programme supprimé');if(st.prog===d.v)putMain({prog:'tpl-fb2'});ui.ptab='salle';ui.psub='progs';location.hash='perso'});break;
 case'pprogdelday':pconfirm('Retirer ce jour du programme ?','Retirer',()=>{const p=clone(S.pprog[d.id]);p.days.splice(+d.i,1);put('pprog',d.id,p)});break;
 case'pprogdelx':{const p=clone(S.pprog[d.id]);p.days[+d.i].x.splice(+d.j,1);put('pprog',d.id,p);break}
 case'pprogmv':{const p=clone(S.pprog[d.id]),x=p.days[+d.i].x,j=+d.j;if(j>0){[x[j-1],x[j]]=[x[j],x[j-1]];put('pprog',d.id,p)}break}
 case'pmeas':ui.pmeas=d.v;rr();break;
 case'pedit':ui.pedit={col:d.c,id:d.id};rr();setTimeout(()=>document.querySelector(`form[data-id="${CSS.escape(d.id)}"]`)?.scrollIntoView({behavior:'smooth',block:'center'}),50);break;
 case'pcanceledit':ui.pedit=null;rr();break;
 case'pdel':{const c=d.c,o=S[c]?.[d.id];if(!o)break;const lab={pbody:'Mesure',pfight:'Séance',pcomp:'Compétition',pcardio:'Séance de cardio',pprod:'Produit',pdlog:'Séance de diction',pwish:'Envie',phab:'Habitude',pplan:'Séance prévue'}[c]||'Élément';
  if(c==='phab'&&o.rem?.calId)habCal(d.id,false);pdel(c,d.id,lab+' supprimé'+(/e$/.test(lab)&&!/ance|gne/.test(lab)?'':'')+' ');if(ui.pedit?.id===d.id)ui.pedit=null;break}
 case'pfquick':{const s=(st.slots||[]).find(x=>x.id===d.v);if(!s)break;let dt=new Date();while(dt.getDay()!==+s.dow)dt=addDays(dt,-1);const k=dkey(dt);
  if(list('pfight').some(f=>f.d===k&&f.s===s.s)){toast('Déjà enregistrée pour le '+dFr(k));break}const a0=toMin(s.s),b0=toMin(s.e);put('pfight',uid(),{d:k,s:s.s,disc:s.lab&&FIGHT_DISC.includes(s.lab)?s.lab:(s.kind==='boxe'?'Boxe anglaise':'MMA'),type:'tech',dur:a0!=null&&b0!=null?b0-a0:90,rounds:'',int:6,notes:'',at:Date.now()});if(st.chrono&&a0!=null&&b0!=null)addMin('sport',b0-a0,k);toast('Séance du '+dFr(k)+' ajoutée');break}
 case'pfall':ui.pfAll=1;rr();break;case'pcall':ui.pcAll=1;rr();break;case'phall':ui.phAll=1;rr();break;
 case'prout':{const k=today(),lg=clone(S.prout[k]);lg[d.m]=lg[d.m]||{};if(lg[d.m][d.id])delete lg[d.m][d.id];else lg[d.m][d.id]=true;put('prout',k,lg);break}
 case'pprodfin':{const p=clone(S.pprod[d.id]);p.fin=!p.fin;put('pprod',d.id,p);break}
 case'pdtimer':{unlockAudio();ui.dtim=ui.dtim||{};ui.dtim[d.id]=Date.now()+(+d.v||2)*60000;rr();break}
 case'pddone':ui.ddone=ui.ddone||{};ui.ddone[d.id]=!ui.ddone[d.id];rr();break;
 case'pdhide':{const x=dictList(true).find(y=>y.id===d.id);if(!x)break;if(x.custom)pdel('pdict',d.id,'Exercice supprimé');else{const o=clone(S.pdict[d.id]);o.hide=!o.hide;put('pdict',d.id,o)}break}
 case'precord':unlockAudio();recToggle();break;
 case'pmicretry':try{localStorage.removeItem('mh-mic')}catch(x){}rr();break;
 case'precdel':pconfirm('Supprimer cet enregistrement ?','Supprimer',async()=>{await idbDel('rec',d.v);recRefresh()});break;
 case'pwf':ui.pwf=d.v;rr();break;
 case'pwprod':{const w=S.pwish[d.id];if(!w)break;const pid=uid();put('pprod',pid,{n:w.n,type:'Autre',when:'ms',freq:'daily',open:'',pao:'',price:w.price??'',url:w.url||'',notes:w.notes||'',at:Date.now()});put('pwish',d.id,{...clone(w),sent:pid});ui.ptab='skin';ui.pedit={col:'pprod',id:pid};rr();toast('Ajouté à Mes produits : précise le type et le moment');break}
 case'phtog':{const k=today(),lg=clone(S.phlog[k]);if(lg[d.id])delete lg[d.id];else lg[d.id]=true;put('phlog',k,lg);break}
 case'phsugg':{const f=document.querySelector('form[data-f="ps-hab"]');if(!f)break;const sv=(id,v)=>{const el=document.getElementById(id);if(el){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}};sv('ph-n',d.n);sv('ph-i',d.i);sv('ph-f',d.f);sv('ph-t',+d.t||3);const tl=document.getElementById('ph-tl');if(tl)tl.hidden=d.f!=='week';document.querySelectorAll('[data-a="phsugg"]').forEach(x=>x.classList.toggle('on',x===b));const n=document.getElementById('ph-n');if(n){n.scrollIntoView({block:'center',behavior:'smooth'});n.focus({preventScroll:true})}toast('Vérifie puis touche « Ajouter »');break}
 case'phrem':{const h=clone(S.phab[d.id]);h.rem={...(h.rem||{}),app:!(h.rem||{}).app};put('phab',d.id,h);break}
 case'phcal':habCal(d.id,!(S.phab[d.id]?.rem||{}).cal);break;
 case'pharch':{const h=clone(S.phab[d.id]);h.arch=!h.arch;put('phab',d.id,h);break}
 case'pskin':{const i=document.getElementById('pfg-skin');if(i)i.value=d.v;break}
 case'pglblist':if(!mcp){toast('Connexion Google indisponible');break}ui.glbList={files:[]};toast('Recherche sur Drive…');mcp.callTool('MoussHub','glb_list',{}).then(r=>{ui.glbList={files:r.payload.files||[]};rr()}).catch(x=>{ui.glbList={files:[],err:'Recherche impossible ('+(x?.code||'erreur')+')'};rr()});break;
 case'pglbpick':putMain({glb:d.id,glbName:d.n,mode:'scan'});ui.fmode='scan';ui.glbList=null;FG.err='';FG.scanId='';location.hash='perso';break;
 case'pglbreload':idbDel('glb',st.glb).then(()=>{FG.err='';FG.scan&&FG.scene.remove(FG.scan);FG.scan=null;FG.scanId='';toast('Le scan sera retéléchargé');location.hash='perso';render(true)});break;
 case'pglbnone':pconfirm('Ne plus utiliser ce scan ? (la calibration est gardée)','Retirer',()=>{putMain({glb:'',glbName:'',mode:'sil'});ui.fmode='sil';if(FG.ok)figSetMode('sil')});break;
 case'pslotdel':pconfirm('Supprimer ce créneau habituel ?','Supprimer',()=>{const old=clone(S.pset.main);putMain({slots:(st.slots||[]).filter(s=>s.id!==d.id)});const t=document.createElement('div');t.className='utoast';t.innerHTML='<span>Créneau supprimé</span><button class="btn s">Annuler</button>';document.body.append(t);t.querySelector('button').onclick=()=>{put('pset','main',old);t.remove()};setTimeout(()=>t.remove(),8000)});break;
 case'pexport':{if(!mcp){toast('Connexion Google indisponible');break}ui.pexp={};rr();mcp.callTool('MoussHub','export_csv',{files:exportFiles()}).then(r=>{ui.pexp=r.payload;rr()}).catch(x=>{ui.pexp={err:'Export impossible ('+(x?.code||'erreur')+')'};rr()});break}
 case'psev':{const id=d.id,k=d.k,ev=persoBusy(k).find(x=>x.id===id);if(!ev)break;const ov=document.getElementById('ov');
  ov.innerHTML=`<div class="ov" data-a="close" style="align-items:end"><div class="md-box" style="max-width:460px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(ev.t)}</h2><button class="btn x" data-a="close" aria-label="Fermer">✕</button></div><p>${esc(dFr(k))} · ${hhm(ev.s)} – ${hhm(ev.e)} · ${esc(ev.sub)}</p><div class="row"><a class="btn" href="#perso" data-a="close" style="text-decoration:none">Ouvrir Perso</a>${id.startsWith('s:')?`<button class="btn g" data-a="psevskip" data-k="${k}" data-id="${esc(id.slice(2))}">Pas ce jour-là</button>`:`<button class="btn g" data-a="psevdel" data-id="${esc(id.slice(2))}">Supprimer</button>`}</div></div></div>`;break}
 case'psevskip':{putMain({skip:[...(st.skip||[]),d.k+'|'+d.id]});document.getElementById('ov').innerHTML='';toast('Créneau retiré pour ce jour');break}
 case'psevdel':{document.getElementById('ov').innerHTML='';pdel('pplan',d.id,'Séance prévue supprimée');break}
 }});
let setT=0;
document.addEventListener('input',e=>{const t=e.target;
 const sf=t.closest&&t.closest('form[data-f="ps-sets"]');if(sf){clearTimeout(setT);const i=+sf.dataset.id;setT=setTimeout(()=>liveQuiet(d=>readSetInputs(d,i)),500)}
 if(t.id==='pexq'||t.id==='paq'){ui.pq=t.id==='pexq'?t.value:ui.pq;const q=nrm(t.value);const box=document.getElementById(t.id==='pexq'?'pexl':'paql');box&&box.querySelectorAll('.exr').forEach(r=>{r.style.display=!q||r.dataset.q.includes(q)?'':'none'})}
 if(t.dataset.cal&&t.dataset.cal!=='sym'&&FG.calDraft){const v=+t.value,k=FG.calKey,f={'c-sx':'sx','c-sy':'sy','c-sz':'sz','c-x':'x','c-y':'y','c-z':'z'}[t.dataset.cal];figCalSet(k,o=>{o[f]=v})}});
document.addEventListener('change',e=>{const t=e.target,st=pm();
 if(t.dataset.cal==='sym'){FG.calSym=t.checked;figPaintZones()}
 if(t.dataset.pwk!==undefined){const wk={...(st.wk||{})};if(t.value)wk[t.dataset.pwk]=t.value;else delete wk[t.dataset.pwk];putMain({wk})}
 if(t.dataset.pf==='peq'){ui.peq=t.value;render(true)}
 if(t.dataset.plrest!==undefined)liveQuiet(d=>{d.items[+t.dataset.plrest].rest=+t.value});
 if(t.dataset.pwst){const w=clone(S.pwish[t.dataset.pwst]);w.st=t.value;if(t.value==='achete'&&!w.bought)w.bought=today();put('pwish',t.dataset.pwst,w)}
 if(t.dataset.prec&&t.files&&t.files[0]){const f=t.files[0];if(f.size>40*1048576){toast('Fichier trop lourd (40 Mo max)');return}const tt=Date.now();idbPut('rec',String(tt),{blob:f,t:tt,imp:1}).then(recRefresh)}
 const f=t.closest&&t.closest('form[data-f="ps-sets"]');if(f){const i=+f.dataset.id;liveQuiet(d=>readSetInputs(d,i))}});

/* ================= FORMULAIRES ================= */
document.addEventListener('submit',e=>{const fm=e.target,f=fm.dataset.f||'';if(!f.startsWith('ps-'))return;e.preventDefault();
 const v=id=>(document.getElementById(id)?.value||'').trim(),chk=id=>!!document.getElementById(id)?.checked,boxes=n=>[...fm.querySelectorAll(`input[name="${n}"]:checked`)].map(x=>x.value),id0=fm.dataset.id||'',st=pm();
 const save=(c,obj,msg)=>{const id=id0||uid();put(c,id,{...(id0?clone(S[c][id0]):{at:Date.now()}),...obj});ui.pedit=null;toast(msg||(id0?'Enregistré':'Ajouté'));return id};
 switch(f){
 case'ps-exo':{const n=v('px-n');if(!n)return;const m=boxes('px-m');if(!m.length){toast('Choisis au moins un muscle principal');return}
  const o={n,eq:v('px-eq'),inc:num(v('px-inc'))??2.5,m,s:boxes('px-s').filter(x=>!m.includes(x)),st:v('px-st').split('\n').map(x=>x.trim()).filter(Boolean),er:v('px-er').split('\n').map(x=>x.trim()).filter(Boolean),va:v('px-va').split('\n').map(x=>x.trim()).filter(Boolean)};
  if(id0){put('pexo',id0,{...clone(S.pexo[id0]),...o});ui.pexEdit=false;toast('Exercice enregistré')}else{const id='c-'+uid();put('pexo',id,{...o,custom:true,at:Date.now()});ui.pexOpen=false;location.hash='p-exo-'+id;toast('Exercice ajouté')}break}
 case'ps-progname':{const p=clone(S.pprog[id0]);p.n=v('pp-n')||p.n;p.d=v('pp-d');put('pprog',id0,p);toast('Renommé');break}
 case'ps-progday':{const n=v('ppd-n');if(!n)return;const p=clone(S.pprog[id0]);p.days=p.days||[];p.days.push({n,x:[]});put('pprog',id0,p);break}
 case'ps-progx':{const i=+fm.dataset.i,p=clone(S.pprog[id0]);const s=Math.max(1,Math.min(10,+v('ppx-s-'+i)||3));p.days[i].x.push([v('ppx-e-'+i),s,v('ppx-r-'+i)||'8-12',Math.max(15,+v('ppx-rest-'+i)||90)]);put('pprog',id0,p);break}
 case'ps-body':{const d=v('pb-d');if(!d)return;const o={d,notes:v('pb-notes')};let any=false;MEAS.forEach(([k])=>{const x=num(v('pb-'+k));if(x!=null){if(x<=0||x>400){any=null;return}o[k]=x;if(any!==null)any=true}else o[k]=''});if(any===null){toast('Valeur invalide');return}if(!any){toast('Indique au moins une mesure');return}save('pbody',o);break}
 case'ps-fight':{const d=v('pf-d');if(!d)return;const dur=+v('pf-dur');if(!(dur>0)){toast('Durée invalide');return}const isNew=!id0;save('pfight',{d,s:v('pf-s'),disc:v('pf-disc'),type:v('pf-type'),dur,rounds:v('pf-rounds'),int:Math.max(1,Math.min(10,+v('pf-int')||5)),notes:v('pf-notes')});if(isNew&&st.chrono)addMin('sport',dur,d);break}
 case'ps-comp':{const d=v('pc-d');if(!d)return;save('pcomp',{d,org:v('pc-org'),disc:v('pc-disc'),cat:v('pc-cat'),opp:v('pc-opp'),res:v('pc-res'),notes:v('pc-notes')});break}
 case'ps-cardio':{const d=v('pk2-d'),dur=+v('pk2-dur');if(!d||!(dur>0)){toast('Durée invalide');return}const dist=num(v('pk2-dist'));if(dist!=null&&dist<0){toast('Distance invalide');return}const isNew=!id0;save('pcardio',{d,type:v('pk2-type'),dur,dist:dist??'',int:+v('pk2-int')||3,notes:v('pk2-notes')});if(isNew&&st.chrono)addMin('sport',dur,d);break}
 case'ps-prod':{const n=v('pp2-n');if(!n)return;const fr=v('pp2-freq'),days=boxes('pp2-days').map(Number);if(fr==='days'&&!days.length){toast('Coche au moins un jour');return}save('pprod',{n,type:v('pp2-type'),when:v('pp2-when'),freq:fr,days,open:v('pp2-open'),pao:v('pp2-pao'),price:num(v('pp2-price'))??'',url:v('pp2-url'),notes:v('pp2-notes')});ui.pprodOpen=false;break}
 case'ps-dlog':{const k=today(),T=dictToday(),done=Object.keys(ui.ddone||{}).filter(x=>ui.ddone[x]);put('pdlog',uid(),{d:k,ex:done.length?done:T.map(x=>x.id),min:Math.max(1,+v('pd-min')||10),score:+v('pd-score')||3,notes:v('pd-notes'),at:Date.now()});ui.ddone={};toast('Séance de diction enregistrée');break}
 case'ps-dict':{const n=v('pdx-n'),tx=v('pdx-tx');if(!n||!tx)return;put('pdict','c-'+uid(),{custom:true,c:v('pdx-c'),n,min:Math.max(1,+v('pdx-min')||3),tx,say:v('pdx-say'),at:Date.now()});toast('Exercice ajouté');break}
 case'ps-budget':putMain({budget:Math.max(0,num(v('pw-bud'))||0)});toast('Budget réglé');break;
 case'ps-wish':{const n=v('pw-n');if(!n)return;const stt=v('pw-st');let b=v('pw-bought');if(stt==='achete'&&!b)b=today();const pr=num(v('pw-price'));if(pr!=null&&pr<0){toast('Prix invalide');return}save('pwish',{n,cat:v('pw-cat'),price:pr??'',prio:+v('pw-prio')||2,st:stt,bought:b,url:v('pw-url'),notes:v('pw-notes')});break}
 case'ps-hab':{const n=v('ph-n');if(!n)return;const fr=v('ph-f'),t=v('ph-rt'),old=id0?S.phab[id0]:null,wantCal=chk('ph-rc');
  const rem={...(old?.rem||{}),t,app:chk('ph-ra')&&!!t};if(!t)rem.cal=!!old?.rem?.calId;
  const id=save('phab',{n,icon:v('ph-i'),freq:fr,target:Math.max(1,Math.min(7,+v('ph-t')||3)),days:fr==='day'?boxes('ph-days').map(Number):[],rem});
  const changed=old&&old.rem?.calId&&(old.rem.t!==t||JSON.stringify(old.days||[])!==JSON.stringify(fr==='day'?boxes('ph-days').map(Number):[]));
  (async()=>{if(changed||(!wantCal&&old?.rem?.calId))await habCal(id,false);if(wantCal&&t)await habCal(id,true)})();break}
 case'ps-fig':{const h=+v('pfg-h'),w=+v('pfg-w');if(!(h>=140&&h<=215)||!(w>=40&&w<=160)){toast('Taille ou poids hors limites');return}const sk=v('pfg-skin').toLowerCase();put('pset','fig',{...clone(S.pset.fig||{}),h,w,b:+v('pfg-b')||3,skin:sk===AV_SKIN0?'#a0663f':sk,skinAv:sk===AV_SKIN0?'':sk,hair:v('pfg-hair'),hc:v('pfg-hc'),short:v('pfg-sh')});const vo=!!document.getElementById('pfg-voice')?.checked;if(vo!==!!st.voice)putMain({voice:vo});if(FG.ok)setTimeout(()=>{if(FG.sil)figBuildSil();avStyle()},0);toast('Figurine enregistrée');break}
 case'ps-glbid':{const s=v('pg-id'),m=/[-\w]{25,}/.exec(s);if(!m){toast('Lien ou identifiant Drive non reconnu');return}putMain({glb:m[0],glbName:'Fichier Drive',mode:'scan'});ui.fmode='scan';FG.err='';FG.scanId='';location.hash='perso';break}
 case'ps-goals':putMain({goal:{cours:Math.max(0,+v('pgo-c')||0),travail:Math.max(0,+v('pgo-t')||0)},cardio:Math.max(0,+v('pgo-k')||0),rest:Math.max(15,+v('pgo-r')||90),cardioRem:chk('pgo-rem'),chrono:chk('pgo-ch')});toast('Objectifs enregistrés');break;
 case'ps-slot':{const s=v('psl-s'),en=v('psl-e');if(!s||!en||toMin(en)<=toMin(s)){toast('Heures invalides');return}putMain({slots:[...(st.slots||[]),{id:uid(),kind:v('psl-k'),lab:v('psl-lab'),dow:+v('psl-d'),s,e:en}]});toast('Créneau ajouté');break}
 case'ps-plan':{const d=v('ppl-d'),s=v('ppl-s'),en=v('ppl-e');if(!d||toMin(en)<=toMin(s)){toast('Heures invalides');return}put('pplan',uid(),{d,s,e:en,kind:v('ppl-k'),t:v('ppl-t'),at:Date.now()});toast('Séance prévue');break}
 case'ps-lnotes':liveUpd(d=>{d.notes=v('pl-notes')});toast('Note enregistrée');break;
 case'ps-sets':break;
 }});
(function(){if(navigator.mediaDevices&&window.indexedDB)setTimeout(()=>{idbKeys('rec').then(k=>{if(k.length)recRefresh()})},1500)})();
/* ================= Figurine : réglages d'apparence ================= */
const AV_SKIN0='#c78a60',AV_SKINS=['#f1d2bb','#e0ae8a','#c78a60','#a2643f','#7a462a','#53301d'],AV_HAIRS={court:'Courts',rase:'Rasés',crane:'Crâne rasé'};

/* ================= Créneaux : correction des anciens réglages par défaut ================= */
let pMigDone=false;
function persoMig(){if(pMigDone||!synced)return;pMigDone=true;const m=S.pset.main;if(!m||!Array.isArray(m.slots))return;
 const OLD={'mma-lun':'1|10:00|12:00','mma-jeu':'4|14:00|16:00'},isOld=s=>s&&s.kind==='mma'&&OLD[s.id]===`${s.dow}|${s.s}|${s.e}`;
 if(!m.slots.some(isOld))return;const keep=m.slots.filter(s=>!isOld(s)),add=(PD.slots||[]).filter(n=>!keep.some(s=>s.id===n.id));putMain({slots:[...keep,...add]})}

/* ================= Niveau, quêtes, trophées ================= */
const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function heroLine(){const h=new Date().getHours(),Q=questsToday(),left=Q.filter(q=>!q.done).length;
 const d=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});return d.charAt(0).toUpperCase()+d.slice(1)+' · '+(left?`${left} chose${left>1?'s':''} au programme`:(Q.length?'tout est fait':'journée libre'))}
function xpTotal(){let x=0;sessions().forEach(()=>x+=60);list('pfight').forEach(()=>x+=50);list('pcardio').forEach(c=>x+=Math.min(120,+c.dur||0));
 Object.values(S.phlog||{}).forEach(l=>{x+=Object.values(l||{}).filter(Boolean).length*10});
 Object.values(S.prout||{}).forEach(d=>{['m','s'].forEach(m=>{x+=Object.values((d||{})[m]||{}).filter(Boolean).length*3})});
 list('pdlog').forEach(()=>x+=25);x+=lsGet('mh-breath',0)*10;x+=Object.keys(lsGet('mh-qdone',{})).length*0;return x}
const LV_T=[[1,'Débutant'],[3,'Motivé'],[5,'Régulier'],[8,'Athlète'],[12,'Guerrier'],[16,'Champion'],[20,'Légende']];
function xpInfo(){const xp=xpTotal(),lv=Math.floor((Math.sqrt(1+8*xp/100)-1)/2)+1,base=100*(lv-1)*lv/2,nxt=100*lv*(lv+1)/2;let title='';LV_T.forEach(([n,t])=>{if(lv>=n)title=t});
 return{xp,lv,title,next:nxt-xp,pct:Math.round((xp-base)/(nxt-base)*100)}}
function questsToday(){const k=today(),Q=[],h=new Date().getHours();
 const H=habToday();if(H.length)Q.push({id:'hab',ic:'✅',t:`Coche tes habitudes`,sub:`${H.filter(x=>x.done).length}/${H.length} faites`,done:H.every(x=>x.done),xp:20,tab:'habits'});
 const r=routineToday(),m=h<14?r.m:r.s;if(m.n)Q.push({id:'skin'+(h<14?'m':'s'),ic:'🧴',t:`Routine skincare du ${h<14?'matin':'soir'}`,sub:`${m.done}/${m.n} étapes`,done:m.done>=m.n,xp:15,tab:'skin'});
 const moved=sessions().some(w=>dkey(new Date(w.start))===k)||list('pfight').some(f=>f.d===k)||list('pcardio').some(c=>c.d===k),pl=persoBusy(k).filter(x=>!x.done);
 Q.push({id:'move',ic:'💪',t:pl.length?`Séance prévue : ${pl[0].t}`:'Bouge au moins 20 minutes',sub:pl.length?`${hhm(pl[0].s)}–${hhm(pl[0].e)}`:'salle, boxe ou cardio',done:moved,xp:40,tab:pl.length&&/mma|boxe/.test(pl[0].kind||'')?'boxe':pl.length&&pl[0].kind==='cardio'?'cardio':'salle'});
 const dd=new Date().getDate()%2;
 if(dd)Q.push({id:'dict',ic:'🗣️',t:'5 minutes de diction',sub:dictStreak()?`série de ${dictStreak()} j`:'',done:list('pdlog').some(x=>x.d===k),xp:25,tab:'diction'});
 else Q.push({id:'breath',ic:'🌬️',t:'Une minute de respiration',sub:'avec ta figurine',done:lsGet('mh-breath-d','')===k,xp:10,act:'pbreath'});
 return Q}
function trophies(){const ses=sessions().length,F=list('pfight').length,C=list('pcardio'),km=C.reduce((a,c)=>a+(num(c.dist)||0),0),min=C.reduce((a,c)=>a+(+c.dur||0),0),eggs=lsGet('mh-eggs',[]);
 const hs=habs().reduce((a,h)=>Math.max(a,habStreak(h)),0);
 return[['first','🥇','Première séance','Terminer une séance de salle',ses>=1],['s10','💯','Habitué','10 séances de salle',ses>=10],['s50','🏛️','Pilier de la salle','50 séances de salle',ses>=50],
  ['f10','🥊','Combattant','10 entraînements de boxe ou MMA',F>=10],['comp','🏆','Compétiteur','Un résultat de compétition',list('pcomp').some(c=>COMP_RES.includes(c.res))],
  ['mara','🏃','Marathonien','42,2 km de cardio au total',km>=42.2],['h10','⏱️','Endurant','10 heures de cardio',min>=600],
  ['skin7','✨','Peau nette','Routine skincare 7 jours de suite',routineStreak()>=7],['dict7','🗣️','Orateur','Diction 7 jours de suite',dictStreak()>=7],
  ['hab14','✅','Discipliné','Une habitude tenue 14 fois de suite',hs>=14],['zen','🧘','Zen','10 respirations guidées',lsGet('mh-breath',0)>=10],
  ['lv10','⭐','Niveau 10','Atteindre le niveau 10',xpInfo().lv>=10],['egg','🥚','Curieux','Trouver un secret caché',eggs.length>=1],['egg5','🕵️','Détective','Trouver les 6 secrets',eggs.length>=6]].map(([id,i,n,d,ok])=>({id,i,n,d,ok:!!ok}))}
function trophyPanel(){const T=trophies(),eggs=lsGet('mh-eggs',[]).length;return`<section class="card ptroph" id="ptroph"><div class="row" style="justify-content:space-between"><h2 style="margin:0">🏆 Trophées</h2><small>${T.filter(t=>t.ok).length}/${T.length} · secrets ${eggs}/6</small></div>
 <div class="trg">${T.map(t=>`<button class="tr ${t.ok?'on':''}" data-a="ptrinfo" data-v="${esc(t.n+' : '+t.d+(t.ok?' ✓':''))}"><span>${t.i}</span><small>${esc(t.n)}</small></button>`).join('')}</div>
 <p class="mut" style="font-size:13px;margin:10px 0 0">Des secrets se cachent dans ta figurine et dans le ciel… À toi de les trouver.</p></section>`}
function questFx(){if(route()==='perso')render(true)}
/* fêtes : quête finie, trophée débloqué, niveau gagné */
function checkRewards(){if(!synced)return;const k=today(),Q=questsToday(),seen=lsGet('mh-q-'+k,null),T=trophies().filter(t=>t.ok).map(t=>t.id),tseen=lsGet('mh-troph',null),lv=xpInfo().lv,lseen=lsGet('mh-lv',null);
 if(seen===null||tseen===null||lseen===null){lsSet('mh-q-'+k,Q.filter(q=>q.done).map(q=>q.id));lsSet('mh-troph',T);lsSet('mh-lv',lv);return}
 const nq=Q.filter(q=>q.done&&!seen.includes(q.id)),nt=T.filter(t=>!tseen.includes(t));
 if(nq.length){lsSet('mh-q-'+k,[...seen,...nq.map(q=>q.id)]);toast(`✨ Quête réussie : ${nq[0].t} (+${nq[0].xp} XP)`);avDo(Q.every(q=>q.done)?'victoire':'flex',{quiet:true});confetti(null,Q.every(q=>q.done)?140:60)}
 if(nt.length){lsSet('mh-troph',T);const t=trophies().find(x=>x.id===nt[0]);setTimeout(()=>{toast(`🏆 Trophée débloqué : ${t.n}`);avDo('victoire');confetti(null,120)},nq.length?2400:0)}
 if(lv>lseen){lsSet('mh-lv',lv);setTimeout(()=>{avSay(`Niveau ${lv} ! ${xpInfo().title} 🎉`);confetti(null,100)},800)}else if(lv<lseen)lsSet('mh-lv',lv)}
/* ================= Secrets ================= */
function easterFound(k){const e=lsGet('mh-eggs',[]);if(e.includes(k))return;e.push(k);lsSet('mh-eggs',e);setTimeout(()=>{toast(`🥚 Secret trouvé ! (${e.length}/6)`);confetti(null,90)},300)}
function nightEgg(){const h=new Date().getHours();if(h>=0&&h<5&&!ui.nightEgg){ui.nightEgg=1;easterFound('nuit')}}
let keyBuf='';const KONAMI='ArrowUpArrowUpArrowDownArrowDownArrowLeftArrowRightArrowLeftArrowRightba';
document.addEventListener('keydown',e=>{if(route()!=='perso'||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))return;keyBuf=(keyBuf+e.key).slice(-60);
 if(keyBuf.endsWith(KONAMI)){keyBuf='';AV.disco=performance.now()+10000;avDo('danse',{dur:9.5});avSay('🪩 Mode disco activé !');easterFound('konami')}
 else if(keyBuf.toLowerCase().endsWith('mouss')){keyBuf='';avDo('flex',{quiet:true});avSay('C\'est moi ! 😎');easterFound('nom')}});
function prubClose(){if(!ui.prub)return;ui.prub=false;const w=document.getElementById('prub');if(w){w.classList.remove('open');w.querySelector('.prubbtn').setAttribute('aria-expanded','false');document.getElementById('prub-list').hidden=true}}
document.addEventListener('pointerdown',e=>{if(ui.prub&&!e.target.closest('#prub'))prubClose()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')prubClose()});
document.addEventListener('click',e=>{if(e.target.closest('[data-a="pbreath"]')){e.preventDefault();const h=document.getElementById('fig-host');if(h)h.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>avBreath(),400)}});
function breathDone(){lsSet('mh-breath',lsGet('mh-breath',0)+1);lsSet('mh-breath-d',today());checkRewards();questFx()}

/* ================= Minuteur de rounds (boxe) avec combos annoncés ================= */
const COMBOS=['Jab','Jab, cross','Jab, cross, crochet','Double jab, cross','Cross, crochet, cross','Uppercut, crochet','Jab, cross, low kick','Esquive, cross','Crochet au corps, crochet à la tête','Jab, jab, cross, crochet','Low kick','Middle kick','Genou !','Sprawl !','Jab, cross, esquive, cross','Uppercut, uppercut, crochet'];
const RT={on:false,ph:'',n:0,end:0,iv:0,next:0,combo:''};
function rtCfg(){return{r:3,rd:180,rs:60,voix:true,...(pm().rt||{})}}
function rtSpeak(t){if(!rtCfg().voix||!('speechSynthesis'in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.rate=1.15;speechSynthesis.speak(u)}catch(e){}}
function rtBell(n=1){try{unlockAudio();if(!actx)return;for(let i=0;i<n;i++){const o=actx.createOscillator(),g=actx.createGain(),t0=actx.currentTime+i*.28;o.type='triangle';o.frequency.value=1318;g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.4,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+.9);o.connect(g);g.connect(actx.destination);o.start(t0);o.stop(t0+.95)}}catch(e){}}
function rtCmd(c){const cf=rtCfg();
 if(c==='start'){unlockAudio();Object.assign(RT,{on:true,ph:'prep',n:1,end:Date.now()+5000,next:0,combo:'Prépare-toi'});rtSpeak('Prêt ? Ça commence dans 5 secondes');clearInterval(RT.iv);RT.iv=setInterval(rtTick,250)}
 else if(c==='stop'){RT.on=false;clearInterval(RT.iv);try{speechSynthesis.cancel()}catch(e){}}
 else if(c==='voix')putMain({rt:{...cf,voix:!cf.voix}});
 else if(/^[rds][+-]$/.test(c)){const k={r:'r',d:'rd',s:'rs'}[c[0]],st={r:1,rd:30,rs:15}[k],mn={r:1,rd:30,rs:15}[k],mx={r:15,rd:600,rs:180}[k];putMain({rt:{...cf,[k]:Math.max(mn,Math.min(mx,cf[k]+(c[1]==='+'?st:-st)))}})}
 rtShow(true)}
function rtTick(){const cf=rtCfg(),now=Date.now();if(!RT.on){clearInterval(RT.iv);return}
 if(now>=RT.end){if(RT.ph==='prep'||RT.ph==='rest'){RT.ph='round';RT.end=now+cf.rd*1000;RT.next=now+2500;rtBell(1);rtSpeak('Round '+RT.n);RT.combo='Round '+RT.n}
  else{rtBell(3);if(RT.n>=cf.r){RT.on=false;RT.combo='Terminé, bravo ! 🎉';rtSpeak('Terminé, bravo !');clearInterval(RT.iv);avDo('victoire',{quiet:true});confetti(null,120)}else{RT.ph='rest';RT.n++;RT.end=now+cf.rs*1000;RT.combo='Repos, respire';rtSpeak('Repos')}}}
 else if(RT.ph==='round'&&now>=RT.next){RT.combo=pick(COMBOS);rtSpeak(RT.combo);RT.next=now+3500+Math.random()*3500;if(AV.ready&&!AV.act)avDo('garde',{quiet:true})}
 else if(RT.ph==='round'&&RT.end-now<10500&&RT.end-now>10000){rtSpeak('Dix secondes !')}
 rtShow()}
function rtShow(full){const el=document.getElementById('prt');if(!el)return;const cf=rtCfg(),b=el.querySelector('.rtbig b'),key=RT.on+'|'+RT.ph+'|'+RT.n;
 if(full||!b||el.dataset.k!==key){el.outerHTML=roundCard();const n=document.getElementById('prt');if(n)n.dataset.k=key;return}
 b.textContent=mmss(Math.max(0,RT.end-Date.now()));const sp=el.querySelector('.rtbig span');if(sp.textContent!==RT.combo)sp.textContent=RT.combo}
function roundCard(){const cf=rtCfg(),left=RT.on?Math.max(0,RT.end-Date.now()):0,cls=RT.on?RT.ph:'';
 return`<section class="card prt ${cls}" id="prt"><div class="row" style="justify-content:space-between"><h2 style="margin:0">⏱️ Minuteur de rounds</h2><button class="chip ${cf.voix?'on':''}" data-a="prt" data-v="voix" title="Combos annoncés à voix haute">🔊 Voix</button></div>
 ${RT.on||RT.combo?`<div class="rtbig"><small>${RT.on?(RT.ph==='round'?'Round '+RT.n+' / '+cf.r:RT.ph==='rest'?'Repos · ensuite round '+RT.n:'Préparation'):''}</small><b>${RT.on?mmss(left):'—'}</b><span>${esc(RT.combo||'')}</span></div>`:''}
 ${RT.on?`<button class="btn bad" data-a="prt" data-v="stop">■ Arrêter</button>`:`<div class="rtset">${[['r','Rounds',cf.r],['d','Round',mmss(cf.rd*1000)],['s','Repos',mmss(cf.rs*1000)]].map(([k,n,v])=>`<div><small>${n}</small><div class="row"><button class="stepb" data-a="prt" data-v="${k}-" aria-label="moins">−</button><b>${v}</b><button class="stepb" data-a="prt" data-v="${k}+" aria-label="plus">+</button></div></div>`).join('')}</div><button class="btn" data-a="prt" data-v="start">▶ Lancer</button>`}
 <small class="mut" style="display:block;margin-top:8px">Les combos sont annoncés au hasard pendant le round (jab, cross, crochet, low kick…). Garde l'écran allumé.</small></section>`}

document.addEventListener('change',e=>{if(e.target.id==='ph-f'){const tl=document.getElementById('ph-tl');if(tl)tl.hidden=e.target.value!=='week'}});
window.MHP={RM,roomBuild,roomDo,figMini,figPaint,avPose,IKP,POSES,xpInfo,questsToday,trophies,AV,avDo,RT,rtCmd,liveQuiet,FG,exoList,sessions,liveSess,muscleSets,weekType,persoBusy,routineStreak,habStreak,habRate,exportFiles,suggest,records};
