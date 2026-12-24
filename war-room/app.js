// War Room public demo. Runs entirely in the browser: no server, accounts or network calls.
// The login is part of the walkthrough, not a security control.
'use strict';

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ICONS = {
  folder: '<path d="M3 6h6l2 2h10v11H3z"/>', flare: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', reset: '<path d="M4 4v6h6M4.5 10a8 8 0 1 1-.5 5"/>',
  logout: '<path d="M10 4H4v16h6M15 8l4 4-4 4M19 12H9"/>', back: '<path d="M20 12H4M10 6l-6 6 6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  info: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>', timeline: '<path d="M3 17l6-6 4 4 8-9"/>', intel: '<path d="M4 4h16v12H9l-5 4z"/>',
  hub: '<circle cx="12" cy="12" r="3"/><path d="M12 9V3M14.500 14l5 4M9.500 14l-5 4"/>', tools: '<path d="M4 20l9-9M13 11a5 5 0 0 0 7-6l-3 3-3-1-1-3 3-2a5 5 0 0 0-6 7"/>',
  warn: '<path d="M12 3L2 20h20zM12 10v4M12 17v.1"/>', calendar: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', lock: '<path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', check: '<path d="M5 12l5 5 9-10"/>', people: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a6 6 0 0 1 3 6"/>',
};
const icon = n => `<i class="material-icons" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[n]}</svg></i>`;
const chip = t => `<span class="call-chip">${esc(t)}</span>`;
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const title = (i, t, extra = '') => `<div class="section-block-title row-between"><span style="display:flex;gap:7px;align-items:center">${icon(i)} ${t}</span>${extra}</div>`;
const now = () => new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// Follow the display choices made on the portfolio.
try {
  document.documentElement.classList.toggle('colorblind', localStorage.getItem('colorblind') === 'on');
  document.documentElement.classList.toggle('still', localStorage.getItem('motion') === 'off');
} catch {}

// ── STATE ──
const KEY = 'war-room-demo-v1';
let state;
let ui = { tab: 'info', os: 'dashboard', meeting: 'm3', filter: 'all' };
const fresh = () => ({ in: false, projects: SEED_CLIENTS.map(makeProject) });
function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
try { state = JSON.parse(sessionStorage.getItem(KEY)); } catch {}
if (!Array.isArray(state?.projects)) state = fresh();
const current = () => state.projects.find(p => '#/project/' + p.id === location.hash);

function toast(text, type = 'success') {
  const el = $('toast');
  el.textContent = text;
  el.className = 'show ' + type;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.className = ''; }, 3200);
}

// ── DERIVED DATA ──
const isLate = t => t.status !== 'Completed' && t.due < iso(new Date());
function progress(p) {
  const all = p.phases.flatMap(x => x.tasks);
  const done = all.filter(t => t.status === 'Completed').length;
  return { total: all.length, done, active: all.filter(t => t.status === 'In Progress').length, late: all.filter(isLate).length, pct: Math.round(done / all.length * 100) };
}
const phaseOf = p => (p.phases.find(x => x.tasks.some(t => t.status !== 'Completed')) || p.phases.at(-1)).name;
const visible = p => p.signals.filter(s => !s.hidden);
const proposed = p => visible(p).filter(s => s.status === 'proposed');
const overdueDates = p => p.status === 'Completed' ? 0 : ['mig', 'int'].filter(k => p[k + 'Date'] && !p[k + 'Complete'] && p[k + 'Date'] < iso(new Date())).length;
const daysTo = s => Math.round((parse(s) - parse(iso(new Date()))) / DAY);
const hours = p => p.timesheet.reduce((n, e) => n + Number(e.hours), 0);
const when = n => n < 0 ? `${-n}d ago` : n === 0 ? 'today' : `${n}d`;
const meetingOf = (p, id) => p.meetings.find(m => m.id === id);
const notePath = m => `meetings/${m.date}-${slug(m.title)}.md`;
const speaker = (p, who) => ({ im: 'You', mig: p.migLead, int: p.intLead, cust: p.contact.split(',')[0] })[who];

// ── SHELL ──
function route() {
  $('login').hidden = state.in;
  $('app').hidden = !state.in;
  closeModal();
  const profile = location.hash === PROFILE_HASH;
  if (profile && !state.in) { state.in = true; save(); return route(); } // The resume link skips the demo login.
  if (!state.in) { $('sign-in').focus(); return; }
  const p = current();
  const page = p ? 'project' : location.hash === '#/signals' ? 'signals' : location.hash === '#/reports' ? 'reports' : 'projects';
  $('sidebar').innerHTML = `
    <a class="sidebar-brand" href="../" title="Back to portfolio" aria-label="Back to portfolio"><span class="brand-mark">W</span></a>
    <div class="sidebar-nav">${[['projects', '', 'folder', 'Projects'], ['signals', 'signals', 'flare', 'Signals'], ['reports', 'reports', 'chart', 'Reports']].map(([id, to, i, label]) =>
      `<button class="sidebar-item ${page === id || (p && id === 'projects') ? 'active' : ''}" data-a="go" data-v="${to}" title="${label}" aria-label="${label}">${icon(i)}</button>`).join('')}</div>
    <div class="sidebar-bottom">
      <button class="sidebar-action" data-a="reset" title="Reset demo" aria-label="Reset demo">${icon('reset')}</button>
      <button class="sidebar-action" data-a="logout" title="Sign out" aria-label="Sign out">${icon('logout')}</button>
    </div>`;
  $('main').innerHTML = '<div class="demo-strip">Every customer here is fictional. Your changes stay in this browser tab and nothing is sent anywhere.</div>' +
    ({ projects: dashboard, signals: signalsPage, reports: reportsPage })[page]?.() || '';
  if (p) $('main').innerHTML = projectView(p);
  if (profile) $('main').innerHTML = profileView();
  document.title = (profile ? PROFILE.name + ' · ' : p ? p.client + ' · ' : '') + 'IM War Room demo';
  window.scrollTo(0, 0);
}

const head = (h, sub, right = '') => `<div class="page-head"><div><h1>${h}</h1><p>${sub}</p></div>${right}</div>`;

