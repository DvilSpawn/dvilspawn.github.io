// Fictional data for the public demo. Nothing here comes from a real customer.
// Dates are relative to today so the demo never goes stale.
'use strict';

const DAY = 86400000;
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parse = s => new Date(s + 'T00:00:00');
function shift(date, days) { const d = new Date(date); d.setDate(d.getDate() + days); return d; }
// Working day about `n` days from today. Past dates roll back to Friday, future ones on to Monday.
function day(n) {
  let d = shift(new Date(), n);
  while (d.getDay() % 6 === 0) d = shift(d, n < 0 ? -1 : 1);
  return iso(d);
}
// Next Thursday that is at least two days away, and the Monday after it.
const thursday = (() => { let d = shift(new Date(), 2); while (d.getDay() !== 4) d = shift(d, 1); return iso(d); })();
const monday = iso(shift(parse(thursday), 4));
const wednesday = iso(shift(parse(thursday), -1));

const TEAM = ['Priya Raman', 'Tomás Vega', 'Ines Okafor', 'Lena Fischer', 'Owen Blake', 'Mei Tanaka'];
const CONTACTS = [
  ['Dana Whitfield', 'Operations Director'], ['Marcus Adeyemi', 'PMO Lead'],
  ['Sofia Lindqvist', 'Head of Delivery'], ['Ravi Menon', 'Services Director'], ['Claire Dubois', 'Programme Manager'],
];
const TOOLS = ['PSA rollout · Professional Services', 'PSA rollout · Consulting', 'PSA rollout · Managed Services'];

// [phase, [task, owner, day offset]]. Owners: im, mig, int, cust.
const PLAN = [
  ['Kickoff & Discovery', [
    ['Run kickoff workshop', 'im', -30], ['Map current delivery process', 'im', -27],
    ['Agree success criteria', 'cust', -25], ['Sign off project scope', 'cust', -23]]],
  ['Workspace Configuration', [
    ['Create teams and roles', 'im', -21], ['Build project templates', 'im', -17],
    ['Configure custom fields', 'im', -14], ['Review configuration with customer', 'cust', -10]]],
  ['Data Migration', [
    ['Receive customer export', 'cust', -15], ['Map fields to the new workspace', 'mig', -11],
    ['Load sample batch', 'mig', -4], ['Validate sample with customer', 'cust', 3], ['Load full dataset', 'mig', 8]]],
  ['Integrations', [
    ['Confirm CRM field ownership', 'int', -9], ['Connect CRM sandbox', 'int', -3],
    ['Test opportunity to project flow', 'int', 4], ['Enable single sign-on', 'int', 6]]],
  ['Training & Acceptance', [
    ['Set up trainee accounts', 'cust', 1], ['Run hands-on training', 'im', 5],
    ['Complete user acceptance testing', 'cust', 12], ['Resolve acceptance findings', 'im', 15]]],
  ['Go-Live & Handover', [
    ['Go or no-go review', 'im', 18], ['Switch production users over', 'im', 21], ['Hand over to support', 'im', 26]]],
];

