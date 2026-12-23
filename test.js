// Checks the reading rules inside permit-filler.html. Nothing to install.
//
//   node test.js          the checks below
//   node test.js city     also reads real addresses from the City's open address list

const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const page = fs.readFileSync(path.join(__dirname, 'permit-filler.html'), 'utf8');
const code = page.match(/<script id="filler">([\s\S]*?)<\/script>/)[1];
const rules = vm.runInNewContext(code + '\npermitFiller("rules")');
const { readAddress, readLines, makePlan, standard, FIELDS, STREET_TYPES, FROM_CODE, LINE_NAMES, plain } = rules;

let count = 0;
const same = (got, want, about) => { count++; assert.deepStrictEqual(JSON.parse(JSON.stringify(got)), want, about); };

// ---- Addresses it should read ----
const GOOD = {
  '800 Macleod Trail SE': '800 MACLEOD TR SE',
  '1234 5 Street NW #204': '#204 1234 5 ST NW',
  '1234 5th St. N.W., Unit 204': '#204 1234 5 ST NW',
  '#101 2012 29 ST SW': '#101 2012 29 ST SW',
  '# 101 2012 29 ST SW': '#101 2012 29 ST SW',
  '204-1234 5 Ave NW, Calgary, AB T2X 1X1': '#204 1234 5 AV NW',
  'Unit 4B, 1234 Somervale Court SW Calgary Alberta Canada': '#4B 1234 SOMERVALE CO SW',
  'Bay 3 4615 112 Avenue SE': '#3 4615 112 AV SE',
  '10 Autumn Grove SE': '10 AUTUMN GV SE',
  '10 Autumn Green SE': '10 AUTUMN GR SE',
  '1 HARVEST GROVE GV NE': '1 HARVEST GROVE GV NE',
  '12 Royal Heights NW': '12 ROYAL HT NW',
  '12 ROYAL HT NW': '12 ROYAL HT NW',
  '12 ROYAL HE NW': '12 ROYAL HE NW',
  '525A 27 AV NE': '525A 27 AV NE',
  '55 Bay View Drive South West': '55 BAY VIEW DR SW',
  '1 1st Street SW': '1 1 ST SW',
  '204, 1234 5 Street SW': '#204 1234 5 ST SW',
  '204 - 1234 5 Street SW': '#204 1234 5 ST SW',
  'Unit 204 - 1234 5 Street SW': '#204 1234 5 ST SW',
  '1234 5 Street SW - Unit 204': '#204 1234 5 ST SW',
  '1234 5 Street SW 204': '#204 1234 5 ST SW',
  '1234 5 Street Southwest, 204, Calgary, AB T2X 1X1 CAN': '#204 1234 5 ST SW',
  '1234 5 Street Southwest, Calgary, AB T2X 1X1 CAN': '1234 5 ST SW',
  '800 - 8 Avenue SW': '800 8 AV SW',
  '800, 8 Avenue SW': '800 8 AV SW',
  '1234-5 ST NW': '1234 5 ST NW',
  '204, 800 - 8 Avenue SW': '#204 800 8 AV SW',
  '#204 800 – 8 Avenue SW': '#204 800 8 AV SW',
  '204, 1234 Macleod Trail SE': '#204 1234 MACLEOD TR SE',
  '1234, Macleod Trail SE': '1234 MACLEOD TR SE',
  '10 Autumn Walkway SE': '10 AUTUMN WK SE'
};
for (const [text, want] of Object.entries(GOOD)) {
  const a = readAddress(text);
  same(a.why, {}, text);
  same(standard(a), want, text);
}

