/**
 * MoussHub : version Google Apps Script.
 * Tout tourne sur ton compte Google. Les données sont dans un fichier
 * « MoussHub – données.json » de ton Drive, créé au premier lancement.
 */

const DATA_NAME = 'MoussHub – données.json';
const COLS = ['subjects', 'prog', 'fiches', 'tasks', 'days', 'grades', 'apps', 'meta', 'notes', 'cards'];
const SEED = __SEED__;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('MoussHub')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setFaviconUrl('https://raw.githubusercontent.com/ElMaestrol/MoussHub/main/icon-192.png');
}

/* ---------- stockage ---------- */

function dataFile_() {
  const props = PropertiesService.getUserProperties();
  const id = props.getProperty('dataFileId');
  if (id) {
    try { return DriveApp.getFileById(id); } catch (e) { /* fichier supprimé : on le recrée */ }
  }
  const file = DriveApp.createFile(DATA_NAME, JSON.stringify(SEED), 'application/json');
  props.setProperty('dataFileId', file.getId());
  return file;
}

function readAll_() {
  const data = JSON.parse(dataFile_().getBlob().getDataAsString() || '{}');
  COLS.forEach(c => { if (!data[c]) data[c] = {}; });
  return data;
}

function getAll() {
  return JSON.stringify(readAll_());
}

function setDoc(col, id, json) {
  if (COLS.indexOf(col) < 0) throw new Error('collection inconnue');
  const lock = LockService.getUserLock();
  lock.waitLock(20000);
  try {
    const data = readAll_();
    if (json === null) delete data[col][id];
    else data[col][id] = JSON.parse(json);
    dataFile_().setContent(JSON.stringify(data));
    return true;
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Gmail (lecture seule) ---------- */

function gmailSearch(query, max) {
  const list = Gmail.Users.Threads.list('me', { q: query || 'in:inbox', maxResults: Math.min(max || 20, 30) });
  const threads = (list.threads || []).map(t => {
    const th = Gmail.Users.Threads.get('me', t.id, { format: 'metadata', metadataHeaders: ['Subject', 'From', 'Date'] });
    const msgs = th.messages || [];
    const m = msgs[msgs.length - 1] || {};
    const h = {};
    ((m.payload && m.payload.headers) || []).forEach(x => { h[x.name] = x.value; });
    return {
      id: t.id,
      subject: h.Subject || '',
      sender: h.From || '',
      date: m.internalDate ? new Date(+m.internalDate).toISOString() : '',
      snippet: m.snippet || t.snippet || '',
      labelIds: m.labelIds || [],
      viewUrl: 'https://mail.google.com/mail/u/0/#all/' + t.id
    };
  });
  return JSON.stringify({ threads: threads });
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
