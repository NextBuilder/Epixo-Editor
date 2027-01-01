(() => {
'use strict';
if (window.epixoHost) return;

const LOCAL = 'epixo.local.projects';
// Who is signed in. A site that does not answer is asked again, because that does not mean "signed out".
let away = false;
const meP = (async () => {
  for (const wait of [0, 800, 2500]) {
    if (wait) await new Promise(r => setTimeout(r, wait));
    try { const r = await fetch('/api/me', {cache: 'no-store', credentials: 'same-origin'}); if (r.ok) return await r.json(); if (r.status < 500) return null; } catch (e) {}
  }
  away = true;
  return null;
})();
window.EPX_HOSTED = {me: meP};

const fail = (status, msg) => Object.assign(new Error(msg || 'Request failed'), {code: status == 401 ? 'signed_out' : status == 429 ? 'rate_limited' : status == 413 ? 'too_big' : status == 403 ? 'denied' : status == 409 ? 'conflict' : status == 507 ? 'full' : 'failed', status});
async function api(url, init) {
  let r;
  try { r = await fetch(url, Object.assign({credentials: 'same-origin'}, init)); }
  catch (e) { if (e && e.name == 'AbortError') throw {code: 'cancelled'}; throw fail(0, 'Network error'); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw fail(r.status, j.error); }
  return r;
}

/* ---- projects kept in this browser ---- */
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL) || '{}'); } catch (e) { return {}; } };
const writeLocal = o => {
  try { localStorage.setItem(LOCAL, JSON.stringify(o)); } catch (e) { throw {code: 'browser_full'}; }
};
// What this person may see of it. Someone else who used this browser keeps theirs to themselves.
const mineHere = async () => { const me = await meP, uid = me && me.user && me.user.id, o = readLocal(); return Object.fromEntries(Object.entries(o).filter(([, d]) => !d.by || d.by == uid)); };
// Work the account has not got yet waits in the same place, with whose it is and the version it was made on.
const spareFor = by => ({
  keep: (pid, d) => { const o = readLocal(); o[pid] = {by, ...d}; writeLocal(o); },
  drop
});

const drop = pid => { const o = readLocal(); if (o[pid]) { delete o[pid]; writeLocal(o); } };

const put = (json, from) => ({method: 'PUT', headers: {'content-type': 'application/json', 'x-rev': String((from && from.rev) || 0), 'x-save-key': (from && from.key) || '', 'x-last-key': (from && from.last) || '', 'x-keep': from && from.keep ? '1' : ''}, body: json});
let warned = false;
async function putProject(pid, json, from) {
  // The last save of a page that is being closed still arrives. Browsers allow that up to 64 KB.
  const closing = document.hidden && new Blob([json]).size < 60000;
  const j = await (await api('/api/projects/' + pid, {...put(json, from), ...(closing && {keepalive: true})})).json();
  if (j.nearly && !warned) { warned = true; window.EpixoApp.toast('Your account is ' + j.nearly + '% full. Settings shows what takes up room.'); }
  return j;
}
async function getProject(pid) {
  const r = await api('/api/projects/' + encodeURIComponent(pid), {cache: 'no-store'}), json = await r.text();
  return {exists: true, rev: +r.headers.get('x-rev'), canEdit: r.headers.get('x-can-edit') == '1', data: () => ({json})};
}
function dbFor(signedIn) {
  const doc = pid => signedIn ? {
    set: async (d, from) => (await putProject(pid, d.json, from)).rev,
    // What waits in this browser is newer than what the account has, unless the account's own copy is asked for.
    get: async account => { const d = !account && (await mineHere())[pid]; return d ? {exists: true, rev: d.rev, last: d.last, canEdit: true, waiting: true, data: () => d} : getProject(pid); },
    delete: async () => { const here = (await mineHere())[pid]; if (here) drop(pid); try { await api('/api/projects/' + pid, {method: 'DELETE'}); } catch (e) { if (!here) throw e; } }
  } : {
    set: async d => { const o = readLocal(); o[pid] = d; writeLocal(o); },
    get: async () => { const d = (await mineHere())[pid]; if (!d) throw {code: 'missing'}; return {exists: true, data: () => d}; },
    delete: async () => { const o = readLocal(); delete o[pid]; writeLocal(o); }
  };
  const list = async () => {
    const o = await mineHere(), here = Object.keys(o).map(id => ({id, data: () => signedIn ? {...o[id], here: true} : o[id]})).sort((a, b) => (b.data().updated || 0) - (a.data().updated || 0));
    if (!signedIn) return here;
    const j = await (await api('/api/projects', {cache: 'no-store'})).json();
    return here.concat(j.projects.filter(p => !o[p.id]).map(p => ({id: p.id, data: () => ({kind: 'epixo-project', name: p.name, board: p.board_label, w: p.w, h: p.h, screens: p.screens, updated: p.updated_at * 1000, published: p.post_id, team: p.team, mine: !!p.mine})})));
  };
  return {collection: () => { const q = {doc, orderBy: () => q, limit: () => q, get: async () => ({docs: await list()})}; return q; }};
}