// ---- Addresses it should not guess at, and the parts it should leave to you ----
const UNSURE = {
  '10 Autumn GR SE': ['type'],
  '1234 5 Street': ['quadrant'],
  '1234 Macleod SE': ['street', 'type'],
  '1234 Saddleridge Grve NE': ['street', 'type'],
  '101 2012 29 ST SW': ['building', 'street', 'suite'],
  '101 2012 Somervale Court SW': ['building', 'street', 'suite'],
  '1234-1236 5 ST NW': ['building', 'suite'],
  '204, 215 5 ST SW': ['building', 'suite'],
  '204-1234 ST SW': ['building', 'street', 'suite'],
  '1234, 5 A ST NW': ['building', 'street', 'suite'],
  '1234-5 A ST NW': ['building', 'street', 'suite'],
  '1234, 16 Avenue Service Road NW': ['building', 'street', 'suite'],
  'Upper - 1234 5 ST SW': ['suite'],
  '#100-200 1234 5 ST SW': ['building', 'street', 'suite'],
  '#100/200 1234 5 ST SW': ['building', 'street', 'suite'],
  '1234 5 ST NW 403-555-0100': ['suite'],
  '1234 5 ST NW basement': ['suite'],
  '#4 1234 5 ST NW #5': ['suite'],
  '1234 1/2 5 ST NW': ['street'],
  'Macleod Trail SE': ['building', 'street'],
  '12 5 ST NW 14 6 ST SE': ['building', 'quadrant', 'street', 'suite', 'type'],
  '': ['building', 'quadrant', 'street', 'type']
};
for (const [text, want] of Object.entries(UNSURE)) {
  const a = readAddress(text);
  same(Object.keys(a.why).sort(), want, text);
  for (const part of want) same(a[part], '', `${text}: ${part} should be left blank`);
}

// ---- What was pasted ----
const by = text => Object.fromEntries(makePlan(readLines(text)).plan.map(i => [i.key, i]));
same(by('Cost: $6,500.00').cost.value, '6500');
same(by('Cost: 6500.75').cost.value, '6501');
for (const bad of ['6,500 + GST', '6.5k', 'about 6500', '65,00', '-6500']) same(!!by('Cost: ' + bad).cost.why, true, bad);
same(by('Owner:   \nOwner email:  ').owner.why, 'It wasn’t in what you pasted.');
same(by('Owner: N/A').owner.why, 'It wasn’t in what you pasted.');
same(by('Owner: Ann\nOwner: Bob').owner.why, 'You pasted two different answers for this.');
same(!!by('Owner phone: 555-0100').ownerPhone.why, true);
same(!!by('Owner phone: 403-555-0100 ext 5').ownerPhone.why, true);
same(!!by('Owner phone: 1 (403) 555-0100').ownerPhone.why, false);
same(!!by('Owner email: olive at example.com').ownerEmail.why, true);
same(by('Type of work: ').work.why, 'It wasn’t in what you pasted.');
same(by('Address: 1234 5 ST NW\nSuite: 204').suite.value, '204');
same(by('Address: #5 1234 5 ST NW\nSuite: 204').suite.why, 'You pasted two different answers for this.');
same(by('Address: 10 Autumn GR SE\nStreet type: Grove').type.value, 'GROVE');
same(by('Address: 10 Autumn GR SE').type.value, '');
same(by('Description: Replace furnace\nand vent it outside').description.value, 'Replace furnace and vent it outside');
same(by('Address\t800 Macleod Trail SE').building.value, '800');
same(by('Operational test: No').opTest.value, 'No');
same(by('Fuel type: Propane')['extra Fuel type'].value, 'Propane');

// A line that only says "Phone" or "Email" goes with the person above it.
const people = by('Address: 1234 5 ST NW\nOwner: Olive Owner\nPhone: 403-555-0101\nEmail: olive@example.com\nCost:\nCQT: Sam Sample\nPhone: 403-555-0100');
same(people.ownerPhone.value, '403-555-0101');
same(people.ownerEmail.value, 'olive@example.com');
same(people.ownerEmail2.value, 'olive@example.com');
same(people.cqtPhone.value, '403-555-0100');
same(people.cost.why, 'It wasn’t in what you pasted.');
same(by('Phone: 403-555-0101\nOwner: Olive Owner')['extra Phone'].value, '403-555-0101');

