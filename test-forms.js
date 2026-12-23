// Runs the bookmark on made-up versions of the permit form, in Chrome or Edge. Nothing to install.
//
//   node test-forms.js

const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const { spawn } = require('child_process');

const page = fs.readFileSync(path.join(__dirname, 'permit-filler.html'), 'utf8');
const code = page.match(/<script id="filler">([\s\S]*?)<\/script>/)[1];
const TOOL = `${code}\npermitFiller();`;

const JOB = `Address: #204 1234 5 Street NW
Category: Multi-Family
Type of work: Improvement
Description: Replace furnace in the suite
Location: Suite 204
Temporary gas: No
Cost: $6,500.00
Job name: Olive Owner
Job number: 1001
CQT: Sam Sample
CQT phone: 403-555-0100
CQT email: permits@example.com
Contact: same as CQT
Owner: Olive Owner
Owner phone: 403-555-0101
Owner email: olive@example.com`;

// What should be in each box afterwards. The last four are boxes it should leave alone.
const DONE = {
  suite: '204', building: '1234', street: '5', type: 'STREET', quadrant: 'NW', category: 'Multi-Family', work: 'Improvement',
  description: 'Replace furnace in the suite', location: 'Suite 204', gas: 'No', cost: '6500', jobname: 'Olive Owner', jobnumber: '1001',
  cqt: 'Sam Sample', cqtphone: '403-555-0100', cqtemail: 'permits@example.com', cqtemail2: 'permits@example.com', same: true,
  owner: 'Olive Owner', ownerphone: '403-555-0101', owneremail: 'olive@example.com',
  contact: '', late: false, noemail: false, declare: false
};

const BOXES = [
  ['Suite:', 'text', 'suite'], ['Building #: *', 'text', 'building'], ['Street Name: *', 'text', 'street'],
  ['Street Type: *', 'list', 'type', ['STREET', 'STREETSCAPE', 'PARK', 'PARKWAY', 'GREEN', 'GROVE']], ['Quadrant: *', 'list', 'quadrant', ['NE', 'NW', 'SE', 'SW']],
  ['Category of Work: *', 'radio', 'category', ['Commercial', 'Multi-Family', 'Residential']], ['Type of Work: *', 'radio', 'work', ['New', 'Improvement']],
  ['Detailed Description of Work: *', 'area', 'description'], ['Specific Location:', 'text', 'location'], ['Temporary Gas: *', 'radio', 'gas', ['Yes', 'No']],
  ['Total Job Cost: *', 'text', 'cost'], ['Charge working without a permit fee', 'tick', 'late'], ['Job Name: *', 'text', 'jobname'], ['Job Number:', 'text', 'jobnumber'],
  ['CQT: *', 'list', 'cqt', ['Pat Practice', 'Sam Sample', 'Sam Sample Jr']], ['CQT Phone Number: *', 'text', 'cqtphone'], ['CQT Email Address: *', 'text', 'cqtemail'],
  ['No CQT Email Address', 'tick', 'noemail'], ['Re-type CQT Email: *', 'text', 'cqtemail2'], ['On-Site Contractor Contact same as CQT', 'tick', 'same'],
  ['Contact Name: *', 'text', 'contact'], ['Contact Phone Number: *', 'text', 'contactphone'], ['Contact Email: *', 'text', 'contactemail'],
  ['Homeowner Name:', 'text', 'owner'], ['Homeowner Phone Number:', 'text', 'ownerphone'], ['Homeowner Email Address:', 'text', 'owneremail'],
  ['Related Building Permit Number:', 'text', 'related'], ['I declare that this is correct', 'tick', 'declare']
];

// ---- Ways a page might be built ----
const box = ([, kind, id, options], extra = '') =>
  kind === 'area' ? `<textarea data-t="${id}" ${extra}></textarea>`
  : kind === 'list' ? `<select data-t="${id}" ${extra}><option value="">(Please select a value)</option>${options.map((o, i) => `<option value="${i + 1}">${o}</option>`).join('')}</select>`
  : `<input data-t="${id}" ${extra}>`;
const radio = (id, o, i) => `<input type="radio" name="${id}" id="${id}${i}" data-t="${id}" data-o="${o}">`;