/* ---- downloads ---- */
const downloads = {save: async ({filename, data}) => {
  const blob = data instanceof Blob ? data : new Blob([data]), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}};

/* ---- saved parts, in the maker's library and those of their teams ---- */
const postPart = o => api('/api/parts', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(o)});
const library = {
  list: async () => (await (await api('/api/parts', {cache: 'no-store'})).json()).parts,
  teams: async () => (await (await api('/api/teams', {cache: 'no-store'})).json()).teams.filter(t => t.role != 'viewer'),
  get: async id => (await api('/api/parts/' + id)).json(),
  add: ({name, team, part}) => postPart({name, team, part}),
  remove: id => api('/api/parts/' + id, {method: 'DELETE'})
};

/* ---- earlier versions of a project ---- */
const versions = {
  list: async pid => (await (await api('/api/projects/' + pid + '/versions', {cache: 'no-store'})).json()).versions,
  get: async (pid, id) => (await api('/api/projects/' + pid + '/versions/' + id)).json(),
  add: (pid, name) => api('/api/projects/' + pid + '/versions', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({name})}),
  remove: (pid, id) => api('/api/projects/' + pid + '/versions/' + id, {method: 'DELETE'})
};

window.epixoHost = {use: async name => {
  const me = await meP, signedIn = !!(me && me.user);
  if (name == 'downloads') return downloads;
  if (name == 'db') return dbFor(signedIn);
  if (name == 'user') return {id: async () => signedIn ? me.user.id : 'local'};
  if (name == 'library') return signedIn ? library : null;
  if (name == 'spare') return signedIn ? spareFor(me.user.id) : null;
  if (name == 'versions') return signedIn ? versions : null;
  return null;
}};