// ── DASHBOARD ──
function dashboard() {
  const active = state.projects.filter(p => p.status !== 'Completed' && p.status !== 'On Hold');
  const risk = active.filter(p => p.health === 'At Risk').length;
  const overdue = state.projects.reduce((n, p) => n + overdueDates(p), 0);
  const stat = (v, l, red) => `<div class="stat"><div class="stat-val" ${red ? 'style="color:var(--red)"' : ''}>${v}</div><div class="stat-label">${l}</div></div>`;
  const group = (label, list) => list.length ? `<div class="section-label" style="margin-top:32px">${label}</div><div class="projects-grid">${list.map(card).join('')}</div>` : '';
  return head('IM War Room', 'Your personal engagement tracker', `<div class="dash-stats">${stat(active.length, 'Active')}${stat(risk, 'At Risk', risk)}${overdue ? stat(overdue, 'Overdue', 1) : ''}</div>`) + `
    <div class="dash-tab-pane active">
      ${profileCard()}
      <div class="row-between" style="margin-bottom:14px"><div class="section-label">Active</div>
        <button class="btn primary" data-a="new">${icon('plus')} Add Engagement</button></div>
      ${active.length ? `<div class="projects-grid">${active.map(card).join('')}</div>` : '<div class="empty-state"><div class="empty-title">No active engagements</div><div class="empty-sub">Add an engagement to get started.</div></div>'}
      ${group('On Hold', state.projects.filter(p => p.status === 'On Hold'))}
      ${group('Completed', state.projects.filter(p => p.status === 'Completed'))}
    </div>`;
}
function card(p) {
  const left = p.golive ? daysTo(p.golive) : null, late = overdueDates(p), signals = proposed(p).length;
  return `<div class="project-card" role="link" tabindex="0" data-a="go" data-v="project/${p.id}">
    <div class="card-top"><div><div class="card-client">${esc(p.client)}</div><div class="card-psa">${esc(p.psa)}</div></div>
      <div class="card-badges"><span class="badge health-${slug(p.health)}">${esc(p.health)}</span>${late ? `<span class="badge overdue">⚠ ${late} overdue</span>` : ''}</div></div>
    <div class="card-meta"><div class="meta-item">Migration <strong>${esc(p.migLead)}</strong></div><div class="meta-item">Integration <strong>${esc(p.intLead)}</strong></div>
      ${p.golive ? `<div class="meta-item">Go-live <strong>${fmt(p.golive)} (${when(left)})</strong></div>` : ''}<div class="meta-item">⏱ <strong>${+hours(p).toFixed(1)}h logged</strong></div></div>
    <div class="card-footer"><div class="chips"><span class="badge status-${slug(p.status)}">${esc(p.status)}</span><span class="badge complexity-${slug(p.complexity)}">${esc(p.complexity)}</span>
      ${p.migComplete ? '<span class="badge task-done">✓ Mig</span>' : ''}${p.intComplete ? '<span class="badge task-done">✓ Int</span>' : ''}</div>
      <div class="action-count">${signals ? `${signals} signal${signals > 1 ? 's' : ''} to review` : `${progress(p).pct}% complete`}</div></div>
  </div>`;
}

// ── PROJECT ──
const TABS = [['info', 'info', 'Project Info'], ['status', 'timeline', 'Project Status'], ['calls', 'intel', 'Meeting Intel'], ['knowledge', 'hub', 'Project OS'], ['tools', 'tools', 'Tools']];
function projectView(p) {
  return `<div class="project-topbar"><div class="project-topbar-left">
      <button class="back-btn" data-a="go" data-v="" aria-label="Back to projects">${icon('back')}</button>
      <div><h1 class="pv-client" id="pv-client">${esc(p.client)}</h1><div class="pv-psa">${esc(p.psa)} · Fictional project</div></div></div>
      <button class="btn danger" data-a="delete">Delete</button></div>
    <div class="proj-tabs" role="tablist">${TABS.map(([id, i, label]) => `<button class="proj-tab ${ui.tab === id ? 'active' : ''}" role="tab" aria-selected="${ui.tab === id}" data-a="tab" data-v="${id}">${icon(i)} ${label}</button>`).join('')}</div>
    <div class="project-body"><div class="project-main" id="pane">${pane(p)}</div><aside class="project-sidebar" id="side">${side(p)}</aside></div>`;
}
const pane = p => ({ info: infoTab, status: statusTab, calls: callsTab, knowledge: osTab, tools: toolsTab })[ui.tab](p);
function redraw() {
  const p = current();
  if (!p) return route();
  $('pane').innerHTML = pane(p);
  $('side').innerHTML = side(p);
  save();
}

