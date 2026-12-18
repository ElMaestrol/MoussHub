/**
 * MoussHub : version Google Apps Script.
 * Tout tourne sur ton compte Google. Les données sont dans des fichiers JSON
 * de ton Drive (voir « stockage » plus bas).
 */

const SEED = __SEED__;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('MoussHub')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setFaviconUrl('https://raw.githubusercontent.com/ElMaestrol/MoussHub/main/icon-192.png');
}

/* ---------- stockage ----------
 * Trois fichiers sur ton Drive :
 *  « MoussHub – données (v2).json »  tout sauf les notes et les flashcards
 *  « MoussHub – notes.json »          les notes
 *  « MoussHub – flashcards.json »     les flashcards
 * L'ancien fichier « MoussHub – données.json » n'est jamais modifié ni supprimé :
 * il reste comme sauvegarde de l'état d'avant la séparation.
 */

const STORES = {
  main:  { name: 'MoussHub – données (v2).json', prop: 'mainFileId',  cols: ['subjects', 'prog', 'fiches', 'tasks', 'days', 'grades', 'apps', 'meta'] },
  notes: { name: 'MoussHub – notes.json',        prop: 'notesFileId', cols: ['notes'] },
  cards: { name: 'MoussHub – flashcards.json',   prop: 'cardsFileId', cols: ['cards'] }
};
const storeOf_ = col => Object.keys(STORES).find(k => STORES[k].cols.indexOf(col) >= 0);
const pick_ = (data, cols) => { const o = {}; cols.forEach(c => { o[c] = (data && data[c]) || {}; }); return o; };

function legacyData_() {
  const id = PropertiesService.getUserProperties().getProperty('dataFileId');
  if (id) {
    try { return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString() || '{}'); } catch (e) { /* introuvable */ }
  }
  return SEED;
}

/* Première fois : on recopie l'ancien fichier dans les trois nouveaux (l'ancien ne bouge pas). */
function ensureSplit_() {
  const props = PropertiesService.getUserProperties();
  if (props.getProperty('mainFileId')) return;
  const lock = LockService.getUserLock();
  lock.waitLock(20000);
  try {
    if (props.getProperty('mainFileId')) return;
    const data = legacyData_();
    ['notes', 'cards', 'main'].forEach(k => { // main en dernier : sa présence veut dire « séparation terminée »
      const f = DriveApp.createFile(STORES[k].name, JSON.stringify(pick_(data, STORES[k].cols)), 'application/json');
      props.setProperty(STORES[k].prop, f.getId());
    });
  } finally {
    lock.releaseLock();
  }
}

function storeFile_(k) {
  ensureSplit_();
  const props = PropertiesService.getUserProperties(), st = STORES[k];
  const id = props.getProperty(st.prop);
  if (id) {
    try { return DriveApp.getFileById(id); } catch (e) { /* fichier supprimé : on le recrée */ }
  }
  const f = DriveApp.createFile(st.name, JSON.stringify(pick_(SEED, st.cols)), 'application/json');
  props.setProperty(st.prop, f.getId());
  return f;
}

function readStore_(k) {
  const data = JSON.parse(storeFile_(k).getBlob().getDataAsString() || '{}');
  STORES[k].cols.forEach(c => { if (!data[c]) data[c] = {}; });
  return data;
}

function getAll() {
  const all = {};
  Object.keys(STORES).forEach(k => Object.assign(all, readStore_(k)));
  return JSON.stringify(all);
}

/* Plusieurs changements d'un coup : [[collection, id, json|null], …]. Seuls les fichiers touchés sont réécrits. */
function setDocs(batchJson) {
  const batch = JSON.parse(batchJson);
  batch.forEach(x => { if (!storeOf_(x[0])) throw new Error('collection inconnue'); });
  ensureSplit_(); // avant de prendre le verrou (ensureSplit_ le prend lui-même la première fois)
  const lock = LockService.getUserLock();
  lock.waitLock(20000);
  try {
    const byStore = {};
    batch.forEach(x => { const k = storeOf_(x[0]); (byStore[k] = byStore[k] || []).push(x); });
    Object.keys(byStore).forEach(k => {
      const data = readStore_(k);
      byStore[k].forEach(([col, id, json]) => { if (json === null) delete data[col][id]; else data[col][id] = JSON.parse(json); });
      storeFile_(k).setContent(JSON.stringify(data));
    });
    return true;
  } finally {
    lock.releaseLock();
  }
}

function setDoc(col, id, json) {
  return setDocs(JSON.stringify([[col, id, json]]));
}

/* ---------- Gmail (lecture seule) ----------
 * Les détails des fils sont demandés tous en même temps (UrlFetchApp.fetchAll),
 * et le résultat est gardé 3 minutes en cache.
 */