/* ---- page chrome: account, publish, URL actions ---- */
const qs = new URLSearchParams(location.search);
document.addEventListener('DOMContentLoaded', async () => {
  const A = window.EpixoApp; if (!A) return;
  const E = A.E, me = await meP, user = me && me.user;
  if (away) A.toast('Epixo cannot be reached right now. Your work is kept in this browser.');
  const top = document.querySelector('header.top');
  const brand = top.querySelector('.brand'); brand.style.cursor = 'pointer'; brand.title = 'Epixo home'; brand.onclick = () => { location.href = '/'; };

  const exp = document.getElementById('exportBtn');
  const pub = document.createElement('button');
  pub.className = 'tbtn'; pub.id = 'pubBtn'; pub.title = 'Publish to the community';
  pub.innerHTML = '<svg class="i" viewBox="0 0 256 256"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm88,104a87.62,87.62,0,0,1-6.4,32.94l-44.7-27.49a15.92,15.92,0,0,0-6.24-2.23l-22.82-3.08a16.11,16.11,0,0,0-16,7.86h-8.72l-3.8-7.86a15.91,15.91,0,0,0-11-8.67l-8-1.73L96.14,104h16.71a16.06,16.06,0,0,0,7.73-2l12.25-6.76a16.62,16.62,0,0,0,3-2.14l26.91-24.34A15.93,15.93,0,0,0,166,49.1l-.36-.65A88.11,88.11,0,0,1,216,128ZM143.31,41.34,152,56.9,125.09,81.24,112.85,88H96.14a16,16,0,0,0-13.88,8l-8.73,15.23L63.38,84.19,74.32,58.32a87.87,87.87,0,0,1,69-17ZM40,128a87.53,87.53,0,0,1,8.54-37.8l11.34,30.27a16,16,0,0,0,11.62,10l21.43,4.61L96.74,143a16.09,16.09,0,0,0,14.4,9h1.48l-7.23,16.23a16,16,0,0,0,2.86,17.37l.14.14L128,205.94l-1.94,10A88.11,88.11,0,0,1,40,128Zm102.58,86.78,1.13-5.81a16.09,16.09,0,0,0-4-13.9,1.85,1.85,0,0,1-.14-.14L120,174.74,133.7,144l22.82,3.08,45.72,28.12A88.18,88.18,0,0,1,142.58,214.78Z"/></svg><span class="lbl-l">Publish</span>';
  exp.before(pub);
  const acct = document.createElement('a');
  acct.className = 'tbtn'; acct.style.padding = '0 3px';
  if (user) {
    acct.href = '/dashboard'; acct.title = 'Your dashboard';
    acct.innerHTML = user.avatar ? `<img src="${A.esc(user.avatar)}" alt="" referrerpolicy="no-referrer" style="width:26px;height:26px;border-radius:50%;object-fit:cover">` : `<span style="width:26px;height:26px;border-radius:50%;background:var(--accent-fill);color:#fff;display:grid;place-items:center;font-weight:600;font-size:12px">${A.esc(user.name.slice(0, 1).toUpperCase())}</span>`;
  } else {
    acct.href = '/login?next=' + encodeURIComponent('/editor'); acct.textContent = 'Sign in'; acct.style.padding = '0 10px';
  }
  exp.after(acct);
  pub.onclick = () => {
    if (user) return openPublish(A);
    A.toast('Sign in to publish');
    setTimeout(() => { location.href = '/login?next=' + encodeURIComponent('/editor'); }, 1200);
  };

  if (user) {
    // The open project is left to the editor when it still has something to save.
    const local = await mineHere(), ids = Object.keys(local).filter(id => !(A.sync().pid == id && A.sync().dirty));
    if (ids.length) {
      let n = 0;
      for (const id of ids) {
        try { const j = await putProject(id, local[id].json, local[id]); if (A.sync().pid == id && !A.sync().dirty) A.synced(j.rev); }
        // The account already has this project, so the one from this browser becomes a copy.
        catch (e) { if (!e || e.code != 'conflict' && e.code != 'denied') continue; const p = JSON.parse(local[id].json); p.pid = A.newPid(); p.name = (p.name + ' copy').slice(0, 80); try { await putProject(p.pid, JSON.stringify(p)); } catch (x) { continue; } }
        drop(id); n++;
      }
      if (n) A.toast(n == 1 ? 'Your project from this browser is now in your account.' : n + ' projects from this browser are now in your account.');
    }
    try {
      const parts = JSON.parse(localStorage.getItem('epixo.library') || '[]'), left = [];
      for (const p of parts) { try { await postPart({name: p.name, team: null, part: p.json}); } catch (e) { left.push(p); } }
      if (parts.length) localStorage.setItem('epixo.library', JSON.stringify(left));
    } catch (e) {}
  }

  // A project last opened before saves had versions: find out which one this browser holds.
  if (user && !A.sync().rev) {
    try {
      const pid = A.project().pid, d = await getProject(pid), theirs = JSON.parse(d.data().json), ours = A.project().updated || 0;
      if (A.sync().pid == pid && !A.sync().rev) {
        if (ours >= (theirs.updated || 0)) { A.synced(d.rev, ours > (theirs.updated || 0)); A.cloudSave(); }
        else { theirs.pid = pid; A.applyRemote(theirs, {rev: d.rev, text: 'Updated to the latest version'}); }
      }
    } catch (e) {}
  }

  if (user) follow(A);

  const clean = () => history.replaceState(null, '', '/editor/');
  try {
    if (qs.get('open')) {
      if (!user) { location.href = '/login?next=' + encodeURIComponent('/editor?open=' + qs.get('open')); return; }
      const p = await A.openSaved(qs.get('open'));
      A.toast(A.sync().view ? 'You can view ' + p.name + '. Changes go in your own copy.' : 'Opened ' + p.name);
    } else if (qs.get('remix')) {
      const id = qs.get('remix'), p = JSON.parse(await (await api('/api/posts/' + encodeURIComponent(id) + '/project')).text());
      p.pid = A.newPid(); p.remixOf = id;
      await A.open(p, 'Opened a copy of ' + (p.name || 'the project') + '. Publish it and the original gets credit.');
    } else if (qs.get('link')) {
      const p = await (await api('/api/links/' + encodeURIComponent(qs.get('link')))).json();
      p.pid = A.newPid(); p.name = (p.name + ' copy').slice(0, 80);
      await A.open(p, 'Opened your own copy.');
    } else if (qs.get('template') || qs.get('board') || qs.get('new')) {
      const cur = A.project(), fresh = qs.get('board') && E.BOARDS.find(b => b.id == qs.get('board'));
      const board = fresh ? E.withRotation(fresh, 0) : cur.board, key = qs.get('template');
      const p = E.blank(board); p.pid = A.newPid();
      if (key && E.TPL[key]) { p.name = E.TPL[key].n; const ss = E.addTemplate(p, key, board.w, board.h, board.round); p.cur = ss[0].id; }
      else { p.name = 'Untitled UI'; const s = E.mkScreen(p, 'Home'); p.cur = s.id; }
      await A.open(p, key && E.TPL[key] ? E.TPL[key].n + ' on ' + board.brand + ' ' + board.name : 'New project on ' + board.brand + ' ' + board.name);
    } else return;
  } catch (e) {
    if (!e || e.code != 'stay') A.toast(e && e.code == 'signed_out' ? 'Sign in to open that project.' : 'That project could not be opened.');
  }
  clean();
});

