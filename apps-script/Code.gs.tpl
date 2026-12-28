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

/* L'appli elle-même (fichier « App ») : envoyée au petit écran de chargement d'Index,
   qui la garde en cache sur l'appareil tant que la version ne change pas. */
function appHtml() {
  return HtmlService.createHtmlOutputFromFile('App').getContent();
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
  cards: { name: 'MoussHub – flashcards.json',   prop: 'cardsFileId', cols: ['cards'] },
  // Développement perso : créé à la première utilisation, dans le même dossier que les données
  perso: { name: 'MoussHub – perso.json',        prop: 'persoFileId', cols: ['pset', 'pexo', 'pprog', 'pws', 'pbody', 'pfight', 'pcomp', 'pcardio', 'pprod', 'prout', 'pdict', 'pdlog', 'pwish', 'phab', 'phlog', 'pplan'] }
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

/* Dossier des données : celui du fichier principal (jamais la racine si tu l'as rangé ailleurs). */
function dataFolder_() {
  const id = PropertiesService.getUserProperties().getProperty('mainFileId');
  if (id) {
    try { const it = DriveApp.getFileById(id).getParents(); if (it.hasNext()) return it.next(); } catch (e) { /* introuvable */ }
  }
  return DriveApp.getRootFolder();
}

function createStore_(k) {
  const st = STORES[k];
  const f = dataFolder_().createFile(st.name, JSON.stringify(pick_(SEED, st.cols)), 'application/json');
  PropertiesService.getUserProperties().setProperty(st.prop, f.getId());
  return f;
}

/* Crée, sous verrou, les fichiers qui n'existent pas encore (ex. perso.json la première fois). */
function ensureStores_() {
  ensureSplit_();
  const props = PropertiesService.getUserProperties();
  const missing = Object.keys(STORES).filter(k => !props.getProperty(STORES[k].prop));
  if (!missing.length) return;
  const lock = LockService.getUserLock();
  lock.waitLock(20000);
  try {
    missing.forEach(k => { if (!props.getProperty(STORES[k].prop)) createStore_(k); });
  } finally {
    lock.releaseLock();
  }
}

function storeFile_(k) {
  const props = PropertiesService.getUserProperties(), st = STORES[k];
  const id = props.getProperty(st.prop);
  if (id) {
    try { return DriveApp.getFileById(id); } catch (e) { /* fichier supprimé : on le recrée */ }
  }
  return createStore_(k);
}

function readStore_(k) {
  const data = JSON.parse(storeFile_(k).getBlob().getDataAsString() || '{}');
  STORES[k].cols.forEach(c => { if (!data[c]) data[c] = {}; });
  return data;
}

function getAll() {
  ensureStores_();
  const all = {};
  Object.keys(STORES).forEach(k => Object.assign(all, readStore_(k)));
  return JSON.stringify(all);
}

/* Plusieurs changements d'un coup : [[collection, id, json|null], …]. Seuls les fichiers touchés sont réécrits. */
function setDocs(batchJson) {
  const batch = JSON.parse(batchJson);
  batch.forEach(x => { if (!storeOf_(x[0])) throw new Error('collection inconnue'); });
  ensureStores_(); // avant de prendre le verrou (il le prend lui-même s'il doit créer un fichier)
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

/* ---------- Google Agenda : rappels récurrents (habitudes) ---------- */

// inp : { summary, time: 'HH:MM', minutes, days: [0..6] (vide = tous les jours), description }
function calSeries(inputJson) {
  const inp = JSON.parse(inputJson);
  const t = String(inp.time || '20:00').split(':').map(Number);
  const start = new Date(); start.setHours(t[0] || 0, t[1] || 0, 0, 0);
  if (start < new Date()) start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + (Math.max(5, +inp.minutes || 10)) * 60000);
  const W = [CalendarApp.Weekday.SUNDAY, CalendarApp.Weekday.MONDAY, CalendarApp.Weekday.TUESDAY, CalendarApp.Weekday.WEDNESDAY, CalendarApp.Weekday.THURSDAY, CalendarApp.Weekday.FRIDAY, CalendarApp.Weekday.SATURDAY];
  const days = (inp.days || []).filter(d => d >= 0 && d <= 6);
  const rec = days.length && days.length < 7
    ? CalendarApp.newRecurrence().addWeeklyRule().onlyOnWeekdays(days.map(d => W[d]))
    : CalendarApp.newRecurrence().addDailyRule();
  const series = CalendarApp.getDefaultCalendar().createEventSeries(inp.summary, start, end, rec, { description: inp.description || 'Rappel ajouté depuis MoussHub' });
  series.removeAllReminders();
  series.addPopupReminder(0);
  return JSON.stringify({ id: series.getId() });
}

function calSeriesDelete(id) {
  try {
    const s = CalendarApp.getDefaultCalendar().getEventSeriesById(id);
    if (s) s.deleteEventSeries();
  } catch (e) { /* déjà supprimée */ }
  return JSON.stringify({ ok: true });
}

/* ---------- Développement perso : scan 3D (.glb) ---------- */

function glbList() {
  const out = [];
  const it = DriveApp.searchFiles("title contains '.glb' and trashed = false");
  while (it.hasNext() && out.length < 60) {
    const f = it.next();
    if (!/\.glb$/i.test(f.getName())) continue;
    let folder = '';
    try { const p = f.getParents(); if (p.hasNext()) folder = p.next().getName(); } catch (e) { /* sans dossier */ }
    out.push({ id: f.getId(), name: f.getName(), size: f.getSize(), modified: f.getLastUpdated().toISOString(), folder: folder });
  }
  out.sort((a, b) => (b.folder === 'MoussHub') - (a.folder === 'MoussHub') || b.modified.localeCompare(a.modified));
  return JSON.stringify({ files: out });
}

function glbMeta(id) {
  const f = DriveApp.getFileById(id);
  return JSON.stringify({ id: id, name: f.getName(), size: f.getSize(), modified: f.getLastUpdated().toISOString() });
}

/* Figurine réaliste : fichier « MoussHub – figurine.glb », cherché d'abord dans le dossier MoussHub. */
function avatarMeta() {
  const name = 'MoussHub – figurine.glb';
  let f = null;
  try { const it = dataFolder_().getFilesByName(name); while (it.hasNext()) { const x = it.next(); if (!x.isTrashed()) { f = x; break; } } } catch (e) { /* dossier introuvable */ }
  if (!f) { const it = DriveApp.searchFiles("title = '" + name + "' and trashed = false"); if (it.hasNext()) f = it.next(); }
  if (!f) return JSON.stringify({});
  return JSON.stringify({ id: f.getId(), name: f.getName(), size: f.getSize(), modified: f.getLastUpdated().toISOString() });
}

/* Un morceau du fichier, en base64 (les échanges avec la page passent mieux en petits morceaux). */
function glbChunk(id, start, len) {
  start = Math.max(0, +start || 0); len = Math.min(4 * 1024 * 1024, Math.max(1, +len || 0));
  try {
    const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media', {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + start + '-' + (start + len - 1) },
      muteHttpExceptions: true
    });
    const code = r.getResponseCode();
    if (code === 206 || (code === 200 && start === 0)) {
      let bytes = r.getContent();
      if (code === 200 && bytes.length > len) bytes = bytes.slice(0, len);
      return JSON.stringify({ b64: Utilities.base64Encode(bytes), n: bytes.length });
    }
  } catch (e) { /* repli ci-dessous */ }
  const all = DriveApp.getFileById(id).getBlob().getBytes();
  const part = all.slice(start, start + len);
  return JSON.stringify({ b64: Utilities.base64Encode(part), n: part.length });
}