const LAYOUTS = {
  'names tied to their boxes': () => BOXES.map(b => b[1] === 'tick' ? `<p><input type="checkbox" id="${b[2]}" data-t="${b[2]}"><label for="${b[2]}">${b[0]}</label></p>`
    : b[1] === 'radio' ? `<fieldset><legend>${b[0]}</legend>${b[3].map((o, i) => `${radio(b[2], o, i)}<label for="${b[2]}${i}">${o}</label>`).join('')}</fieldset>`
    : `<p><label for="${b[2]}">${b[0]}</label>${box(b, `id="${b[2]}"`)}</p>`).join(''),

  'an old-style table': () => {
    const [address, others] = [BOXES.slice(0, 5), BOXES.slice(5)];
    return `<table><tr><td>Job Address: *</td><td><table><tr>${address.map(b => `<td>${b[0]}</td>`).join('')}</tr><tr>${address.map(b => `<td>${box(b)}<span style="display:none;color:red">*</span></td>`).join('')}</tr></table></td></tr>`
      + others.map(b => b[1] === 'tick' ? `<tr><td></td><td><input type="checkbox" data-t="${b[2]}"> ${b[0]}</td></tr>`
        : b[1] === 'radio' ? `<tr><td>${b[0]}</td><td><table><tr>${b[3].map((o, i) => `<td>${radio(b[2], o, i)}<label for="${b[2]}${i}">${o}</label></td>`).join('')}</tr></table></td></tr>`
        : `<tr><td>${b[0]}</td><td>${box(b)}</td></tr>`).join('') + '</table>';
  },

  'plain blocks': () => BOXES.map(b => b[1] === 'tick' ? `<div><input type="checkbox" data-t="${b[2]}"><span>${b[0]}</span></div>`
    : `<div class="row"><div><span>${b[0]}</span></div><div>${b[1] === 'radio' ? b[3].map((o, i) => `<span>${radio(b[2], o, i)} ${o}</span>`).join(' ') : box(b)}</div></div>`).join(''),

  'boxes inside their names': () => BOXES.map(b => b[1] === 'tick' ? `<label><input type="checkbox" data-t="${b[2]}"> ${b[0]}</label><br>`
    : b[1] === 'radio' ? `<div role="radiogroup" aria-label="${b[0]}">${b[3].map((o, i) => `<label>${radio(b[2], o, i)} ${o}</label>`).join('')}</div>`
    : `<label>${b[0]} ${box(b)}</label><br>`).join(''),

  'the name above each box, two to a row': () => {
    const cells = BOXES.map(b => b[1] === 'tick' ? `<td><input type="checkbox" data-t="${b[2]}"> ${b[0]}</td>`
      : `<td>${b[0]}<br>${b[1] === 'radio' ? b[3].map((o, i) => `${radio(b[2], o, i)} ${o} `).join('') : box(b)}</td>`);
    return '<table>' + cells.map((c, i) => i % 2 ? '' : `<tr>${c}${cells[i + 1] || ''}</tr>`).join('') + '</table>';
  }
};
LAYOUTS['a form inside a frame'] = () => `<h1>Permits</h1><iframe width="900" height="900" srcdoc="${LAYOUTS['an old-style table']().replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe><iframe sandbox srcdoc="<p>Someone else's</p>"></iframe>`;
const table = LAYOUTS['an old-style table'];