// While a project is open, look for changes saved somewhere else: often when it is shared or an AI is connected and something
// just happened, and otherwise only now and then. Work that is not saved yet is never replaced; saving it finds the newer version.
function follow(A) {
  let busy = false, timer = 0, told = 0, last = null, news = Date.now(), asked = 0;
  const next = () => {
    const p = A.E.pace(last, Date.now() - news, Date.now() - (A.project().updated || 0));
    A.saveEvery(p.save);
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(tick, p.ask);
  };
  const tick = async () => {
    const at = A.sync(), pid = at.pid;
    if (busy || document.hidden) return;
    // Not saved to the account yet: there is nothing to ask about.
    if (!at.rev) { clearTimeout(timer); timer = setTimeout(tick, 3000); return; }
    busy = true; asked = Date.now();
    clearTimeout(timer);
    try {
      const r = await fetch('/api/projects/' + pid + '/rev', {credentials: 'same-origin', cache: 'no-store'});
      last = r.ok ? await r.json() : null;
      if (!last) return;
      const v = last, still = () => A.sync().pid == pid && A.sync().rev && A.sync().rev < v.rev && !A.sync().dirty && !A.busy();
      if (!still()) return;
      const d = await getProject(pid); if (!still()) return;
      const p = JSON.parse(d.data().json), fresh = Date.now() - told > 60000;
      p.pid = pid; news = Date.now();
      if (v.updated_by || fresh) told = Date.now();
      A.applyRemote(p, {rev: d.rev, by: v.updated_by ? null : v.saver || 'me', switchScreen: /^Designed|^Added a template/.test(v.update_note),
        text: v.updated_by ? v.updated_by + ': ' + (v.update_note || 'Updated the design') : fresh && (v.saver ? v.saver + ' changed the design' : 'Updated to the latest version')});
    } catch (e) {} finally { busy = false; next(); }
  };
  // Back from another tab or window, where an AI app may just have changed something.
  const back = () => { if (document.hidden) return; news = Date.now(); if (Date.now() - asked > 3000) tick(); };
  tick();
  document.addEventListener('visibilitychange', back);
  addEventListener('focus', back);
}

