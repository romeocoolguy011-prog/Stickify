'use strict';
/* What the page does differently inside the Windows program: real Save boxes, saving before it closes, files given to it. */
const winShellApp = window.go?.main?.App, winShellRun = window.runtime; // kept now, because the app has a function called go
const winShell = async f => { if (!winShellApp) throw Error('no window'); return f(winShellApp); };
const winSend = async (app, id, data) => { const STEP = 3 << 20; for (let i = 0; i < data.size; i += STEP) await app.SaveChunk(id, await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(data.slice(i, i + STEP)); })); };
window.claude = { use: async n => n !== 'downloads' ? null : { save: ({ filename, data }) => winShell(async app => {
  const id = await app.SaveStart(filename); if (!id) throw Object.assign(Error('cancelled'), { code: 'declined' });
  try { await winSend(app, id, data); await app.SaveEnd(id, true); } catch (e) { console.warn(e); app.SaveEnd(id, false).catch(() => { }); throw Object.assign(Error('failed'), { code: 'failed' }); }
  return { status: 'saved' };
}) } };
/* projects are files in a folder. The app knows a project by its id, the folder by its file name; this keeps which is which */
const winFiles = new Map((() => { try { return JSON.parse(localStorage.stickifyFiles || '[]'); } catch { return []; } })()), winKeep = () => { try { localStorage.stickifyFiles = JSON.stringify([...winFiles].slice(-400)); } catch { } };
const winId = file => { for (const [id, f] of winFiles) if (f === file) return id; const id = 'file' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); winFiles.set(id, file); winKeep(); return id; };
const winRead = file => winShell(async app => { const r = await fetch('/projects/' + encodeURIComponent(file)); if (!r.ok) throw Error('That project is not in the folder any more.'); let p; try { p = await r.json(); } catch { throw Error('That file is damaged or is not a Stickify project.'); } if (p) p.name = await app.ProjectName(file, String(p.name || '')); return p; });
let winLine = Promise.resolve(); const winNext = f => { const r = winLine.then(f); winLine = r.catch(() => { }); return r; }; // one save after the other
window.filmStore = {
  list: () => winShell(async app => { await winLine; const L = await app.Projects(), have = new Set(L.map(q => q.file)); for (const [id, f] of winFiles) if (!have.has(f)) winFiles.delete(id); winKeep(); return L.map(q => ({ ...q, id: winId(q.file), load: () => winRead(q.file) })); }),
  get: async id => { try { if (winFiles.has(id)) return { id, p: await winRead(winFiles.get(id)) }; } catch (e) { console.warn(e); } return idb('films', s => s.get(id)); }, // the first Windows version kept them in idb
  put: q => winNext(() => winShell(async app => { let id; try { const o = { ...q.p }; delete o.id; delete o.sample; id = await app.ProjectStart(); await winSend(app, id, new Blob([JSON.stringify(o)])); winFiles.set(q.id, await app.ProjectEnd(id, winFiles.get(q.id) || '', q.name, q.n, q.t || '', Math.round(q.at || 0))); winKeep(); return true; } catch (e) { console.warn('save', e); if (id) app.SaveEnd(id, false).catch(() => { }); return false; } })).catch(() => false),
  del: q => winNext(() => winShell(app => app.ProjectDelete(q.file))).then(() => { winFiles.delete(q.id); winKeep(); return true; }, e => { console.warn(e); return false; }),
  note: q => winShell(app => app.ProjectNote(q.file, q.name, q.n, q.t)).catch(() => { }),
  show: q => winShell(app => app.ProjectShow(q?.file || '')).catch(() => say('The folder could not be opened.')),
  folder: () => winShell(app => app.ProjectFolder()),
};
document.addEventListener('click', e => { const a = e.target.closest?.('a[target=_blank]'); if (a && /^https:/.test(a.href)) { e.preventDefault(); winShellRun.BrowserOpenURL(a.href); } }, true);