// Each scenario follows one thread from the first conversation to the decision it leads to.
const SCENARIOS = [
  c => ({
    key: 'access', health: 'On Track', complexity: 'Medium', golive: 21, late: ['Set up trainee accounts'], lateBy: 3,
    migDate: day(8), intDate: day(6),
    context: 'Security approval is needed for every new account. Allow extra time.',
    meetings: [
      { id: 'm1', title: 'Kickoff workshop', date: day(-30), time: '10:00', min: 90,
        summary: 'Scope and success criteria agreed. Everyone wants each trainee to practise in their own account.',
        decisions: ['Training will be hands-on, with one account per trainee.'], actions: ['Customer to list the 14 trainees.'], risks: [],
        lines: [['im', 'What would make training worth people’s time?'], ['cust', 'Letting them do it themselves. Watching someone click through it never sticks.'], ['im', 'Then each person should practise in their own account.'], ['cust', 'Agreed. I’ll send you the list of 14 people.']] },
      { id: 'm2', title: 'Configuration review', date: day(-10), time: '14:00', min: 45,
        summary: 'Templates approved. Access for trainees came up for the first time.',
        decisions: ['Project templates approved.'], actions: ['Customer to raise the access request with security.'], risks: ['New accounts need security approval.'],
        lines: [['cust', 'The templates look right. One thing, any new account has to go past security.'], ['im', 'Has that request gone in for the training group?'], ['cust', 'Not yet. I’ll raise it this week.']] },
      { id: 'm3', title: 'Weekly checkpoint', date: day(-2), time: '11:00', min: 30,
        summary: 'Customer is ready for training, but security has not signed off on access.',
        decisions: [], actions: ['Chase the security lead for a date.'], risks: ['Nobody on the trainee list can sign in yet.'],
        lines: [['cust', 'We’re ready for training, but our security lead hasn’t signed off on access yet.'], ['im', 'So right now none of the 14 can sign in?'], ['cust', 'Not yet. I’m hoping it comes through before Thursday.']] },
    ],
    upcoming: [{ id: 'u1', title: 'Hands-on training', date: thursday, time: '14:00', min: 90 }, { id: 'u2', title: 'Go or no-go review', date: day(18), time: '10:00', min: 45 }],
    signals: [
      { kind: 'Dependency', severity: 'medium', confidence: 84, status: 'applied', title: 'Trainee accounts depend on security approval',
        summary: 'The customer cannot create accounts until its security team approves the request.', quote: 'Any new account has to go past security.', src: 'm2', rec: 'Track the approval as a dependency for training.' },
      { kind: 'Risk', severity: 'high', confidence: 93, title: 'Training is booked, but nobody can sign in',
        summary: 'Access has come up on two calls. Training is still booked for Thursday and all 14 trainees are waiting on approval.',
        quote: 'We’re ready for training, but our security lead hasn’t signed off on access yet.', src: 'm3', rec: 'Move hands-on training to Monday and confirm access on the Friday before.',
        apply: { health: 'Needs Attention', move: ['u1', monday, 'Run hands-on training'], stream: ['Training', 'watch', 'Moved to Monday while access is confirmed.'], task: 'Confirm all 14 trainee accounts work before Monday’s training',
          decision: 'Move hands-on training from Thursday to Monday, so everyone can practise in their own account.',
          trail: [['m1', 'Kickoff: everyone agreed each trainee would practise in their own account.'], ['m2', 'Access came up for the first time. The security request had not been raised.'], ['m3', 'Approval was still pending at the last checkpoint and nobody could sign in.']] } },
      { hidden: true, kind: 'Action', severity: 'medium', confidence: 88, title: 'Nobody owns the security follow-up',
        summary: 'Both sides said the approval needs chasing, but no name or date was recorded.', quote: 'I’m hoping it comes through before Thursday.', src: 'm3', rec: 'Give the follow-up an owner and a date.',
        apply: { task: `Ask ${c.contact[0]} for the security lead’s decision by ${fmt(wednesday)}` } },
    ],
    decisions: [
      { kind: 'Decision', text: 'Train people hands-on, with one account per trainee.', trail: [['m1', 'The customer said watching a demo “never sticks” and asked for people to do it themselves.']] },
      { kind: 'Decision', text: 'Use the three approved project templates at launch.', trail: [['m1', 'Discovery found three common types of project.'], ['m2', 'The customer reviewed and approved the templates.']] },
      { kind: 'Open question', text: 'When will the security lead approve the trainee accounts?', trail: [['m2', 'Approval was first mentioned.'], ['m3', 'Approval was still pending.']] },
    ],
    tasks: ['Send the training agenda to the customer', 'Chase the security lead for a decision date'],
    streams: [['Configuration', 'on track', 'Templates approved by the customer.'], ['Migration', 'on track', 'Sample batch loaded and ready to validate.'], ['Integrations', 'on track', 'CRM sandbox connected.'], ['Training', 'at risk', 'Trainees cannot sign in yet.']],
  }),
  c => ({
    key: 'migration', health: 'Needs Attention', complexity: 'High', golive: 24, late: ['Load sample batch', 'Validate sample with customer'], lateBy: 0,
    migDate: day(-3), intDate: day(9),
    context: 'Seven years of project history. Finance relies on it for renewals.',
    meetings: [
      { id: 'm1', title: 'Kickoff workshop', date: day(-29), time: '09:30', min: 90,
        summary: 'The customer wants its full project history moved because finance uses it for renewals.',
        decisions: ['Migrate all seven years of project history.'], actions: ['Customer to export the legacy data.'], risks: ['The legacy data has never been cleaned.'],
        lines: [['im', 'How much history do you need on day one?'], ['cust', 'All of it. Finance looks back years when a renewal comes up.'], ['mig', 'Has anyone cleaned the old system recently?'], ['cust', 'Honestly? Never.']] },
      { id: 'm2', title: 'Data mapping session', date: day(-11), time: '15:00', min: 60,
        summary: 'Field mapping agreed. The export contains two IDs for some clients.',
        decisions: ['Client ID will be the matching key.'], actions: ['Migration lead to profile duplicate clients.'], risks: ['Some clients appear twice in the export.'],
        lines: [['mig', 'Some clients have two IDs. Is that expected?'], ['cust', 'Probably from when we merged the two regional teams.'], ['mig', 'I’ll check how many there are before we load anything.']] },
      { id: 'm3', title: 'Sample load review', date: day(-2), time: '16:00', min: 45,
        summary: 'The sample load stopped after 212 duplicate clients were found.',
        decisions: [], actions: ['Agree which client record to keep.'], risks: ['A full load now would split project history across duplicates.'],
        lines: [['mig', 'We found 212 duplicate clients, so I stopped the sample load.'], ['cust', 'If history gets split, finance won’t trust any of it.'], ['im', 'Could we go live with active projects and bring the history in afterwards?'], ['cust', 'That could work, as long as finance can still get to the old system.']] },
    ],
    upcoming: [{ id: 'u1', title: 'Duplicate review with finance', date: day(2), time: '11:00', min: 45 }, { id: 'u2', title: 'Full data load', date: day(8), time: '09:00', min: 120 }],
    signals: [
      { kind: 'Blocker', severity: 'high', confidence: 95, status: 'applied', title: '212 duplicate clients stopped the sample load',
        summary: 'Loading the data as it stands would split project history between duplicate clients.', quote: 'We found 212 duplicate clients, so I stopped the sample load.', src: 'm3', rec: 'Agree a rule for which record to keep.' },
      { kind: 'Decision', severity: 'high', confidence: 87, title: 'Split the migration into two stages',
        summary: 'The customer is open to launching with active projects and moving the history afterwards.',
        quote: 'That could work, as long as finance can still get to the old system.', src: 'm3', rec: 'Protect the launch date by moving active projects first.',
        apply: { move: ['u2', day(10), 'Load full dataset'], stream: ['Migration', 'watch', 'Active projects move first. History follows after go-live.'], task: 'Confirm finance keeps read-only access to the old system',
          decision: 'Launch with active projects, then migrate the project history after go-live.',
          trail: [['m1', 'The customer asked for all seven years because finance uses it for renewals.'], ['m2', 'Duplicate client IDs were spotted during mapping.'], ['m3', '212 duplicates stopped the sample. A two-stage move was suggested.']] } },
      { hidden: true, kind: 'Health', severity: 'medium', confidence: 81, title: 'Finance may lose confidence in the data',
        summary: 'Finance has not joined a call yet, but its trust in the data decides whether the migration succeeds.', quote: 'If history gets split, finance won’t trust any of it.', src: 'm3', rec: 'Invite finance to approve the matching rule.',
        apply: { task: 'Ask finance to approve the rule for duplicate clients' } },
    ],
    decisions: [
      { kind: 'Decision', text: 'Use client ID as the matching key.', trail: [['m2', 'Client names were inconsistent across regions, so ID was the safer match.']] },
      { kind: 'Open question', text: 'Which record do we keep when a client appears twice?', trail: [['m2', 'Duplicates were traced to the merger of two regional teams.'], ['m3', '212 duplicates were confirmed.']] },
    ],
    tasks: ['Share the list of duplicate clients with finance', 'Prepare a two-stage migration plan'],
    streams: [['Configuration', 'on track', 'Workspace is ready for the first load.'], ['Migration', 'blocked', '212 duplicate clients need a decision.'], ['Integrations', 'on track', 'CRM sandbox connected.'], ['Training', 'not started', 'Starts after the sample is approved.']],
  }),
  c => ({
    key: 'integration', health: 'At Risk', complexity: 'High', golive: 19, late: ['Confirm CRM field ownership', 'Connect CRM sandbox'], lateBy: 0,
    migDate: day(8), intDate: day(-1),
    context: 'Sales and delivery both edit customer records. Ownership is a sensitive topic.',
    meetings: [
      { id: 'm1', title: 'Kickoff workshop', date: day(-31), time: '11:00', min: 90,
        summary: 'Won opportunities should become projects automatically. The customer asked for a two-way sync.',
        decisions: ['Create a project when an opportunity is won.'], actions: ['Customer to name a CRM owner.'], risks: [],
        lines: [['cust', 'When sales closes a deal, delivery should see it without anyone typing it in again.'], ['int', 'Should changes flow back to the CRM as well?'], ['cust', 'Ideally both ways, yes.']] },
      { id: 'm2', title: 'Integration design', date: day(-12), time: '13:00', min: 60,
        summary: 'Sales and delivery both expect to own the project start date.',
        decisions: [], actions: ['Agree an owner for each shared field.'], risks: ['Two-way sync could overwrite dates.'],
        lines: [['int', 'If both teams change the start date, which one wins?'], ['cust', 'Sales would say theirs. Delivery would say theirs.'], ['im', 'Then we need to settle that before we switch it on.']] },
      { id: 'm3', title: 'Sandbox test', date: day(-2), time: '15:30', min: 45,
        summary: 'A test sync replaced a delivery date with an older CRM value.',
        decisions: [], actions: ['Pause the two-way sync.'], risks: ['Live project dates could be overwritten.'],
        lines: [['int', 'The sync just replaced the delivery date with an old one from the CRM.'], ['cust', 'That can’t happen on a live project.'], ['im', 'What if the CRM creates the project, and delivery owns the dates from there?'], ['cust', 'I’d be much more comfortable with that.']] },
    ],
    upcoming: [{ id: 'u1', title: 'Field ownership review', date: day(1), time: '10:30', min: 30 }, { id: 'u2', title: 'Integration retest', date: day(4), time: '15:00', min: 60 }],
    signals: [
      { kind: 'Risk', severity: 'high', confidence: 96, status: 'applied', title: 'Two-way sync can overwrite live project dates',
        summary: 'A sandbox test replaced a delivery date with an older CRM value.', quote: 'The sync just replaced the delivery date with an old one from the CRM.', src: 'm3', rec: 'Pause the two-way sync until ownership is settled.' },
      { kind: 'Decision', severity: 'high', confidence: 90, title: 'Use a one-way sync for launch',
        summary: 'The customer prefers that the CRM creates the project and delivery owns its dates.',
        quote: 'I’d be much more comfortable with that.', src: 'm3', rec: 'Launch one way and revisit two-way sync after go-live.',
        apply: { health: 'Needs Attention', move: ['u2', day(6), 'Test opportunity to project flow'], stream: ['Integrations', 'watch', 'Retest planned with a one-way sync.'], task: 'Update the integration design for a one-way sync',
          decision: 'Launch with a one-way sync. The CRM creates projects and delivery owns the dates.',
          trail: [['m1', 'The customer originally asked for changes to flow both ways.'], ['m2', 'Sales and delivery both expected to own the start date.'], ['m3', 'A test overwrote a delivery date, and the customer preferred one-way sync.']] } },
      { hidden: true, kind: 'Question', severity: 'medium', confidence: 79, title: 'Still no named CRM owner',
        summary: 'The kickoff action to name a CRM owner has not been mentioned since.', quote: 'Sales would say theirs. Delivery would say theirs.', src: 'm2', rec: 'Ask the sponsor to name one person.',
        apply: { task: `Ask ${c.contact[0]} to name a CRM owner` } },
    ],
    decisions: [
      { kind: 'Decision', text: 'Create a project automatically when an opportunity is won.', trail: [['m1', 'The customer wanted to stop typing the same deal in twice.']] },
      { kind: 'Open question', text: 'Who owns the project start date?', trail: [['m2', 'Sales and delivery each expected to own it.'], ['m3', 'A test sync showed what happens when nobody does.']] },
    ],
    tasks: ['Pause the two-way sync in the sandbox', 'Send the field ownership list for review'],
    streams: [['Configuration', 'on track', 'Templates match the sales handoff.'], ['Migration', 'on track', 'Sample batch is ready to validate.'], ['Integrations', 'at risk', 'A test sync overwrote a delivery date.'], ['Training', 'not started', 'Agenda drafted.']],
  }),
];