function gmailSearch(query, max) {
  const q = query || 'in:inbox', n = Math.min(max || 20, 30);
  const cache = CacheService.getUserCache(), key = 'gm:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, q + '|' + n));
  const hit = cache.get(key);
  if (hit) return hit;
  const list = Gmail.Users.Threads.list('me', { q: q, maxResults: n });
  const ids = (list.threads || []).map(t => t.id);
  let threads;
  try {
    const token = ScriptApp.getOAuthToken();
    const base = 'https://gmail.googleapis.com/gmail/v1/users/me/threads/';
    const qs = '?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date&fields=' + encodeURIComponent('id,snippet,messages(internalDate,snippet,labelIds,payload/headers)');
    const res = UrlFetchApp.fetchAll(ids.map(id => ({ url: base + id + qs, headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true })));
    threads = res.map((r, i) => {
      if (r.getResponseCode() !== 200) throw new Error('gmail ' + r.getResponseCode());
      return JSON.parse(r.getContentText());
    });
  } catch (e) {
    // repli : un appel par fil, comme avant
    threads = ids.map(id => Gmail.Users.Threads.get('me', id, { format: 'metadata', metadataHeaders: ['Subject', 'From', 'Date'] }));
  }
  const out = threads.map(th => {
    const msgs = th.messages || [];
    const m = msgs[msgs.length - 1] || {};
    const h = {};
    ((m.payload && m.payload.headers) || []).forEach(x => { h[x.name] = x.value; });
    return {
      id: th.id,
      subject: h.Subject || '',
      sender: h.From || '',
      date: m.internalDate ? new Date(+m.internalDate).toISOString() : '',
      snippet: m.snippet || th.snippet || '',
      labelIds: m.labelIds || [],
      viewUrl: 'https://mail.google.com/mail/u/0/#all/' + th.id
    };
  });
  const json = JSON.stringify({ threads: out });
  try { cache.put(key, json, 180); } catch (e) { /* trop gros pour le cache : tant pis */ }
  return json;
}

/* ---------- Google Agenda ---------- */

function parseLocal_(s) {
  const d = s.slice(0, 10).split('-').map(Number);
  const t = (s.slice(11, 19) || '00:00:00').split(':').map(Number);
  return new Date(d[0], d[1] - 1, d[2], t[0] || 0, t[1] || 0, t[2] || 0);
}

function ymd_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function calEvents(inputJson) {
  const inp = JSON.parse(inputJson);
  const cal = inp.calendarId ? CalendarApp.getCalendarById(inp.calendarId) : CalendarApp.getDefaultCalendar();
  if (!cal) return JSON.stringify({ events: [] });
  const evs = cal.getEvents(parseLocal_(inp.startTime), parseLocal_(inp.endTime)).slice(0, inp.pageSize || 250);
  return JSON.stringify({
    events: evs.map(e => ({
      summary: e.getTitle(),
      location: e.getLocation(),
      start: e.isAllDayEvent() ? { date: ymd_(e.getAllDayStartDate()) } : { dateTime: e.getStartTime().toISOString() },
      end: e.isAllDayEvent() ? { date: ymd_(e.getAllDayEndDate()) } : { dateTime: e.getEndTime().toISOString() }
    }))
  });
}

function calCreate(inputJson) {
  const inp = JSON.parse(inputJson);
  const ev = CalendarApp.getDefaultCalendar().createEvent(inp.summary, parseLocal_(inp.startTime), parseLocal_(inp.endTime), { description: inp.description || '' });
  if (inp.overrideReminders) {
    ev.removeAllReminders();
    inp.overrideReminders.forEach(r => ev.addPopupReminder(r.minutes));
  }
  return JSON.stringify({ id: ev.getId() });
}

/* ---------- Drive (lecture seule) ---------- */

function driveList(query) {
  const m = /'([\w-]+)' in ancestors/.exec(query || '');
  if (!m) return JSON.stringify({ files: [] });
  const out = [];
  const walk = (folder, depth, path) => {
    const files = folder.getFiles();
    while (files.hasNext() && out.length < 250) {
      const f = files.next();
      out.push({ title: f.getName(), path: path, viewUrl: f.getUrl(), modifiedTime: f.getLastUpdated().toISOString(), fileSize: String(f.getSize()) });
    }
    if (depth < 3) {
      const subs = folder.getFolders();
      while (subs.hasNext()) { const sf = subs.next(); walk(sf, depth + 1, path ? path + ' / ' + sf.getName() : sf.getName()); }
    }
  };
  walk(DriveApp.getFolderById(m[1]), 0, '');
  out.sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
  return JSON.stringify({ files: out.slice(0, 200) });
}

/* Calendrier Moodle (lien d'export iCal de cours.cyu.fr) */
function moodleEvents(url) {
  if (!/^https:\/\/[^\/]*cyu\.fr\//.test(String(url || ''))) throw new Error('lien Moodle invalide');
  const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
  if (res.getResponseCode() !== 200) throw new Error('Moodle a répondu ' + res.getResponseCode());
  const raw = res.getContentText().replace(/\r?\n[ \t]/g, '');
  const unesc = s => String(s || '').replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
  const now = Date.now(), out = [];
  raw.split('BEGIN:VEVENT').slice(1).forEach(b => {
    const get = k => { const m = new RegExp('^' + k + '(?:;[^:\\r\\n]*)?:(.*)$', 'm').exec(b); return m ? m[1].trim() : ''; };
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?/.exec(get('DTSTART'));
    if (!m) return;
    const d = m[7] ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
    if (d.getTime() < now - 2 * 864e5 || d.getTime() > now + 90 * 864e5) return;
    out.push({ uid: get('UID'), t: unesc(get('SUMMARY')), cat: unesc(get('CATEGORIES')), start: d.toISOString() });
  });
  out.sort((a, b) => a.start.localeCompare(b.start));
  return JSON.stringify({ events: out.slice(0, 80) });
}
