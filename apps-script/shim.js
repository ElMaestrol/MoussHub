/* MoussHub : passerelle Google Apps Script.
   Elle donne à l'appli les mêmes fonctions que dans Claude (db et connecteurs),
   mais branchées sur ton compte Google. */
{
const run = (fn, ...args) => new Promise((ok, ko) => google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[fn](...args));
const COLS = ['subjects', 'prog', 'fiches', 'tasks', 'days', 'grades', 'apps', 'meta', 'notes', 'cards'];
let cache = null, loading = null;
const listeners = {};
const snap = (c, fromCache) => {
  const o = (cache && cache[c]) || {};
  return { docs: Object.keys(o).map(id => ({ id, exists: true, data: () => o[id], metadata: { fromCache, hasPendingWrites: false } })), metadata: { fromCache, hasPendingWrites: false } };
};
const emit = fromCache => COLS.forEach(c => (listeners[c] || []).forEach(l => l.next(snap(c, fromCache))));
let pending = 0;
async function refresh() {
  if (loading) return loading;
  loading = run('getAll').then(j => {
    if (pending) return; // une écriture est en cours : on garde l'état local
    cache = JSON.parse(j);
    try { localStorage.setItem('mh-cache', j); } catch (e) {}
    emit(false);
  }).catch(e => COLS.forEach(c => (listeners[c] || []).forEach(l => l.error && l.error({ code: 'unavailable', message: String(e) })))).finally(() => { loading = null; });
  return loading;
}
try { const j = localStorage.getItem('mh-cache'); if (j) cache = JSON.parse(j); } catch (e) {}
setInterval(() => { if (!document.hidden) refresh(); }, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

const chain = {};
function write(c, id, data) {
  cache = cache || {}; cache[c] = cache[c] || {};
  if (data === null) delete cache[c][id]; else cache[c][id] = data;
  const k = c + '/' + id;
  pending++;
  chain[k] = (chain[k] || Promise.resolve()).then(() => run('setDoc', c, id, data === null ? null : JSON.stringify(data))).finally(() => { pending--; });
  return chain[k];
}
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
  'Moodle/events': i => run('moodleEvents', i.url)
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
    const go = () => call(server, tool, input).then(result => { if (!stopped) handler({ type: 'data', result }); })
      .catch(e => { if (!stopped) handler({ type: 'error', error: { code: (e && e.message) || 'erreur' } }); });
    go();
    const iv = setInterval(() => { if (!document.hidden) go(); }, (opts && opts.refetchInterval) || 600000);
    return () => { stopped = true; clearInterval(iv); };
  }
};
window.claude = { use: async name => name === 'db' ? db : name === 'mcp' ? mcp : null };
}