function field(p, key, label, type = 'text') {
  const opts = { complexity: ['Low', 'Medium', 'High'], health: ['On Track', 'Needs Attention', 'At Risk'], status: ['Active', 'On Hold', 'Completed'] }[key];
  const attrs = `class="qr-input" id="f-${key}" data-f="${key}"`;
  return `<div class="qr-field ${key === 'context' ? 'full' : ''}"><label class="qr-label" for="f-${key}" style="display:block">${label}</label>${opts
    ? `<select ${attrs}>${opts.map(o => `<option ${p[key] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`
    : `<input ${attrs} type="${type}" value="${esc(p[key])}">`}</div>`;
}
function issues(p) {
  const list = visible(p).filter(s => s.severity === 'high' && s.status !== 'dismissed').map(s => [s.title, s.status === 'applied' ? 'In progress' : 'Waiting for your review', 'high']);
  p.phases.flatMap(x => x.tasks).filter(isLate).forEach(t => list.push([t.name, `Overdue since ${fmt(t.due)} · ${t.owner}`, 'medium']));
  return list;
}
function infoTab(p) {
  const list = issues(p);
  const commit = (k, label) => {
    const done = p[k + 'Complete'], date = p[k + 'Date'], n = date ? daysTo(date) : 0;
    return `<div class="commitment-col ${done ? 'task-complete' : ''}"><label class="qr-label" for="f-${k}Date" style="display:block">${label}</label>
      <input class="qr-input" type="date" id="f-${k}Date" data-f="${k}Date" value="${esc(date)}">
      <div class="task-complete-bar"><span class="task-done-stamp" ${done ? '' : `style="color:var(--${n < 0 ? 'red' : 'text2'})"`}>${done ? '✓ Completed ' + esc(done) : date ? n < 0 ? `${-n}d overdue` : n ? `${n}d left` : 'Due today' : ''}</span>
      <button class="task-complete-btn ${done ? 'done' : ''}" data-a="complete" data-v="${k}">${done ? '↩ Undo Complete' : '✓ Mark Complete'}</button></div></div>`;
  };
  const stream = (key, label, hint, btn) => `<div class="commitment-col followup-card"><label class="qr-label" for="new-${key}" style="display:block">${label}</label>
    <div class="followup-stream">${p[key].length ? p[key].map((e, i) => `<div class="log-entry"><div class="log-dot">📝</div><div class="log-content" style="display:flex;justify-content:space-between;gap:10px"><div><div class="log-ts">${esc(e.ts)}</div><div class="log-text">${esc(e.text)}</div></div>
      <button class="call-micro-btn ${key === 'meetingNotes' ? 'del' : ''}" data-a="remove" data-v="${key}:${i}" aria-label="${key === 'meetingNotes' ? 'Delete note' : 'Mark task done'}">${key === 'meetingNotes' ? '✕' : '✓'}</button></div></div>`).reverse().join('') : '<div class="no-items">Nothing here yet.</div>'}</div>
    <textarea class="log-input" id="new-${key}" placeholder="${hint}"></textarea><div class="followup-actions"><button class="btn primary" data-a="add" data-v="${key}">${btn}</button></div></div>`;
  return `<div class="section-block">${title('info', 'Quick Reference')}<div class="qr-grid">
      ${field(p, 'client', 'Client Name')}${field(p, 'psa', 'PSA Tool')}${field(p, 'migLead', 'Migration Lead')}${field(p, 'intLead', 'Integration Lead')}
      ${field(p, 'contact', 'Primary Contact')}${field(p, 'golive', 'Target Go-Live', 'date')}${field(p, 'complexity', 'Complexity')}${field(p, 'health', 'My Health')}${field(p, 'status', 'Status')}${field(p, 'context', 'Special Instructions / Context')}</div></div>
    <div class="divider"></div>
    <div class="section-block">${title('warn', 'Key Issues')}${list.length ? `<div class="project-issue-list">${list.map(([t, r, s]) => `<div class="project-issue-card ${s}"><div class="project-issue-main"><div class="project-issue-title">${esc(t)}</div><div class="project-issue-reason">${esc(r)}</div></div><span class="project-issue-badge">${s}</span></div>`).join('')}</div>` : '<div class="no-items">No key issues flagged.</div>'}</div>
    <div class="divider"></div>
    <div class="section-block">${title('calendar', 'Team Commitment Dates')}<div class="commitment-grid">${commit('mig', 'Migration Completion')}${commit('int', 'Integration Completion')}</div></div>
    <div class="divider"></div>
    <div class="section-block">${title('info', 'Meeting Notes &amp; Pending Tasks')}<div class="commitment-grid">
      ${stream('meetingNotes', 'Meeting Notes', 'Add takeaways or decisions…', '+ Add Note')}${stream('pendingTasks', 'Pending Tasks', 'Add a follow-up or next action…', '+ Add Task')}</div></div>`;
}

function side(p) {
  const meet = (m, past) => `<button class="meeting-item link" data-a="${past ? 'meeting' : 'upcoming'}" data-v="${m.id}"><span class="meeting-time" style="display:block">${fmt(m.date)} · ${m.time}</span><span class="meeting-title" style="display:block">${esc(m.title)}</span><span class="meeting-details">${past ? 'View meeting intel →' : m.moved ? `Moved from ${fmt(m.moved)}` : 'Upcoming'}</span></button>`;
  return `<div class="section-block">${title('calendar', 'Meetings')}<div class="meetings-list">${[...p.upcoming].sort((a, b) => a.date.localeCompare(b.date)).map(m => meet(m)).join('')}${[...p.meetings].reverse().map(m => meet(m, 1)).join('')}</div></div>
    <div class="divider"></div>
    <div class="section-block">${title('lock', 'Private Notes')}<textarea class="notes-area" data-f="privateNotes" aria-label="Private notes" placeholder="Your private scratchpad…">${esc(p.privateNotes)}</textarea><div class="notes-hint">Auto-saved in this tab.</div></div>
    <div class="divider"></div>
    <div class="section-block">${title('clock', 'Time Tracker', '<button class="btn primary" style="font-size:11px;padding:4px 10px" data-a="time">+ Add Entry</button>')}
      <div class="timesheet-total"><div><span class="timesheet-total-val">${+hours(p).toFixed(1)}</span> <span style="font-size:13px;color:var(--text2)">hrs</span></div><div class="timesheet-total-label">total logged</div></div>
      <div class="timesheet-list">${[...p.timesheet].sort((a, b) => b.date.localeCompare(a.date)).map(e => `<div class="timesheet-entry"><span class="timesheet-entry-hours">${+Number(e.hours).toFixed(1)}</span><span class="timesheet-entry-hrs-label">hrs</span><span class="timesheet-entry-date">${fmt(e.date)}</span><span style="flex:1;font-size:11px;color:var(--text2)">${esc(e.desc)}</span></div>`).join('')}</div></div>`;
}

const barColor = n => n >= 100 ? 'var(--green)' : n >= 50 ? 'var(--accent)' : n > 0 ? 'var(--yellow)' : 'var(--border2)';
function statusTab(p) {
  const g = progress(p), openAt = p.phases.findIndex(x => x.tasks.some(t => t.status !== 'Completed'));
  const box = (v, l, c) => `<div class="rl-summary-card"><div class="rl-summary-val" style="color:var(--${c})">${v}</div><div class="rl-summary-label">${l}</div></div>`;
  return `<div class="row-between" style="margin-bottom:20px"><div><h2 style="font-size:17px">${esc(p.client)}</h2><div style="font-size:12px;color:var(--text2)">Status: <strong>${esc(p.status)}</strong> · Simulated PSA sync at ${new Date(p.synced).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</div></div><button class="btn" data-a="sync">↻ Sync</button></div>
    <div class="rl-summary-grid">${box(g.total, 'Total Tasks', 'text')}${box(g.done, 'Completed', 'green')}${box(g.active, 'In Progress', 'accent')}${box(g.late, 'Overdue', g.late ? 'red' : 'text3')}</div>
    <div style="margin-bottom:24px"><div class="row-between" style="margin-bottom:6px"><span class="qr-label" style="margin:0">Overall Progress</span><strong style="font-size:13px;color:${barColor(g.pct)}">${g.pct}%</strong></div>
      <div style="height:8px;background:var(--border2);border-radius:99px;overflow:hidden"><div style="height:100%;width:${g.pct}%;background:${barColor(g.pct)}"></div></div></div>
    <div class="section-label">Phases &amp; Tasks</div>${p.phases.map((x, i) => {
      const done = x.tasks.filter(t => t.status === 'Completed').length, pct = Math.round(done / x.tasks.length * 100), late = x.tasks.filter(isLate).length;
      return `<div class="rl-phase-row"><button class="rl-phase-header" data-a="phase" aria-expanded="${i === openAt}"><span style="display:flex;align-items:center;gap:10px"><span style="width:8px;height:8px;border-radius:50%;background:${barColor(pct)}"></span><span class="rl-phase-name">${esc(x.name)}</span></span>
        <span class="rl-phase-meta"><span style="font-size:11px;color:var(--text2)">${done}/${x.tasks.length}${late ? ` <span style="color:var(--red)">· ${late}⚠</span>` : ''}</span><span class="rl-progress-bar"><span class="rl-progress-fill" style="display:block;width:${pct}%;background:${barColor(pct)}"></span></span><span class="rl-progress-pct">${pct}%</span> ▾</span></button>
        <div class="rl-task-list ${i === openAt ? 'open' : ''}">${x.tasks.map(t => `<div class="rl-task-item"><div class="rl-task-status" style="background:var(--${t.status === 'Completed' ? 'green' : isLate(t) ? 'red' : t.status === 'In Progress' ? 'accent' : 'border'})"></div><div class="rl-task-name" ${t.status === 'Completed' ? 'style="text-decoration:line-through;opacity:.6"' : ''}>${esc(t.name)}</div><div class="rl-task-assignee">${esc(t.owner)}</div><div class="rl-task-due" ${isLate(t) ? 'style="color:var(--red)"' : ''}>${fmt(t.due)}${isLate(t) ? ' ⚠' : ''}</div></div>`).join('')}</div></div>`;
    }).join('')}`;
}

// ── MEETING INTEL ──
function callsTab(p) {
  const m = meetingOf(p, ui.meeting) || p.meetings.at(-1);
  const list = (label, items, none) => `<div class="call-detail-card"><div class="call-detail-card-label">${label}</div>${items.length ? items.map(x => `<div class="call-detail-card-sub" style="margin-top:0">${esc(x)}</div>`).join('') : `<div class="call-detail-card-sub" style="margin-top:0;color:var(--text3)">${none}</div>`}</div>`;
  return `<div class="section-block">${title('intel', 'Meeting Intelligence')}
      <div class="chips" style="margin-bottom:16px" role="group" aria-label="Recorded meetings">${p.meetings.map(x => `<button class="btn ${x.id === m.id ? 'primary' : ''}" data-a="meeting" data-v="${x.id}">${esc(x.title)}</button>`).join('')}</div>
      <div class="settings-card" style="max-width:none"><div class="call-detail-kicker">Reviewed call</div><h2 class="call-detail-title">${esc(m.title)}</h2>
        <div class="call-detail-meta" style="margin-bottom:14px"><span>${fmt(m.date)} · ${m.time}</span><span>${m.min} min</span><button class="text-link" data-a="note" data-v="${m.id}">${notePath(m)}</button></div>
        <p style="font-size:14px;line-height:1.6;margin-bottom:16px">${esc(m.summary)}</p>
        <div class="call-detail-grid">${list('Decisions', m.decisions, 'No decisions recorded.')}${list('Actions', m.actions, 'No actions recorded.')}${list('Risks', m.risks, 'No risks raised.')}</div>
        <div class="call-detail-card-label" style="margin-top:20px">Transcript excerpt</div>
        ${m.lines.map(([w, t]) => `<div class="call-transcript-line" style="display:block;padding:10px 12px;margin-bottom:6px"><strong style="font-size:11px;color:var(--${w === 'cust' ? 'accent' : 'text2'})">${esc(speaker(p, w))}</strong><div style="font-size:13px;line-height:1.55;color:var(--text2)">${esc(t)}</div></div>`).join('')}</div></div>
    <div class="section-block">${title('flare', 'Meeting Intel Signal Log', `<button class="btn primary" data-a="scan">${icon('flare')} Scan meetings</button>`)}
      <p class="calls-helper">Signals are clues found in conversations. Apply one to update the project, or dismiss it.</p>${visible(p).map(s => signalCard(p, s)).reverse().join('')}</div>`;
}
function signalCard(p, s, global) {
  const m = meetingOf(p, s.src), c = `var(--${{ high: 'red', medium: 'yellow', low: 'accent' }[s.severity]})`;
  return `<div class="settings-card signal" style="border-left:3px solid ${c}"><div class="chips">${chip(s.kind)}<span class="call-chip" style="color:${c}">${s.severity}</span>${chip(s.confidence + '% confidence')}${global ? chip(p.client) : ''}${s.status !== 'proposed' ? chip(s.status) : ''}</div>
    <h3>${esc(s.title)}</h3><p>${esc(s.summary)}</p>
    <div class="evidence"><div class="qr-label">Evidence</div>“${esc(s.quote)}”<br><button class="text-link" data-a="note" data-v="${m.id}" data-p="${p.id}">${esc(m.title)} · ${fmt(m.date)}</button></div>
    <p style="margin-top:10px"><strong>Recommended:</strong> ${esc(s.rec)}</p>
    ${s.status === 'proposed' ? `<div class="chips" style="margin-top:12px"><button class="btn primary" data-a="apply" data-v="${s.id}" data-p="${p.id}">${icon('check')} Apply</button><button class="btn" data-a="dismiss" data-v="${s.id}" data-p="${p.id}">Dismiss</button></div>` : ''}</div>`;
}
function applySignal(p, s) {
  const a = s.apply || {}, changed = [];
  s.status = 'applied';
  if (a.move) {
    const [id, date, task] = a.move, m = p.upcoming.find(x => x.id === id);
    if (m.date !== date) { m.moved = m.date; m.date = date; changed.push('schedule'); }
    p.phases.flatMap(x => x.tasks).filter(t => t.name === task).forEach(t => { t.due = date; });
  }
  if (a.stream) p.streams = p.streams.map(x => x[0] === a.stream[0] ? a.stream : x);
  if (a.health && a.health !== p.health) { p.health = a.health; changed.push('health'); }
  if (a.task) { p.pendingTasks.push({ ts: 'From signal · ' + now(), text: a.task }); changed.push('tasks'); }
  if (a.decision) { p.decisions.unshift({ kind: 'Decision', text: a.decision, trail: a.trail, fresh: true }); changed.push('decision log'); }
  toast('Applied. Updated: ' + changed.join(', '));
}

// ── PROJECT OS ──
function attention(p) {
  return proposed(p).map(s => [s.kind, s.title, s.severity, 'Review in Meeting Intel']).concat(
    p.phases.flatMap(x => x.tasks).filter(isLate).map(t => ['Overdue', t.name, 'high', `${t.owner} · due ${fmt(t.due)}`]));
}
const openTasks = p => p.pendingTasks.map(t => ({ text: t.text, owner: 'You', due: '' })).concat(
  p.phases.flatMap(x => x.tasks).filter(t => t.status !== 'Completed').map(t => ({ text: t.name, owner: t.owner, due: t.due })).sort((a, b) => a.due.localeCompare(b.due)));
function osTab(p) {
  const g = progress(p), att = attention(p), acts = openTasks(p), start = p.meetings[0].date;
  const next = [...p.upcoming].sort((a, b) => a.date.localeCompare(b.date))[0];
  const span = p.golive ? Math.max(1, daysTo(p.golive) - daysTo(start)) : 1, time = Math.min(100, Math.max(0, Math.round(-daysTo(start) / span * 100)));
  const metric = (l, v) => `<div class="kn-metric"><div class="kn-state-label">${l}</div><div class="kn-state-value">${esc(v)}</div></div>`;
  const bar = (l, pct, meta) => `<div class="kn-progress-card"><div class="kn-progress-top"><div class="kn-state-label">${l}</div><div class="kn-progress-pct">${pct}%</div></div><div class="kn-progress-track"><div class="kn-progress-fill" style="width:${pct}%"></div></div><div class="kn-progress-meta">${esc(meta)}</div></div>`;
  const attList = list => list.length ? `<div class="kn-attention-list">${list.map(([k, t, s, m]) => `<div class="kn-attention-item ${s === 'high' ? 'danger' : 'warning'}"><div class="kn-attention-top"><span class="kn-pill ${s === 'high' ? 'danger' : 'warning'}">${esc(k)}</span></div><div class="kn-attention-title">${esc(t)}</div><div class="kn-attention-meta"><span>${esc(m)}</span></div></div>`).join('')}</div>` : '<div class="no-items">Nothing needs attention.</div>';
  const actList = list => `<div class="kn-preview-list">${list.map(t => `<div class="kn-preview-row"><div class="kn-preview-main"><div class="kn-preview-title">${esc(t.text)}</div><div class="kn-action-meta"><span>${esc(t.owner)}</span><span>${t.due ? 'Due ' + fmt(t.due) : 'No due date'}</span></div></div></div>`).join('') || '<div class="no-items">No open actions.</div>'}</div>`;
  const panes = {
    dashboard: () => `<div class="kn-brief"><div class="kn-brief-main"><div class="kn-kicker">Project Brief</div><div class="kn-brief-status">${esc(p.health)} · ${esc(phaseOf(p))}</div><div class="kn-brief-next">${esc(proposed(p)[0]?.rec || acts[0]?.text || 'No next move recorded.')}</div></div>
      <div class="kn-brief-metrics">${metric('Health', p.health)}${metric('Go-live', fmt(p.golive))}${metric('Next session', next ? `${fmt(next.date)} · ${next.title}` : 'None')}${metric('Open actions', acts.length)}</div></div>
      <div class="kn-progress-grid">${bar('Timeline', time, `${fmt(start)} to ${fmt(p.golive)}`)}${bar('Overall Progress', g.pct, `${g.done} of ${g.total} tasks complete`)}</div>
      <div class="kn-dashboard-grid"><div class="kn-dashboard-panel">${title('warn', 'Needs Attention')}${attList(att.slice(0, 3))}</div><div class="kn-dashboard-panel">${title('check', 'Next Actions')}${actList(acts.slice(0, 5))}</div></div>`,
    attention: () => attList(att), actions: () => actList(acts),
    workstreams: () => `<div class="kn-workstream-grid">${p.streams.map(([n, s, r]) => `<div class="kn-workstream"><div class="kn-workstream-top"><div class="kn-workstream-title">${n}</div><span class="kn-pill ${/risk|blocked/.test(s) ? 'danger' : ''}">${s}</span></div><div class="kn-workstream-reason">${esc(r)}</div></div>`).join('')}</div>`,
    decisions: () => `<p class="calls-helper">Follow any decision back to the conversations that led to it.</p><div class="kn-decision-list">${p.decisions.map(d => `<div class="kn-decision-item"><div class="kn-decision-kind">${d.kind}</div><div class="kn-decision-text">${esc(d.text)}</div><details class="trace" ${d.fresh ? 'open' : ''}><summary>Trace this back</summary><ol class="trail">${d.trail.map(([id, t]) => { const m = meetingOf(p, id); return `<li><button data-a="note" data-v="${id}">${fmt(m.date)} · ${esc(m.title)}</button>${esc(t)}</li>`; }).join('')}</ol></details></div>`).join('')}</div>`,
    sources: () => `<div class="kn-source-list">${p.meetings.map(m => `<button class="kn-source-row link" data-a="note" data-v="${m.id}"><span class="kn-source-main"><span class="kn-source-title" style="display:block">${esc(m.title)}</span><span class="kn-source-path" style="display:block">${notePath(m)}</span><span class="kn-source-excerpt">${esc(m.summary)}</span></span>${chip('meeting note')}</button>`).join('')}</div>`,
  };
  const counts = { attention: att.length, actions: acts.length, workstreams: p.streams.length, decisions: p.decisions.length, sources: p.meetings.length };
  return `<div class="section-block"><div class="kn-header"><div>${title('hub', 'Project OS Network')}<div class="calls-helper" style="margin:0">Meetings, decisions and actions, linked together.</div></div>
      <div class="kn-header-actions"><button class="btn primary" data-a="ask">Ask Project</button><button class="btn" data-a="update">Weekly Update</button></div></div></div>
    <div class="kn-os-tabs" role="tablist">${Object.keys(panes).map(k => `<button class="kn-os-tab ${ui.os === k ? 'active' : ''}" role="tab" aria-selected="${ui.os === k}" data-a="os" data-v="${k}"><span>${k[0].toUpperCase() + k.slice(1)}</span>${counts[k] ? `<strong>${counts[k]}</strong>` : ''}</button>`).join('')}</div>
    <div class="section-block kn-tab-pane">${panes[ui.os]()}</div>`;
}
function noteText(p, m) {
  const others = p.meetings.filter(x => x !== m).map(x => `[[${notePath(x)}]]`);
  const sec = (h, l) => l.length ? `\n## ${h}\n${l.map(x => '- ' + x).join('\n')}\n` : '';
  return `# ${m.title}\n\nProject: ${p.client}\nDate: ${fmt(m.date)}, ${m.time}\n\n${m.summary}\n${sec('Decisions', m.decisions)}${sec('Actions', m.actions)}${sec('Risks', m.risks)}${sec('Transcript excerpt', m.lines.map(([w, t]) => `${speaker(p, w)}: ${t}`))}${sec('Linked notes', others)}`;
}
function weeklyUpdate(p) {
  const g = progress(p), acts = openTasks(p).slice(0, 4), d = p.decisions.filter(x => x.kind === 'Decision')[0], next = [...p.upcoming].sort((a, b) => a.date.localeCompare(b.date))[0];
  return `Hi ${p.contact.split(' ')[0]},\n\nHere is this week’s update for ${p.client}.\n\nStatus: ${p.health}\nPhase: ${phaseOf(p)}\nProgress: ${g.done} of ${g.total} tasks complete\nTarget go-live: ${fmt(p.golive)}\n\nLatest decision\n- ${d ? d.text : 'None this week'}\n\nNeeds attention\n${attention(p).slice(0, 3).map(x => '- ' + x[1]).join('\n') || '- Nothing at the moment'}\n\nNext actions\n${acts.map(a => `- ${a.text} (${a.owner}${a.due ? ', ' + fmt(a.due) : ''})`).join('\n')}\n\nNext session: ${next ? `${next.title}, ${fmt(next.date)} at ${next.time}` : 'To be agreed'}\n\nThanks,\nYour engagement manager`;
}
// Answers are looked up from the project record. No AI model is involved in the demo.
function answer(p, q) {
  const has = r => r.test(q.toLowerCase()), d = p.decisions[0];
  if (has(/why|decid|decision/)) return `${d.text}\n\nHow we got there:\n${d.trail.map(([id, t]) => `• ${meetingOf(p, id).title}: ${t}`).join('\n')}`;
  if (has(/risk|block|issue|worr|wrong|attention/)) return attention(p).map(x => `• ${x[1]} (${x[0].toLowerCase()})`).join('\n') || 'Nothing needs attention right now.';
  if (has(/next|action|todo|to do|task/)) return openTasks(p).slice(0, 5).map(t => `• ${t.text} · ${t.owner}${t.due ? ' · ' + fmt(t.due) : ''}`).join('\n') || 'There are no open actions.';
  if (has(/live|launch|date|when|schedule|meeting/)) return `Go-live is planned for ${fmt(p.golive)}.\n\nComing up:\n${p.upcoming.map(m => `• ${m.title}, ${fmt(m.date)} at ${m.time}`).join('\n')}`;
  if (has(/who|owner|contact|team|lead/)) return `Primary contact: ${p.contact}\nMigration lead: ${p.migLead}\nIntegration lead: ${p.intLead}`;
  if (has(/status|progress|health|how/)) { const g = progress(p); return `${p.health}, in ${phaseOf(p)}. ${g.done} of ${g.total} tasks are complete and ${g.late} ${g.late === 1 ? 'is' : 'are'} overdue.`; }
  return 'This demo uses scripted lookups, so I can only answer questions about status, risks, decisions, dates, people and next actions.';
}

// ── TOOLS ──
function toolsTab() {
  const tool = (a, i, t, d) => `<div class="tool-card" data-a="${a}"><div class="tool-card-icon">${icon(i)}</div><div class="tool-card-title">${t}</div><div class="tool-card-desc">${d}</div><button class="btn primary" data-a="${a}">Open</button></div>`;
  return `<div class="section-block">${title('tools', 'Project Tools')}<p class="calls-helper">Do routine project work in bulk, with a check before anything changes.</p><div class="tools-grid">
    ${tool('invite', 'people', 'Bulk User Invite', 'Check a list of users for missing teams, invalid roles and duplicates, then invite the valid ones.')}
    ${tool('handover', 'info', 'Handover Document', 'Turn the project record into a handover for the support team.')}</div></div>`;
}
const ROLES = ['Admin', 'Manager', 'Member'];
const INVITES = 'Amara Holt, amara@example.com, Manager, Delivery\nJonas Pike, jonas@example.com, Member,\nLucia Marsh, lucia@example.com, Superuser, Finance\nBen Ashdown, ben@example.com, Member, Delivery\nBen Ashdown, ben@example.com, Member, Operations';
function checkInvites(text) {
  const seen = new Set();
  return text.split('\n').filter(l => l.trim()).map(line => {
    const [name = '', email = '', role = '', team = ''] = line.split(',').map(x => x.trim()), bad = [];
    if (!name) bad.push('Missing name');
    if (!/^\S+@\S+\.\S+$/.test(email)) bad.push('Invalid email');
    if (!ROLES.includes(role)) bad.push(`Role must be ${ROLES.join(', ')}`);
    if (!team) bad.push('Missing team');
    if (seen.has(email.toLowerCase())) bad.push('Duplicate email');
    seen.add(email.toLowerCase());
    return { name, email, role, team, bad };
  });
}
function previewInvites() {
  const rows = checkInvites($('invite-csv').value), ok = rows.filter(r => !r.bad.length).length;
  $('invite-out').innerHTML = `<div class="invite-table"><table class="report-table"><thead><tr><th>User</th><th>Role</th><th>Team</th><th>Check</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.name)}<br><small>${esc(r.email)}</small></td><td>${esc(r.role)}</td><td>${esc(r.team) || '—'}</td><td class="${r.bad.length ? 'bad' : 'good'}">${r.bad.length ? esc(r.bad.join('. ')) : 'Ready'}</td></tr>`).join('')}</tbody></table></div>
    <div class="modal-actions"><span style="flex:1;font-size:12px;color:var(--text2)">${ok} ready, ${rows.length - ok} skipped until fixed</span><button class="btn primary" data-a="send-invites" data-v="${ok}" ${ok ? '' : 'disabled'}>Invite ${ok} user${ok === 1 ? '' : 's'}</button></div>`;
}

// ── SIGNALS AND REPORTS ──
function signalsPage() {
  const all = state.projects.flatMap(p => visible(p).map(s => [p, s])), list = all.filter(([, s]) => ui.filter === 'all' || s.status === ui.filter);
  return head('Signals', 'Clues from customer conversations, across every engagement') + `<div class="dash-tab-pane active"><div class="chips" style="margin-bottom:18px">${['all', 'proposed', 'applied', 'dismissed'].map(f => `<button class="btn ${ui.filter === f ? 'primary' : ''}" aria-pressed="${ui.filter === f}" data-a="filter" data-v="${f}">${f[0].toUpperCase() + f.slice(1)} · ${f === 'all' ? all.length : all.filter(([, s]) => s.status === f).length}</button>`).join('')}</div>
    ${list.map(([p, s]) => signalCard(p, s, 1)).join('') || '<div class="no-items">No signals here.</div>'}</div>`;
}
function reportsPage() {
  return head('Reports', 'Delivery health across every engagement') + `<div class="dash-tab-pane active"><div class="report-page-table-wrap"><table class="report-table"><thead><tr><th>Client</th><th>Health</th><th>Phase</th><th>Progress</th><th>Overdue</th><th>Go-live</th><th>Hours</th></tr></thead><tbody>
    ${state.projects.map(p => { const g = progress(p); return `<tr><td><button class="text-link client-link" data-a="go" data-v="project/${p.id}">${esc(p.client)}</button></td><td><span class="badge health-${slug(p.health)}">${esc(p.health)}</span></td><td>${esc(phaseOf(p))}</td><td>${g.pct}%</td><td>${g.late}</td><td>${fmt(p.golive)}</td><td>${+hours(p).toFixed(1)}</td></tr>`; }).join('')}</tbody></table></div></div>`;
}

// ── MODAL ──
let opener;
function modal(heading, body, wide) {
  opener = document.activeElement;
  $('modal-overlay').innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-h"><div class="row-between" style="margin-bottom:18px"><h2 class="modal-title" id="modal-h" style="margin:0">${heading}</h2><button class="btn" data-a="close" aria-label="Close">✕</button></div>${body}</div>`;
  $('modal-overlay').classList.add('open');
  $('modal-overlay').querySelector('input, textarea, .btn').focus();
}
function closeModal() {
  if (!$('modal-overlay').classList.contains('open')) return;
  $('modal-overlay').classList.remove('open');
  $('modal-overlay').innerHTML = '';
  if (opener?.isConnected) opener.focus();
}
const docModal = (h, text) => modal(h, `<div class="note-doc" id="doc-text">${esc(text)}</div><div class="modal-actions"><button class="btn primary" data-a="copy">Copy</button></div>`, 1);
function askModal(p) {
  modal('Ask Project', `<p class="calls-helper">Scripted demo answers, looked up from this project’s record.</p>
    <div id="ask-log" class="kn-copilot-log" aria-live="polite" style="max-height:38vh;overflow:auto">${p.chat.map(([q, a]) => `<div class="kn-copilot-message user"><div class="kn-copilot-body"><div class="kn-copilot-bubble">${esc(q)}</div></div></div><div class="kn-copilot-message assistant"><div class="kn-copilot-avatar">W</div><div class="kn-copilot-body"><div class="kn-copilot-bubble" style="white-space:pre-wrap">${esc(a)}</div></div></div>`).join('')}</div>
    <div class="chips" style="margin:14px 0">${['Why did we make the latest decision?', 'What are the risks?', 'What happens next?'].map(q => `<button class="kn-suggestion-chip" data-a="ask-q" data-v="${q}">${q}</button>`).join('')}</div>
    <form id="ask-form" style="display:flex;gap:8px"><input class="form-input" id="ask-input" aria-label="Your question" placeholder="Ask about this project…" required><button class="btn primary">Send</button></form>`, 1);
  $('ask-log').scrollTop = 1e6;
}
function ask(q) { const p = current(); p.chat.push([q, answer(p, q)]); save(); askModal(p); }