function fmt(s) { return s ? parse(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '—'; }

// Builds a complete fictional engagement. This stands in for the original PSA import.
function makeProject(client, index) {
  let seed = index;
  for (const ch of client) seed = (seed * 31 + ch.codePointAt(0)) >>> 0;
  const migLead = TEAM[seed % 6], intLead = TEAM[(seed + 1 + seed % 5) % 6];
  const contact = CONTACTS[seed % CONTACTS.length];
  const s = SCENARIOS[index % SCENARIOS.length]({ client, contact });
  const owners = { im: 'You', mig: migLead, int: intLead, cust: contact[0] };
  const phases = PLAN.map(([name, tasks]) => ({
    name,
    tasks: tasks.map(([task, owner, offset]) => {
      const late = s.late.includes(task);
      const n = late && offset >= 0 ? -1 - s.lateBy : offset;
      const status = late ? 'In Progress' : offset < 0 ? 'Completed' : offset < 5 ? 'In Progress' : 'To Do';
      return { name: task, owner: owners[owner], due: task === 'Run hands-on training' && s.key === 'access' ? thursday : day(n), status };
    }),
  }));
  phases.at(-1).tasks[1].due = day(s.golive);
  return {
    id: 'p' + Date.now().toString(36) + index, client, scenario: s.key, psa: TOOLS[seed % TOOLS.length],
    migLead, intLead, contact: contact.join(', '), golive: day(s.golive), complexity: s.complexity, health: s.health, status: 'Active',
    context: s.context, privateNotes: '', migDate: s.migDate, intDate: s.intDate, migComplete: '', intComplete: '',
    phases, meetings: s.meetings, upcoming: s.upcoming, decisions: s.decisions, streams: s.streams,
    signals: s.signals.map((x, i) => ({ id: 's' + i, status: 'proposed', ...x })),
    meetingNotes: s.meetings.slice(1).map(m => ({ ts: fmt(m.date) + ' · ' + m.title, text: m.summary })),
    pendingTasks: s.tasks.map(text => ({ ts: 'Synced from meeting intel', text })),
    timesheet: s.meetings.map(m => ({ date: m.date, hours: m.min / 60, desc: m.title })).concat({ date: day(-6), hours: 2 + seed % 3, desc: 'Workspace configuration' }),
    chat: [], update: '', synced: Date.now(),
  };
}

const SEED_CLIENTS = ['Atlas Field Services', 'Halden & Rowe Studio', 'Bluefern Logistics'];
