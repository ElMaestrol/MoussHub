(function(){var VER='@@VER@@',d=document;window.MH_BOOT=1;
function idb(){return new Promise(function(ok,ko){try{var r=indexedDB.open('mh-boot',1);r.onupgradeneeded=function(){r.result.createObjectStore('a')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){ko(r.error)}}catch(e){ko(e)}})}
function get(db,k){return new Promise(function(ok){try{var q=db.transaction('a').objectStore('a').get(k);q.onsuccess=function(){ok(q.result)};q.onerror=function(){ok(null)}}catch(e){ok(null)}})}
function put(db,k,v){try{db.transaction('a','readwrite').objectStore('a').put(v,k)}catch(e){}}
function run(n){return new Promise(function(ok){var s=d.createElement('script');for(var i=0;i<n.attributes.length;i++)s.setAttribute(n.attributes[i].name,n.attributes[i].value);
 if(n.src){var done=false,f=function(){if(!done){done=true;ok()}};s.async=false;s.onload=f;s.onerror=f;setTimeout(f,12000);d.body.appendChild(s)}else{s.text=n.textContent;d.body.appendChild(s);ok()}})}
// installe l'appli dans la page : styles, puis contenu, puis scripts exécutés dans l'ordre
async function inject(html){var x=new DOMParser().parseFromString(html,'text/html'),sp=d.getElementById('splash');
 for(var a of x.documentElement.attributes)d.documentElement.setAttribute(a.name,a.value);for(var b of x.body.attributes)d.body.setAttribute(b.name,b.value);
 var hs=[];Array.from(x.head.children).forEach(function(n){if(n.tagName==='SCRIPT')hs.push(n);else if(n.tagName!=='TITLE'&&!(n.tagName==='META'&&/charset|viewport/i.test(n.outerHTML)))d.head.appendChild(d.importNode(n,true))});
 for(var h of hs)await run(h);
 var ns=Array.from(x.body.childNodes);for(var n of ns){if(n.nodeType!==1)continue;if(n.tagName==='SCRIPT'){await run(n)}else{d.body.insertBefore(d.importNode(n,true),sp)}}
 d.documentElement.style.background='';d.body.style.background=''}
function fetchApp(){return new Promise(function(ok,ko){if(!window.google||!google.script||!google.script.run)return ko(new Error('google.script indisponible'));
 google.script.run.withSuccessHandler(ok).withFailureHandler(ko).appHtml()})}
function fail(e){console.error(e);var m=String(e&&e.message||e);
 mhSplashErr(/App/.test(m)&&/introuvable|not found|No HTML|aucun fichier/i.test(m)?'Il manque le fichier « App » dans ton projet Apps Script (voir les étapes d\u2019installation).':'Chargement impossible : '+m.replace(/</g,'&lt;'),function(){idb().then(function(db){put(db,'app',null)}).catch(function(){});location.reload()})}
(async function(){mhSplash(12,'Échauffement…');var db=null,c=null;try{db=await idb();c=await get(db,'app')}catch(e){}
 var html=null;
 if(c&&c.v===VER&&c.html){html=c.html;mhSplash(45,'Mise en garde…')}
 else{mhSplash(40,c?'Nouvelle version, installation…':'Chargement de l\u2019appli…',1);
  try{html=await fetchApp()}catch(e){if(c&&c.html){html=c.html}else return fail(e)}
  if(db&&html)put(db,'app',{v:VER,html:html,at:Date.now()});mhSplash(48,'Mise en garde…')}
 try{mhSplash(55,'Synchronisation de tes données…',1);await inject(html);mhSplash(75,'Synchronisation de tes données…',1)}
 catch(e){if(db)put(db,'app',null);fail(e)}})()})();