// Plays the import steps, then creates the engagement.
function createEngagement(client) {
  const steps = ['Creating engagement', 'Loading project plan and tasks', 'Linking meeting notes', 'Checking conversations for signals'];
  modal('Setting up ' + esc(client), `<div aria-live="polite">${steps.map(s => `<div class="sync-line"><span class="mark">○</span>${s}</div>`).join('')}</div><p class="notes-hint" style="margin-top:12px">Simulated PSA import. All data is generated in your browser.</p>`);
  const lines = [...document.querySelectorAll('.sync-line')];
  let i = 0;
  const timer = setInterval(() => {
    if (!lines[0].isConnected) return clearInterval(timer);
    if (i < lines.length) { lines[i].classList.add('done'); lines[i++].querySelector('.mark').textContent = '✓'; return; }
    clearInterval(timer);
    state.projects.unshift(makeProject(client, state.projects.length));
    save();
    location.hash === '' || location.hash === '#/' ? route() : location.hash = '#/';
    toast(client + ' created. Open the card to explore it.');
  }, 380);
}

// ── ACTIONS ──
const actions = {
  go(v) { ui.tab = 'info'; ui.os = 'dashboard'; ui.meeting = 'm3'; if (location.hash === '#/' + v) route(); else location.hash = '#/' + v; },
  logout() { state.in = false; save(); history.replaceState(null, '', '#/'); route(); },
  reset() { modal('Reset the demo?', '<p class="login-sub">This removes your engagements and changes, and restores the original three.</p><div class="modal-actions"><button class="btn" data-a="close">Cancel</button><button class="btn primary" data-a="reset-yes">Reset demo</button></div>'); },
  'reset-yes'() { state = { ...fresh(), in: true }; save(); history.replaceState(null, '', '#/'); route(); toast('Demo reset'); },
  close: closeModal,
  new() { modal('New Engagement', '<form id="new-form"><div class="form-group"><label class="form-label" for="m-client">Customer name</label><input class="form-input" id="m-client" maxlength="60" placeholder="e.g. Northstar Consulting" autocomplete="off" required><div class="notes-hint">Use a made-up name. The project plan, meetings and signals are generated for you.</div></div><div class="modal-actions"><button type="button" class="btn" data-a="close">Cancel</button><button class="btn primary">Create Engagement</button></div></form>'); },
  delete() { modal('Delete this engagement?', `<p class="login-sub">${esc(current().client)} will be removed from this demo.</p><div class="modal-actions"><button class="btn" data-a="close">Cancel</button><button class="btn primary" data-a="delete-yes">Delete</button></div>`); },
  'delete-yes'() { const p = current(); state.projects = state.projects.filter(x => x !== p); save(); location.hash = '#/'; toast('Engagement deleted'); },
  tab(v) { ui.tab = v; const p = current(); document.querySelectorAll('.proj-tab').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); }); $('pane').innerHTML = pane(p); },
  ptab(v) { ui.tab = v; route(); },
  'resume-text'() { docModal('Resume', profileText()); },
  os(v) { ui.os = v; redraw(); },
  filter(v) { ui.filter = v; route(); },
  meeting(v) { ui.meeting = v; actions.tab('calls'); $('pane').scrollIntoView({ block: 'nearest' }); },
  upcoming(v) { const m = current().upcoming.find(x => x.id === v); modal(esc(m.title), `<p class="login-sub">${fmt(m.date)} at ${m.time} · ${m.min} minutes${m.moved ? `<br>Moved from ${fmt(m.moved)}. See Project OS → Decisions for why.` : ''}</p>`); },
  phase(v, el) { const open = el.nextElementSibling.classList.toggle('open'); el.setAttribute('aria-expanded', open); },
  complete(v) { const p = current(); p[v + 'Complete'] = p[v + 'Complete'] ? '' : fmt(iso(new Date())); redraw(); },
  add(v) { const el = $('new-' + v), text = el.value.trim(); if (!text) return el.focus(); current()[v].push({ ts: now(), text }); redraw(); $('new-' + v).focus(); },
  remove(v) { const [key, i] = v.split(':'); current()[key].splice(i, 1); redraw(); toast(key === 'meetingNotes' ? 'Note deleted' : 'Task done'); },
  sync(v, el) { el.disabled = true; el.textContent = 'Syncing…'; const p = current(); setTimeout(() => { p.synced = Date.now(); save(); if (current() === p) redraw(); toast('Up to date (simulated)'); }, 700); },
  scan(v, el) {
    const p = current(); el.disabled = true; el.textContent = 'Scanning…';
    setTimeout(() => { const s = p.signals.find(x => x.hidden); if (s) s.hidden = false; save(); if (current() === p) redraw(); toast(s ? '1 new signal found' : 'No new signals found'); }, 900);
  },
  apply(v, el) { const p = state.projects.find(x => x.id === el.dataset.p); applySignal(p, p.signals.find(s => s.id === v)); save(); current() ? redraw() : route(); },
  dismiss(v, el) { const p = state.projects.find(x => x.id === el.dataset.p); p.signals.find(s => s.id === v).status = 'dismissed'; save(); current() ? redraw() : route(); toast('Signal dismissed'); },
  note(v, el) { const p = state.projects.find(x => x.id === el.dataset.p) || current(), m = meetingOf(p, v); docModal(esc(m.title), noteText(p, m)); },
  ask() { askModal(current()); }, 'ask-q': ask,
  update() { docModal('Weekly Update draft', weeklyUpdate(current())); },
  handover() {
    const p = current();
    docModal('Handover Document', `HANDOVER: ${p.client}\n\nPrimary contact: ${p.contact}\nMigration lead: ${p.migLead}\nIntegration lead: ${p.intLead}\nGo-live: ${fmt(p.golive)}\nHealth: ${p.health}\n\nContext\n${p.context}\n\nDecisions to know about\n${p.decisions.filter(d => d.kind === 'Decision').map(d => '- ' + d.text).join('\n')}\n\nOpen questions\n${p.decisions.filter(d => d.kind !== 'Decision').map(d => '- ' + d.text).join('\n')}\n\nOpen actions\n${openTasks(p).slice(0, 8).map(t => `- ${t.text} (${t.owner})`).join('\n')}`);
  },
  invite() { modal('Bulk User Invite', `<label class="form-label" for="invite-csv">One user per line: name, email, role, team</label><textarea class="log-input" id="invite-csv" rows="6" spellcheck="false">${INVITES}</textarea><div class="modal-actions"><button class="btn primary" data-a="check">Check list</button></div><div id="invite-out" aria-live="polite"></div>`, 1); },
  check: previewInvites,
  'send-invites'(v) { closeModal(); toast(`${v} invite${v === '1' ? '' : 's'} simulated. Nothing was sent.`); },
  time() { modal('Log Time', `<form id="time-form"><div class="form-row"><div class="form-group"><label class="form-label" for="t-h">Hours</label><input class="form-input" id="t-h" type="number" min="0.25" max="24" step="0.25" required></div><div class="form-group"><label class="form-label" for="t-d">Date</label><input class="form-input" id="t-d" type="date" value="${iso(new Date())}" required></div></div><div class="form-group"><label class="form-label" for="t-n">Description</label><input class="form-input" id="t-n" maxlength="120"></div><div class="modal-actions"><button class="btn primary">Add Entry</button></div></form>`); },
  async copy() { try { await navigator.clipboard.writeText($('doc-text').textContent); toast('Copied'); } catch { toast('Select the text to copy it', 'error'); } },
};

