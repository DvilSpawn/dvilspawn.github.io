// Kiran's resume, presented as an engagement. This is the only real person in the demo.
// Every line comes from the resume or the portfolio. The phone number is left out on purpose.
'use strict';

const PROFILE = {
  name: 'Kiran Jayan', role: 'Engagement Manager', place: 'Chennai, India', email: 'Mekiranjayan@gmail.com',
  goal: 'Engagement management or solutions consulting',
  summary: 'SaaS professional since 2016 across implementation, enterprise onboarding, technical consulting and presales.',
  skills: [
    ['Delivery', 'Discovery, solution design, project governance, UAT, enablement, go-live and hypercare'],
    ['Technical', 'Rocketlane PSA, ManageEngine ADManager Plus and AD360, REST APIs, Workato, reporting'],
    ['Applied AI', 'AI-assisted prototyping, iterative prompting, manual review and functional testing'],
  ],
  phases: [
    ['Sutherland', '2016 – 2019', 'Technical Consultant', ['Delivered multichannel technical support', 'Resolved customer issues across multiple projects']],
    ['Zoho', '2019 – 2026', 'Technical Consultant · Senior Technical Support Engineer · Presales', ['Led onboarding, training and technical solutioning for international IT teams', 'Designed and supported HRIS and ITSM integrations for user lifecycle workflows', 'Resolved complex escalations with engineering teams', 'Ran requirements discovery, demonstrations and presales guidance']],
    ['Mako IT Lab', 'Mar 2026 – Dec 2026', 'Engagement Manager', ['Owned SaaS onboarding from discovery and kickoff through UAT, rollout and hypercare', 'Configured PSA workflows, templates, resource allocation, budgets and reporting', 'Coordinated migrations, API integrations and Workato automation', 'Ran governance, risk escalation, workshops and administrator training']],
  ],
  claims: [
    ['Builds tools for problems found at work', 'Try it', [
      ['War Room', 'An operations platform for implementation teams. You’re inside a fictional demo of it now.', '#/', 'Explore the demo'],
      ['Case study', 'Why War Room exists, and how it traces a decision back to a conversation.', '../#work', 'Read it on the portfolio']]],
    ['Ships and supports real products', 'Public', [
      ['Re:TUI Launcher', 'An open-source Android launcher, built with AI assistance and manual code review.', 'https://play.google.com/store/apps/details?id=com.dvil.tui_renewed', 'See it on Google Play'],
      ['File Manager and Keys', 'Two companion apps, also published on Google Play.', 'https://re-tui.pages.dev/', 'Visit Re:TUI'],
      ['Source code', 'All three apps are open source.', 'https://github.com/DvilSpawn', 'Open GitHub']]],
    ['Connects systems through APIs', 'Work history', [
      ['Zoho', 'Designed and supported HRIS and ITSM integrations that drive user lifecycle workflows.'],
      ['Mako IT Lab', 'Coordinated API integrations and Workato automation.'],
      ['War Room', 'Integrated a PSA platform through REST APIs and Model Context Protocol, with a Python and Flask backend.']]],
    ['Takes a rollout from discovery to hypercare', 'Work history', [
      ['Mako IT Lab', 'Owned SaaS onboarding from kickoff through UAT, rollout and hypercare.'],
      ['Zoho', 'Led onboarding and product training for international IT teams.']]],
  ],
};
const PROFILE_HASH = '#/kiran';

