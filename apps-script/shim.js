/* MoussHub : passerelle Google Apps Script.
   Elle donne à l'appli les mêmes fonctions que dans Claude (db et connecteurs),
   mais branchées sur ton compte Google. */
{
const run = (fn, ...args) => new Promise((ok, ko) => google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[fn](...args));
const COLS = ['subjects', 'prog', 'fiches', 'tasks', 'days', 'grades', 'apps', 'meta', 'notes', 'cards',
  'pset', 'pexo', 'pprog', 'pws', 'pbody', 'pfight', 'pcomp', 'pcardio', 'pprod', 'prout', 'pdict', 'pdlog', 'pwish', 'phab', 'phlog', 'pplan'];
let cache = null, loading = null;
const listeners = {};
const snap = (c, fromCache) => {
  const o = (cache && cache[c]) || {};
  return { docs: Object.keys(o).map(id => ({ id, exists: true, data: () => o[id], metadata: { fromCache, hasPendingWrites: false } })), metadata: { fromCache, hasPendingWrites: false } };
};
const emit = fromCache => COLS.forEach(c => (listeners[c] || []).forEach(l => l.next(snap(c, fromCache))));
let pending = 0, wseq = 0, lastJ = null;
async function refresh() {
  if (loading) return loading;
  const seq0 = wseq;
  loading = run('getAll').then(j => {
    // une écriture a eu lieu depuis le lancement (ou attend encore) : cette réponse est périmée
    if (pending || Object.keys(outbox).length || wseq !== seq0) return;
    if (j === lastJ) return; // rien n'a changé depuis la dernière synchro : on ne redessine pas
    lastJ = j;
    cache = JSON.parse(j);
    try { localStorage.setItem('mh-cache', j); } catch (e) {}
    emit(false);
  }).catch(e => COLS.forEach(c => (listeners[c] || []).forEach(l => l.error && l.error({ code: 'unavailable', message: String(e) })))).finally(() => { loading = null; });
  return loading;
}
try { const j = localStorage.getItem('mh-cache'); if (j) cache = JSON.parse(j); } catch (e) {}
setInterval(() => { if (!document.hidden) refresh(); }, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

/* Écritures regroupées : les changements rapprochés (frappe d'une note, barre d'avancement…)
   partent ensemble en un seul appel. La file est gardée dans le téléphone tant qu'elle n'est
   pas enregistrée sur Drive, pour ne rien perdre si l'appli se ferme. */
let outbox = {}, waiters = [], timer = null, firstAt = 0, flushing = Promise.resolve();
try { outbox = JSON.parse(localStorage.getItem('mh-outbox') || '{}') || {}; } catch (e) { outbox = {}; }
const saveLocal = () => { try { localStorage.setItem('mh-outbox', JSON.stringify(outbox)); localStorage.setItem('mh-cache', JSON.stringify(cache)); } catch (e) {} };
function flush() {
  clearTimeout(timer); timer = null; firstAt = 0;
  const keys = Object.keys(outbox);
  if (!keys.length) return flushing;
  const batch = keys.map(k => { const i = k.indexOf('/'); return [k.slice(0, i), k.slice(i + 1), outbox[k]]; });
  const sent = { ...outbox }, ws = waiters;
  outbox = {}; waiters = [];
  pending++;
  flushing = flushing.then(() => run('setDocs', JSON.stringify(batch)))
    .then(() => { saveLocal(); ws.forEach(w => w[0]()); },
          e => { Object.keys(sent).forEach(k => { if (!(k in outbox)) outbox[k] = sent[k]; }); saveLocal(); ws.forEach(w => w[1](e)); schedule(5000); })
    .finally(() => { pending--; });
  return flushing;
}
function schedule(ms) {
  const now = Date.now();
  if (!firstAt) firstAt = now;
  clearTimeout(timer);
  // on attend un petit silence, mais jamais plus de 3 s après le premier changement
  timer = setTimeout(flush, Math.max(0, Math.min(ms, firstAt + 3000 - now)));
}
function write(c, id, data) {
  cache = cache || {}; cache[c] = cache[c] || {};
  if (data === null) delete cache[c][id]; else cache[c][id] = data;
  wseq++;
  outbox[c + '/' + id] = data === null ? null : JSON.stringify(data);
  saveLocal();
  schedule(800);
  return new Promise((ok, ko) => waiters.push([ok, ko]));
}
// file restée en attente au dernier lancement : on l'applique et on l'envoie
if (Object.keys(outbox).length) {
  cache = cache || {};
  Object.keys(outbox).forEach(k => { const i = k.indexOf('/'), c = k.slice(0, i), id = k.slice(i + 1); cache[c] = cache[c] || {}; if (outbox[k] === null) delete cache[c][id]; else cache[c][id] = JSON.parse(outbox[k]); });
  setTimeout(flush, 0);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
window.addEventListener('pagehide', () => flush());
const db = {
  collection: c => ({
    onSnapshot(next, error) {
      (listeners[c] = listeners[c] || []).push({ next, error });
      if (cache) setTimeout(() => next(snap(c, true)), 0);
      refresh();
      return () => { listeners[c] = listeners[c].filter(l => l.next !== next); };
    },
    doc: id => ({ set: d => write(c, id, d), delete: () => write(c, id, null) })
  })
};

const TOOLS = {
  'Gmail/search_threads': i => run('gmailSearch', i.query, i.pageSize),
  'Google Calendar/list_events': i => run('calEvents', JSON.stringify(i)),
  'Google Calendar/create_event': i => run('calCreate', JSON.stringify(i)),
  'Google Drive/search_files': i => run('driveList', i.query),
  'Moodle/events': i => run('moodleEvents', i.url),
  'Google Calendar/create_series': i => run('calSeries', JSON.stringify(i)),
  'Google Calendar/delete_series': i => run('calSeriesDelete', i.id),
  'MoussHub/glb_list': () => run('glbList'),
  'MoussHub/glb_meta': i => run('glbMeta', i.id),
  'MoussHub/avatar_meta': () => run('avatarMeta'),
  'MoussHub/glb_chunk': i => run('glbChunk', i.id, i.start, i.len),
  'MoussHub/export_csv': i => run('exportCsv', JSON.stringify(i.files))
};
const call = (server, tool, input) => {
  const f = TOOLS[server + '/' + tool];
  if (!f) return Promise.reject({ code: 'tool_not_found' });
  return f(input).then(j => ({ payload: JSON.parse(j) }));
};
const mcp = {
  callTool: (server, tool, input) => call(server, tool, input).catch(e => { throw { code: (e && e.message) || 'tool_error' }; }),
  watchTool(server, tool, input, handler, opts) {
    let stopped = false;
    const lk = 'mh-t:' + server + '/' + tool + ':' + JSON.stringify(input);
    try { const j = localStorage.getItem(lk); if (j) setTimeout(() => { if (!stopped) handler({ type: 'data', result: { payload: JSON.parse(j) }, fromCache: true }); }, 0); } catch (e) {}
    const go = () => call(server, tool, input).then(result => { try { localStorage.setItem(lk, JSON.stringify(result.payload)); } catch (e) {} if (!stopped) handler({ type: 'data', result }); })
      .catch(e => { if (!stopped) handler({ type: 'error', error: { code: (e && e.message) || 'erreur' } }); });
    go();
    const iv = setInterval(() => { if (!document.hidden) go(); }, (opts && opts.refetchInterval) || 600000);
    return () => { stopped = true; clearInterval(iv); };
  }
};
window.claude = { use: async name => name === 'db' ? db : name === 'mcp' ? mcp : null };
}