/* ---------- Développement perso : export CSV ---------- */

// files : { 'salle-seances.csv': 'texte', … } → un dossier daté dans « Exports perso », à côté des données
function exportCsv(filesJson) {
  const files = JSON.parse(filesJson);
  const base = dataFolder_();
  const it = base.getFoldersByName('Exports perso');
  const root = it.hasNext() ? it.next() : base.createFolder('Exports perso');
  const name = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH\'h\'mm');
  const dir = root.createFolder('Export ' + name);
  Object.keys(files).forEach(n => dir.createFile(n.replace(/[\/\\]/g, '-'), '\ufeff' + files[n], 'text/csv'));
  return JSON.stringify({ url: dir.getUrl(), name: dir.getName(), n: Object.keys(files).length });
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
// Météo de secours (si l'appareil ne peut pas joindre Open-Meteo directement)
function weather(lat, lon) {
  lat = Number(lat); lon = Number(lon);
  if (!isFinite(lat) || !isFinite(lon)) throw new Error('position invalide');
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=4&timezone=Europe%2FParis';
  const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('météo ' + res.getResponseCode());
  return res.getContentText();
}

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
    // heure UTC (« Z »), sinon heure locale du fuseau indiqué (TZID) ou de Paris, quel que soit le fuseau du script
    // Un nom de fuseau inconnu (ex. « Romance Standard Time ») serait lu comme GMT : on ne garde que les noms du type Europe/Paris
    let tz = (/^DTSTART;[^:\r\n]*TZID=("?)([^;:"\r\n]+)\1/m.exec(b) || [])[2] || '';
    if (!/^(Europe|America|Africa|Asia|Atlantic|Indian|Pacific|Australia|Antarctica)\/[A-Za-z_+\-]+$|^UTC$|^GMT$/.test(tz.trim())) tz = 'Europe/Paris';
    const allDay = !m[4];
    let d;
    if (m[7]) d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]));
    else { try { d = Utilities.parseDate(m[1] + '-' + m[2] + '-' + m[3] + ' ' + (m[4] || '00') + ':' + (m[5] || '00'), tz, 'yyyy-MM-dd HH:mm'); } catch (e) { d = Utilities.parseDate(m[1] + '-' + m[2] + '-' + m[3] + ' ' + (m[4] || '00') + ':' + (m[5] || '00'), 'Europe/Paris', 'yyyy-MM-dd HH:mm'); } }
    if (d.getTime() < now - 2 * 864e5 || d.getTime() > now + 90 * 864e5) return;
    // Moodle exporte les événements « sans heure » (ex. Présence) à 00:00 UTC, soit 01h00 à Paris : on les affiche sans heure
    const day = allDay || (d.getUTCHours() === 0 && d.getUTCMinutes() === 0);
    out.push({ uid: get('UID'), t: unesc(get('SUMMARY')), cat: unesc(get('CATEGORIES')), start: d.toISOString(), allDay: day });
  });
  out.sort((a, b) => a.start.localeCompare(b.start));
  return JSON.stringify({ events: out.slice(0, 80) });
}