// ---- Things that can go wrong ----
const swap = (from, to) => { assert(JOB.includes(from), from); return JOB.replace(from, to); };
const TROUBLE = [
  { about: 'a short address code that could mean two things', job: swap('5 Street NW', 'Autumn GR SE'), html: table(), todo: ['Street type'], has: { type: '', street: 'AUTUMN', building: '1234' } },
  { about: 'nothing for the type of work', job: swap('Type of work: Improvement', 'Type of work:'), html: table(), todo: ['Type of work'], has: { work: '' } },
  { about: 'a type of work the form doesn’t offer', job: swap('Improvement', 'Tankless water heater'), html: table(), todo: ['Type of work'], has: { work: '' } },
  { about: 'a tradesperson with a nearly matching name', job: swap('CQT: Sam Sample', 'CQT: S Sample'), html: table(), todo: ['CQT'], has: { cqt: '' } },
  { about: 'an owner that is only spaces', job: swap('Owner: Olive Owner', 'Owner:   '), html: table(), todo: ['Owner'], has: { owner: '' } },
  { about: 'temporary gas left out, and the form has a star on it', job: swap('Temporary gas: No\n', ''), html: table(), todo: ['Temporary Gas'], has: { gas: '' } },
  { about: 'temporary gas that really is a yes', job: swap('Temporary gas: No', 'Temporary gas: Yes'), html: table(), todo: [], has: { gas: 'Yes' } },
  { about: 'a page that tidies what you type', html: table() + `<script>
      document.querySelector('[data-t=ownerphone]').onchange = e => { e.target.value = '(403) 555-0101'; };
      document.querySelector('[data-t=owner]').onblur = e => { e.target.value = e.target.value.toUpperCase(); };</script>`, todo: [], has: { ownerphone: '(403) 555-0101', owner: 'OLIVE OWNER' } },
  { about: 'a page that swaps in a different phone number', html: table() + `<script>
      document.querySelector('[data-t=cqt]').onchange = () => setTimeout(() => { document.querySelector('[data-t=cqtphone]').value = '403-555-0199'; }, 60);</script>`, todo: ['CQT phone'], has: { cqtphone: '403-555-0199' } },
  { about: 'a page that wipes a box', html: table() + `<script>document.querySelector('[data-t=cost]').onchange = e => { e.target.value = ''; };</script>`, todo: ['Total job cost'], has: { cost: '' } },
  { about: 'a page that rebuilds itself part way through', html: `<div id="all">${table()}</div><script>
      document.querySelector('[data-t=owneremail]').onchange = () => setTimeout(() => { const all = document.getElementById('all'); all.innerHTML = all.innerHTML; }, 40);</script>`, todo: 'everything' },
  { about: 'three boxes all called Phone Number', html: table().replace(/(CQT|Contact|Homeowner) Phone Number/g, 'Phone Number'), todo: ['CQT phone', 'Owner phone'], extra: ['Phone Number'], has: { cqtphone: '', ownerphone: '' } },
  { about: 'two boxes with exactly the same name', html: table() + '<p>CQT Phone Number: <input data-t="second"></p>', todo: ['CQT phone'], has: { cqtphone: '', second: '' } },
  { about: 'a description too long for its box', job: swap('Replace furnace in the suite', 'x'.repeat(60)), html: table().replace('data-t="description"', 'data-t="description" maxlength="50"'), todo: ['Description'], has: { description: '' } },
  { about: 'a locked box', html: table().replace('data-t="cqtphone"', 'data-t="cqtphone" disabled'), todo: ['CQT phone'], has: { cqtphone: '' } },
  { about: 'being told to tick the boxes that are yours', job: JOB + '\nI declare that this is correct: yes\nCharge working without a permit fee: yes', html: LAYOUTS['names tied to their boxes'](), todo: ['Charge working without a permit fee', 'I declare that this is correct'], has: { declare: false, late: false } },
  { about: 'a box that isn’t on the list, added by name', job: JOB + '\nFuel type: Propane\nCustomer ID: 77', html: table() + '<p>Fuel Type: <select data-t="fuel"><option value="">Select</option><option>Natural gas</option><option>Propane</option></select></p>', todo: [], unused: ['Customer ID'], has: { fuel: 'Propane' } },
  { about: 'one address box with a drop-down', html: '<p>Job Address: * <input data-t="one"></p>' + BOXES.slice(5).map(b => LAYOUTS['names tied to their boxes']().match(new RegExp(`<(p|fieldset)>(?:(?!</\\1>).)*data-t="${b[2]}".*?</\\1>`))[0]).join(''), todo: ['Job address'], has: { one: '#204 1234 5 ST NW' } },
  { about: 'code hidden in a customer’s name', job: swap('Owner: Olive Owner', 'Owner: <img src=x onerror="window.hacked=1">'), html: table(), todo: [], has: { owner: '<img src=x onerror="window.hacked=1">' }, also: 'window.hacked === undefined' },
  { about: 'no address at all', job: swap('Address: #204 1234 5 Street NW\n', ''), html: table(), todo: ['Job address'], has: { building: '' } },
  { about: 'a job that already has a permit', job: JOB + '\nPermit number: GP2026-00001', html: table(), says: 'already has a permit number, GP2026-00001', has: { building: '' } },
  { about: 'the wrong page', html: '<h1>Weather</h1><p>Search <input data-t="search"></p>', says: 'doesn’t look like the permit form', has: { search: '' } },
  { about: 'lines with no names', job: '1234 5 Street NW\nSam Sample', html: table(), says: 'Each line needs a name first', has: { building: '' } },
  { about: 'nothing pasted', job: '  ', html: table(), says: 'nothing to fill in', has: { building: '' } }
];

// ---- In the browser ----
const READ = `(() => {
  const docs = [document, ...[...document.querySelectorAll('iframe')].map(f => f.contentDocument).filter(Boolean)];
  const all = docs.flatMap(d => [...d.querySelectorAll('[data-t]')]), has = {};
  for (const el of all) {
    const t = el.dataset.t;
    if (el.type === 'radio') has[t] = el.checked ? el.dataset.o : has[t] || '';
    else if (el.type === 'checkbox') has[t] = el.checked;
    else if (el.tagName === 'SELECT') has[t] = el.value ? el.selectedOptions[0].text : '';
    else has[t] = el.value;
  }
  const root = document.getElementById('permit-filler').shadowRoot, group = {};
  for (const h of root.querySelectorAll('h3')) group[h.textContent] = [...h.nextElementSibling.querySelectorAll('b')].map(b => b.textContent);
  const says = [...root.querySelectorAll('.warn:not([hidden])')].map(w => w.textContent).join(' ');
  return { has, todo: group['For you to do'] || [], ok: group['Filled in'] || [], unused: group['Not on this page'] || [], says };
})()`;