function profileText() {
  const p = PROFILE;
  return `${p.name}\n${p.role}\n${p.place} | ${p.email}\n\n${p.summary}\n\nLooking for: ${p.goal}\n\nSKILLS\n${p.skills.map(s => s.join(': ')).join('\n')}\n\nEXPERIENCE\n${[...p.phases].reverse().map(([n, d, r, t]) => `${n}, ${d}\n${r}\n${t.map(x => '- ' + x).join('\n')}`).join('\n\n')}`;
}
function profileCard() {
  const p = PROFILE;
  return `<div class="project-card profile-card" role="link" tabindex="0" data-a="go" data-v="kiran" aria-label="Open Kiran Jayan’s resume">
    <div class="profile-copy"><div class="profile-prompt" aria-hidden="true">&gt; load profile / kiran_jayan</div>
      <h2>${p.name}<span>.</span></h2><p>${p.role} · ${p.place}</p>
      <p class="profile-goal">Looking for: <strong>${p.goal}</strong></p>
      <div class="chips"><span class="btn primary">Open my resume →</span><span class="badge health-on-track">Open to work</span></div></div></div>`;
}
const PROFILE_TABS = [['info', 'info', 'Project Info'], ['status', 'timeline', 'Project Status'], ['knowledge', 'hub', 'Project OS']];
const profilePanes = {
  info(p) {
    const f = (l, v, full) => `<div class="qr-field ${full ? 'full' : ''}"><div class="qr-label">${l}</div><div style="font-size:13px;font-weight:500;line-height:1.5">${v}</div></div>`;
    return `<div class="section-block">${title('info', 'Quick Reference')}<div class="qr-grid">${f('Name', p.name)}${f('Role', p.role)}${f('Location', p.place)}${f('Email', `<a class="ext" href="mailto:${p.email}">${p.email}</a>`)}${f('Looking for', p.goal, 1)}${f('Summary', p.summary, 1)}</div></div>
      <div class="divider"></div><div class="section-block">${title('tools', 'Skills')}<div class="qr-grid">${p.skills.map(s => f(...s, 1)).join('')}</div></div>`;
  },
  status(p) {
    const row = (dot, name, dates, role, tasks, open) => `<div class="rl-phase-row"><button class="rl-phase-header" data-a="phase" aria-expanded="${open}"><span style="display:flex;align-items:center;gap:10px"><span style="width:8px;height:8px;border-radius:50%;flex:none;background:var(--${dot})"></span><span><span class="rl-phase-name" style="display:block">${name}</span><span style="font-size:11px;color:var(--text2)">${role}</span></span></span><span class="rl-phase-meta" style="font-size:11px;color:var(--text2)">${dates} ▾</span></button>
      <div class="rl-task-list ${open ? 'open' : ''}">${tasks.map(t => `<div class="rl-task-item"><div class="rl-task-status" style="background:var(--${dot})"></div><div class="rl-task-name" style="white-space:normal">${t}</div></div>`).join('')}</div></div>`;
    return `<div style="margin-bottom:20px"><h2 style="font-size:17px">Career plan</h2><div style="font-size:12px;color:var(--text2)">Three phases delivered. The next one is open.</div></div><div class="section-label">Phases</div>
      ${row('accent', 'Next role', 'Open', p.goal, ['Meet the team', 'Learn how your customers work', 'Agree what a good rollout looks like'], true)}
      ${[...p.phases].reverse().map(([n, d, r, t], i) => row('green', n, d, r, t, i === 0)).join('')}`;
  },
  knowledge(p) {
    return `<div class="section-block">${title('hub', 'Resume, traced to its evidence')}<p class="calls-helper">In War Room you can trace a decision back to its source. Here you can do the same with a resume.</p></div>
      <div class="kn-decision-list">${p.claims.map(([c, kind, items], i) => `<div class="kn-decision-item"><div class="kn-decision-kind">${kind}</div><h2 class="kn-decision-text" style="font-size:15px;font-weight:700">${c}</h2><details class="trace" ${i < 2 ? 'open' : ''}><summary>Trace this back</summary><ol class="trail">${items.map(([n, t, href, label]) =>
        `<li><strong>${n}</strong><br>${t}${href ? `<br><a class="ext" href="${href}" ${href.startsWith('https') ? 'target="_blank" rel="noopener noreferrer"' : ''}>${label} ${href.startsWith('https') ? '↗' : '→'}</a>` : ''}</li>`).join('')}</ol></details></div>`).join('')}</div>
      <p class="notes-hint" style="margin-top:14px">“Work history” items come from Kiran’s resume. Ask Kiran about them.</p>`;
  },
};
function profileView() {
  const p = PROFILE, tab = profilePanes[ui.tab] ? ui.tab : 'info';
  return `<div class="project-topbar"><div class="project-topbar-left"><button class="back-btn" data-a="go" data-v="" aria-label="Back to projects">${icon('back')}</button>
      <div><h1 class="pv-client">${p.name}</h1><div class="pv-psa">${p.role} · Real profile</div></div></div><a class="btn primary" style="text-decoration:none" href="mailto:${p.email}">Email Kiran</a></div>
    <div class="proj-tabs" role="tablist">${PROFILE_TABS.map(([id, i, l]) => `<button class="proj-tab ${tab === id ? 'active' : ''}" role="tab" aria-selected="${tab === id}" data-a="ptab" data-v="${id}">${icon(i)} ${l}</button>`).join('')}</div>
    <div class="project-body"><div class="project-main">${profilePanes[tab](p)}</div><aside class="project-sidebar">
      <div class="section-block">${title('calendar', 'Next meeting')}<a class="meeting-item link" style="display:block;text-decoration:none" href="mailto:${p.email}?subject=${encodeURIComponent('Let’s talk')}"><span class="meeting-time" style="display:block">Pick a time</span><span class="meeting-title" style="display:block">Intro call with Kiran</span><span class="meeting-details">Send an email →</span></a></div>
      <div class="divider"></div><div class="section-block">${title('info', 'Resume')}<button class="btn" data-a="resume-text">View as plain text</button></div></aside></div>`;
}