// "Work" is the type of work only when it says so.
same(by('Work: Improvement').work.value, 'Improvement');
same(by('Work: furnace\nType of work: Improvement').work.value, 'Improvement');
same(by('Work: furnace')['extra Work'].value, 'furnace');
same(readLines('800 Macleod Trail SE').loose, ['800 Macleod Trail SE']);

// ---- The page itself ----
const cityNames = FIELDS.map(f => f.city).filter(Boolean);
same(new Set(cityNames).size, cityNames.length, 'two fields share one of the City’s names');
same(Object.keys(STREET_TYPES).length, 47);
same(new Set(Object.values(STREET_TYPES)).size, 47);
const template = page.match(/<pre id="lines">([\s\S]*?)<\/pre>/)[1];
for (const line of template.split('\n')) same(!!LINE_NAMES[plain(line.split(':')[0])], true, line);
for (const call of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'localStorage', 'sessionStorage', 'document.cookie', 'innerHTML', '.submit(']) {
  same(code.includes(call), false, `the tool should not use ${call}`);
}

console.log(`${count} checks passed.`);

// ---- Real addresses ----
if (process.argv[2] === 'city') city().catch(e => { console.error(e.message); process.exit(1); });

async function city() {
  const from = 'https://data.calgary.ca/resource/9zvu-p8uz.json?';
  const nice = type => type[0] + type.slice(1).toLowerCase();
  const total = Number((await (await fetch(from + '$select=count(*) as n')).json())[0].n);
  const starts = Array.from({ length: Math.ceil(total / 50000) }, (_, i) => i * 50000);
  let read = 0;
  const wrong = [], left = {};

  async function check(offset) {
    const rows = await (await fetch(from + '$select=address,house_number,house_alpha,street_name,street_type,street_quad&$order=:id&$limit=50000&$offset=' + offset)).json();
    for (const r of rows) {
      const number = r.house_number + (r.house_alpha || ''), full = FROM_CODE[r.street_type];
      const written = [[r.address, (r.address.match(/^#(\S+) /) || ['', ''])[1]]];      // as the City writes it
      const street = full && `${number} ${r.street_name} ${nice(full)} ${r.street_quad}`;
      if (full) written.push(                                                           // and as people do
        [`${street}, Calgary, AB T2X 1X1 CAN`, ''],
        [`${street} #204`, '204'],
        [`${street} 204`, '204'],
        [`204, ${street}`, '204'],
        [`204 - ${street}`, '204'],
        [`9-${street}`, '9']);
      for (const [text, suite] of written) {
        const a = readAddress(text);
        const want = { suite, building: number, street: r.street_name, type: full || '', quadrant: r.street_quad };
        const sure = Object.keys(want).filter(part => !a.why[part]);
        if (sure.some(part => a[part] !== want[part])) wrong.push(`${text}  ->  ${JSON.stringify(a)}`);
        else if (sure.length === 5) read++;
        else {
          const why = Object.values(a.why)[0].replace(/\u201c.*?\u201d/, '\u201c\u2026\u201d').replace(/\d+/g, 'N');
          (left[why] = left[why] || []).push(text);
        }
      }
    }
  }
  // Three pages at a time, to go easy on the City's server.
  await Promise.all([0, 1, 2].map(async lane => { for (let i = lane; i < starts.length; i += 3) await check(starts[i]); }));

  console.log(`${total} real addresses, ${read + wrong.length + Object.values(left).flat().length} ways of writing them:`);
  console.log(`  ${read} read correctly, ${wrong.length} read wrong, and these left to you:`);
  for (const [why, list] of Object.entries(left).sort((a, b) => b[1].length - a[1].length)) console.log(`  ${list.length}  ${why}  e.g. ${list[0]}`);
  wrong.slice(0, 15).forEach(w => console.log('  WRONG ' + w));
  if (wrong.length) process.exitCode = 1;
}