(async () => {
  const chrome = [process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
  if (!chrome) throw new Error('Couldn’t find Chrome or Edge. Set CHROME to where it is.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'permit-filler-'));
  const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', 'about:blank']);
  let failed = 0;
  try {
    const address = await new Promise((yes, no) => {
      let heard = '';
      browser.stderr.on('data', d => { heard += d; const m = heard.match(/ws:\/\/\S+/); if (m) yes(m[0]); });
      browser.on('exit', () => no(new Error('The browser closed early.')));
    });
    const socket = new WebSocket(address), waiting = new Map();
    let last = 0;
    await new Promise(yes => { socket.onopen = yes; });
    socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
    const send = (method, params = {}, sessionId) => new Promise((yes, no) => {
      waiting.set(++last, m => m.error ? no(new Error(m.error.message)) : yes(m.result));
      socket.send(JSON.stringify({ id: last, method, params, sessionId }));
    });

    // Each check gets its own tab.
    async function attempt(html, job) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const run = async expression => {
        const { result, exceptionDetails: bad } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
        if (bad) throw new Error(bad.exception ? bad.exception.description : bad.text);
        return result.value;
      };
      await run(`document.open(); document.write(${JSON.stringify('<!DOCTYPE html><body>' + html)}); document.close(); new Promise(done => setTimeout(done, 150))`);
      await run(TOOL);
      await run(`(async () => {
        const root = document.getElementById('permit-filler').shadowRoot, area = root.querySelector('textarea');
        area.value = ${JSON.stringify(job)}; area.dispatchEvent(new Event('input'));
        root.querySelector('button.go').click();
        for (let i = 0; i < 40 && !root.querySelector('h3, .warn:not([hidden])'); i++) await new Promise(done => setTimeout(done, 50));
      })()`);
      const seen = await run(READ);
      seen.run = run;
      seen.shut = () => send('Target.closeTarget', { targetId });
      return seen;
    }
    const report = async (about, check) => {
      try { await check(); console.log('  ok    ' + about); }
      catch (e) { failed++; console.log('  WRONG ' + about + '\n        ' + e.message.split('\n').slice(0, 14).join('\n        ')); }
    };

    console.log('Every box filled, whatever the page looks like:');
    await Promise.all(Object.entries(LAYOUTS).map(([about, html]) => report(about, async () => {
      const seen = await attempt(html(), JOB);
      assert.deepStrictEqual(seen.todo, []);
      for (const [t, want] of Object.entries(DONE)) assert.strictEqual(seen.has[t], want, `${t}: got "${seen.has[t]}", wanted "${want}"`);
      assert.strictEqual(seen.ok.length, 21);
      await seen.shut();
    })));

    console.log('When something is off:');
    await Promise.all(TROUBLE.map(t => report(t.about, async () => {
      const seen = await attempt(t.html, t.job === undefined ? JOB : t.job);
      if (t.says) assert(seen.says.includes(t.says), `it said "${seen.says}"`);
      else if (t.todo === 'everything') { assert.deepStrictEqual(seen.ok, []); assert(seen.todo.length >= 21, 'lost track of some boxes'); }
      else assert.deepStrictEqual([...new Set(seen.todo)].sort(), [...t.todo, ...(t.extra || [])].sort());
      if (t.unused) assert.deepStrictEqual(seen.unused, t.unused);
      for (const [k, want] of Object.entries(t.has || {})) assert.strictEqual(seen.has[k], want, `${k}: got "${seen.has[k]}", wanted "${want}"`);
      assert.notStrictEqual(seen.has.declare, true);
      assert.notStrictEqual(seen.has.late, true);
      if (t.also) assert(await seen.run(t.also), t.also);
      await seen.shut();
    })));
    socket.close();
  } finally {
    const gone = new Promise(done => browser.once('exit', done));
    browser.kill();
    await gone;
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* Windows is still holding it */ }
  }
  console.log(failed ? `${failed} went wrong.` : 'All good.');
  process.exitCode = failed ? 1 : 0;
})().catch(e => { console.error(e.message); process.exit(1); });