function openPublish(A) {
  const P = A.project(), esc = A.esc;
  const m = A.modal(`<div class="sheet sm"><div class="sheet-h"><div class="grow"><h2>Publish</h2><p>Anyone can see it and make their own version.</p></div>${A.xBtn}</div>
    <form id="pubForm" style="display:contents"><div class="sheet-b stack" style="gap:14px">
      <div id="pubShots" style="display:flex;gap:8px;overflow-x:auto;min-height:72px;align-items:center"><span class="dots"><i></i><i></i><i></i></span></div>
      <label class="f col"><span class="lbl">Title</span><input class="fld" name="title" required minlength="3" maxlength="80" value="${esc(P.name)}"></label>
      <label class="f col"><span class="lbl">About it</span><textarea class="fld" name="description" maxlength="2000" rows="4" placeholder="Wiring and sensors help others build it"></textarea></label>
      <label class="f col"><span class="lbl">Tags</span><input class="fld" name="tags" maxlength="120" placeholder="smart-home, weather"></label></div>
      <div class="sheet-f"><span class="status" id="pubSt" role="status"></span><button class="primary" id="pubGo" disabled>Publish</button></div>
    </form></div>`);
  const shots = m.el.querySelector('#pubShots'), st = m.el.querySelector('#pubSt'), go = m.el.querySelector('#pubGo'), blobs = [];
  (async () => {
    for (const s of P.screens.slice(0, 12)) { const b = await A.png(s); if (b) blobs.push(b); }
    if (!blobs.length) { shots.innerHTML = '<span class="note" style="margin:0">Your screens could not be drawn in this browser, so they cannot be published from it. Reload the page and try again.</span>'; return; }
    shots.innerHTML = '';
    for (const b of blobs) { const img = document.createElement('img'); img.src = URL.createObjectURL(b); img.alt = ''; img.style.cssText = 'height:72px;border-radius:' + (P.board.round ? '50%' : '6px') + ';background:#111;flex:none'; shots.appendChild(img); }
    go.disabled = false;
  })();
  // A small copy of the first screen, so lists load quickly.
  const small = async () => {
    const pic = await createImageBitmap(blobs[0]), k = Math.min(1, 640 / Math.max(pic.width, pic.height)), cv = document.createElement('canvas'), cx = cv.getContext('2d');
    cv.width = Math.round(pic.width * k); cv.height = Math.round(pic.height * k); cx.imageSmoothingQuality = 'high'; cx.drawImage(pic, 0, 0, cv.width, cv.height);
    return new Promise(r => cv.toBlob(r, 'image/webp', .92));
  };
  m.el.querySelector('#pubForm').onsubmit = async e => {
    e.preventDefault(); go.disabled = true; st.textContent = 'Saving your project';
    try {
      await A.save();
      if (A.sync().dirty || !A.sync().rev) throw new Error('Your project could not be saved to your account. Try again.');
      st.textContent = 'Publishing';
      const f = new FormData(e.target), fd = new FormData();
      ['title', 'description', 'tags'].forEach(k => fd.append(k, f.get(k) || ''));
      blobs.forEach((b, i) => fd.append('images', b, 'screen-' + (i + 1) + '.png'));
      const tiny = await small().catch(() => null); if (tiny) fd.append('small', tiny, 'small');
      const j = await (await api('/api/projects/' + P.pid + '/publish', {method: 'POST', body: fd})).json();
      st.innerHTML = (j.waiting ? 'Sent for approval. <a' : 'Published. <a') + ' href="' + esc(j.url) + '" target="_blank" >View it</a>';
      go.textContent = 'Update post'; go.disabled = false;
    } catch (er) {
      st.textContent = er && er.message ? er.message : 'Could not publish. Try again.'; go.disabled = false;
    }
  };
}
})();