document.addEventListener('click', e => {
  if (e.target === $('modal-overlay')) return closeModal();
  const el = e.target.closest('[data-a]');
  if (el && !el.disabled) actions[el.dataset.a](el.dataset.v, el);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Enter' && e.target.matches('.project-card')) e.target.click();
  if (e.key === 'Enter' && e.shiftKey && e.target.id.startsWith('new-')) { e.preventDefault(); actions.add(e.target.id.slice(4)); }
  const box = $('modal-overlay');
  if (e.key === 'Tab' && box.classList.contains('open')) {
    const f = [...box.querySelectorAll('button:not(:disabled), input, textarea')], end = e.shiftKey ? f[0] : f.at(-1);
    if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); }
  }
});
document.addEventListener('input', e => {
  const p = current(), key = e.target.dataset?.f;
  if (!p || !key) return;
  p[key] = e.target.value;
  if (key === 'client') $('pv-client').textContent = p.client || 'Unnamed';
  save();
});
document.addEventListener('change', e => { if (/Date$/.test(e.target.dataset?.f)) redraw(); });
document.addEventListener('submit', e => {
  e.preventDefault();
  const id = e.target.id;
  if (id === 'login-form') {
    if ($('user').value.trim().toLowerCase() === 'admin' && $('pass').value === 'admin') { state.in = true; save(); e.target.reset(); $('login-error').textContent = ''; route(); }
    else $('login-error').textContent = 'Use admin for both the username and password.';
  } else if (id === 'new-form') {
    const name = $('m-client').value.trim();
    if (name) createEngagement(name);
  } else if (id === 'ask-form') ask($('ask-input').value.trim());
  else if (id === 'time-form') { current().timesheet.push({ date: $('t-d').value, hours: Number($('t-h').value), desc: $('t-n').value.trim() }); closeModal(); redraw(); toast('Time added'); }
});
window.addEventListener('hashchange', route);
route();
