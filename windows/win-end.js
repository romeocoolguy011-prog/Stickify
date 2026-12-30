/* after the app itself has loaded */
winShell(async app => {
  const files = async () => { const L = await app.Opened(); for (const q of L) if (q.mine) try { const p = tidy(await winRead(q.name)); p.id = winId(q.name); if (p.id !== P.id) { await keepNow(); if (S.play) stop(); open(p); kept = P; picsReady().then(ask); } say(`Opened ${p.name}`); } catch (e) { say(e.message); } else await openFiles([new File([Uint8Array.from(atob(q.data), c => c.charCodeAt(0))], q.name)]); };
  winShellRun.EventsOn('files', files); winShellRun.EventsOn('closing', async () => { try { app.Busy().catch(() => { }); await Promise.race([keepNow().then(() => winLine), new Promise(r => setTimeout(r, 25000))]); } finally { app.Leave(); } });
  const title = () => { try { const t = (P?.name ? P.name + ' - ' : '') + 'Stickify'; if (t !== title.was) winShellRun.WindowSetTitle(title.was = t); } catch (e) { console.warn(e); } }; /* never let the title stop the app */
  on('open', title); on('change', title); title();
  while (!document.body.classList.contains('ready')) await new Promise(r => setTimeout(r, 50));
  if (!localStorage.stickifyMoved) { // projects from the first Windows version go into the folder, and stay where they were too
    const L = await idb('films', s => s.getAll()); let ok = Array.isArray(L); if (ok) for (const q of L.sort((a, b) => a.at - b.at)) if (!winFiles.has(q.id) && !await filmStore.put(q)) ok = false; if (ok) localStorage.stickifyMoved = 1;
  }
  await files();
  /* updates: fetched in the background, used when Stickify closes, or right away with Restart now */
  const short = v => v.replace(/\.0$/, ''), late = q => `Stickify ${short(q.new)} is out, but `; let told = '';
  const offer = q => { $('#upd')?.remove(); if (!q.asked && told === q.new) return; told = q.new; const go = el('button', { type: 'button', class: 'bt', onclick: async () => { go.disabled = true; go.textContent = 'Saving…'; app.Busy().catch(() => { }); try { await Promise.race([keepNow().then(() => winLine), new Promise(r => setTimeout(r, 25000))]); } finally { app.Restart(); } } }, 'Restart now'), x = el('button', { type: 'button', class: 'x', 'aria-label': 'Close', onclick: () => { box.remove(); say('The new version opens next time you start Stickify.'); } }, 'X'), box = el('section', { class: 'fl', id: 'upd', role: 'status', 'aria-label': 'Update' }, x, el('p', {}, el('b', {}, `Stickify ${short(q.new)} is ready.`), ' ' + (q.notes || '')), go); $('#tip').after(box); };
  let busy = false; const look = async asked => { if (busy) { if (asked) say('Already looking for updates…'); return; } busy = true; if (asked) say('Looking for updates…', 6e4); try { const q = await app.CheckUpdate();
    if (q.state === 'ready') { if (asked) $('#toast').hidden = true; offer({ ...q, asked }); } else if (q.state === 'temp') { if (asked || told !== q.new) say(late(q) + 'this one runs from inside the ZIP and cannot update itself. Take Stickify out of the ZIP: right-click it and choose Extract All.', 12000); told = q.new; } else if (q.state === 'locked') { if (asked || told !== q.new) say(late(q) + 'Windows does not let Stickify change files in the folder it is in. Move Stickify to another folder, such as Documents, and open it there.', 12000); told = q.new; } else if (asked) say(q.state === 'offline' ? 'Could not get updates. Check your internet connection and try again later.' : `You have the newest version, Stickify ${short(q.now)}.`); } catch (e) { console.warn('update', e); if (asked) say('Could not look for updates.'); } finally { busy = false; } };
  C.update = ['Check for updates', '', () => look(true)]; drawPanel();
  const q = await app.Opens(); if (q.new) say(`Stickify is now version ${short(q.new)}. ${q.notes || ''}`, 9000);
  setTimeout(look, 4000); setInterval(look, 6 * 3600e3);
}).catch(e => console.warn(e));
