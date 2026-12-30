import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, tenantMessage, proMessage, checkQuote } from '../engine.js';
import { ISSUES } from '../kb.js';

// [message, expected issue, expected payer, expected urgency]
const LOG = [
  ["The boiler isn't heating. No hot water since yesterday.", 'boiler', 'landlord', 'today'],
  ["There's a leak.", 'leak', 'landlord', 'today'],
  ["The AC makes noise and doesn't cool.", 'ac', 'landlord', 'today'],
  ['The bathroom light bulb burned out. Can you send someone?', 'bulb', 'tenant', 'later'],
  ['Water is coming through the ceiling from the neighbor upstairs!! (sent at 23:10)', 'ceiling', 'upstairs', 'now'],
  ['The washing machine tap is dripping.', 'tap', 'landlord', 'week'],
  ["The front door lock is stuck. I can't lock the door.", 'lock', 'landlord', 'now'],
  ['The shower drain is blocked again.', 'drain', 'depends', 'week'],
  ["The oven doesn't work.", 'oven', 'landlord', 'week'],
  ['The boiler is leaking a little.', 'boiler_leak', 'landlord', 'today'],
  ['I lost my key.', 'key', 'tenant', 'today'],
  ["The intercom doesn't work.", 'intercom', 'committee', 'week'],
  ['No electricity in half the apartment. (on a Saturday)', 'power', 'landlord', 'now'],
  ['There is mold on the bedroom wall.', 'mold', 'depends', 'week'],
  ['The toilet keeps running.', 'toilet', 'landlord', 'week'],
];

// Not in the log: written before running the engine on them.
const NEW = [
  ['Water is leaking in the bathroom', 'leak', 'landlord', 'today'],
  ['I smell gas in the kitchen', 'gas', 'landlord', 'now'],
  ['There is a burning smell from the socket next to the bed', 'electric_danger', 'landlord', 'now'],
  ["The fridge stopped working and all my food is going bad", 'fridge', 'landlord', 'today'],
  ['The neighbor below says water is dripping from his ceiling', 'below', 'landlord', 'now'],
  ['There are cockroaches in the kitchen', 'pests', 'depends', 'today'],
  ['My son broke the living room window', 'window', 'tenant-likely', 'today'],
  ["The electric shutter in the living room is stuck halfway", 'shutter', 'landlord', 'week'],
  ['When it rains water comes in from the balcony door', 'rain', 'depends', 'today'],
  ['The toilet is clogged and water is coming up', 'toilet_block', 'depends', 'now'],
  ["The elevator isn't working", 'common', 'committee', 'today'],
  ['Every time I turn on the oven the electricity goes off', 'trips', 'depends', 'today'],
  ['The kitchen cabinet door fell off', 'fixture', 'depends', 'week'],
  ["The door of the safe room won't close", 'mamad', 'landlord', 'today'],
  ['There is no water in the apartment', 'no_water', 'depends', 'today'],
  ['No water. The neighbors have the same problem', 'no_water', 'committee', 'today'],
  ['The wifi is not working', 'internet', 'tenant', 'later'],
  ["I'm locked out of the apartment", 'lock', 'landlord', 'now'],
  ['The smoke detector keeps beeping', 'detector', 'landlord', 'today'],
  ['The washing machine is not draining', 'washer', 'landlord', 'week'],
  ["The AC is dripping water on the floor", 'ac', 'landlord', 'today'],
  ['The water bill is double this month', 'bill', 'depends', 'week'],
  ['Something is making a weird noise', 'unknown', 'depends', 'today'],
  ['A pipe burst and there is water everywhere', 'flood', 'landlord', 'now'],
  ["The shower has very weak water", 'no_water', 'depends', 'today'],
  ['The kitchen light is flickering', 'light', 'landlord', 'week'],
  ['A tile fell off the bathroom wall', 'wall', 'depends', 'week'],
  ['The stove has one burner that does not light', 'oven', 'landlord', 'week'],
  ['The kitchen sink is full of water and it is not going down', 'drain', 'depends', 'week'],
  ['The front door handle came off and I cannot open it from inside', 'lock', 'landlord', 'now'],
  ['The dishwasher leaves water at the bottom', 'washer', 'landlord', 'week'],
  ["The toilet is flooding the bathroom and won't stop.", 'flood', 'landlord', 'now'],
  ["The tenant says he broke a tap and water won't stop.", 'flood', 'tenant-likely', 'now'],
  ['The toilet is flooding the bathroom and won’t stop', 'flood', 'landlord', 'now'],
  ['The washing machine flooded the kitchen', 'flood', 'landlord', 'now'],
  ["The toilet won't stop running", 'toilet', 'landlord', 'week'],
  ["The kitchen tap won't stop dripping", 'tap', 'landlord', 'week'],
  ['הגלאי עשן מצפצף כל דקה', 'detector', 'landlord', 'today'],
  ['The hose behind the washing machine popped off and the kitchen floor is under water', 'flood', 'landlord', 'now'],
  ['The oven is on fire', 'fire', 'depends', 'now'],
  ['My upstairs neighbor flooded us again', 'ceiling', 'upstairs', 'now'],
  ['התריס בסלון נפל לרחוב', 'falling', 'depends', 'now'],
  ['There is a weird buzzing from the wall behind the bed', 'electric_danger', 'landlord', 'now'],
  ['The bathtub is clogged and the water smells', 'drain', 'depends', 'week'],
  ['The kitchen cabinet fell down with all the plates', 'fixture', 'depends', 'today'],
  ['The railing on the balcony moves when you lean on it', 'falling', 'depends', 'now'],
  ['The socket got hot and there is a brown mark around it', 'electric_danger', 'landlord', 'now'],
  ['When I flush the toilet, dirty water comes up in the shower drain', 'toilet_block', 'depends', 'now'],
  ['No water in any tap. The neighbors say they have water', 'no_water', 'landlord', 'now'],
  ['My mother is stuck in the elevator', 'common', 'committee', 'now'],
  ['The electric company cut the power because of an old debt', 'cutoff', 'depends', 'now'],
  ['The shower is either boiling or freezing', 'scald', 'landlord', 'today'],
  ['Can we paint the living room gray?', 'request', 'none', 'later'],
  ['The upstairs neighbors play loud music until 2 at night', 'noise', 'none', 'later'],
  ['The freezer died and everything melted', 'fridge', 'landlord', 'today'],
  ['I lost my key and I am standing outside', 'key', 'tenant', 'now'],
  ['נפל החשמל בכל הבית ואי אפשר להרים את הפחת', 'power', 'landlord', 'now'],
  ['יש נזילה מתחת לכיור במטבח', 'leak', 'landlord', 'today'],
  ['אין מים חמים מאתמול', 'boiler', 'landlord', 'today'],
  ['המזגן לא מקרר', 'ac', 'landlord', 'today'],
  ['יש ריח של גז במטבח', 'gas', 'landlord', 'now'],
  ['קפץ החשמל ולא עולה', 'power', 'landlord', 'now'],
  ['יש מים שיורדים מהתקרה', 'ceiling', 'upstairs', 'now'],
  ['הדוד נוזל', 'boiler_leak', 'landlord', 'today'],
  ['התריס בסלון נתקע', 'shutter', 'landlord', 'week'],
  ['יש ג׳וקים במטבח', 'pests', 'depends', 'today'],
  ['השירותים סתומים', 'toilet_block', 'depends', 'now'],
];

for (const [set, cases] of [['log', LOG], ['new', NEW]]) {
  for (const [msg, id, payer, urgency] of cases) {
    test(`${set}: ${msg}`, () => {
      const p = decide(msg);
      assert.deepEqual([p.issue.id, p.payer, p.urgency], [id, payer, urgency]);
    });
  }
}

test('every plan gives complete messages in both languages', () => {
  for (const issue of ISSUES) for (const he of [false, true]) for (const reply of ['', 'details']) {
    const p = decide('x', { issueId: issue.id, repeat: true, offHours: true });
    const all = [tenantMessage(p, { he, reply, letBook: true, cap: 500 }), proMessage(p, 'x', { he, reply }) ?? ''].join('\n');
    assert.ok(all.length > 40, issue.id);
    assert.doesNotMatch(all, /undefined|null|NaN|\[object/, issue.id);
  }
});

test('repeat, night price and follow-up answer change the plan', () => {
  assert.equal(decide('The shower drain is blocked again.').repeat, true);
  assert.deepEqual(decide('No electricity in half the apartment. (on a Saturday)').price, [550, 1600]);
  assert.equal(decide("There's a leak.", { reply: 'It is the boiler, dripping' }).issue.id, 'boiler_leak');
  assert.match(proMessage(decide("There's a leak."), "There's a leak.", { reply: 'Under the kitchen sink' }), /Under the kitchen sink/);
});

test('a tenant cost never produces a job for a professional', () => {
  assert.equal(proMessage(decide('I lost my key.'), 'I lost my key.'), null);
});

test('quote check', () => {
  assert.equal(checkQuote(1200, [300, 700]).level, 'very');
  assert.equal(checkQuote(500, [300, 700]).level, 'ok');
  assert.equal(checkQuote(800, [300, 700]).level, 'high');
  assert.equal(checkQuote(500, null), null);
});

test('a new danger in the answer replaces the plan and the steps', () => {
  const first = 'The AC stopped cooling.', reply = 'Now I smell burning plastic and the outlet is smoking.';
  for (const opts of [{}, { issueId: 'ac' }]) { // read by the tool, or chosen by hand before the answer came
    const p = decide(first, { reply, ...opts });
    assert.deepEqual([p.issue.id, p.urgency, p.change], ['electric_danger', 'now', 'danger']);
    const en = tenantMessage(p, { reply });
    assert.match(en, /Stop the earlier steps/);
    assert.match(en, /Turn off the main switch/);
    assert.doesNotMatch(en, /keep to the steps I sent/);
    assert.match(tenantMessage(p, { reply, he: true }), /להוריד את המפסק הראשי/);
  }
  const flood = decide('The kitchen tap is dripping', { reply: 'It broke off and water is everywhere' });
  assert.deepEqual([flood.issue.id, flood.urgency, flood.change], ['flood', 'now', 'danger']);
  const gas = decide('The oven does not work', { reply: 'There is a strong smell of gas' });
  assert.match(tenantMessage(gas, { reply: 'x' }), /Leave the apartment/);
});

test('a leak that gets worse raises the urgency and gives steps', () => {
  const p = decide('The boiler is dripping', { reply: 'Now the water is pouring down and I cannot stop it' });
  assert.deepEqual([p.issue.id, p.urgency, p.change], ['boiler_leak', 'now', 'danger']);
  assert.match(tenantMessage(p, { reply: 'x' }), /Close the main water tap/);
});

test('a denied danger, or no news, does not change the plan', () => {
  for (const reply of ['No smell of gas, no sparks, no smoke', "I don't smell burning. Home after 17:00", 'It is the bedroom one, since Monday']) {
    const p = decide('The AC stopped cooling.', { reply });
    assert.deepEqual([p.issue.id, p.change], ['ac', null], reply);
    assert.match(tenantMessage(p, { reply }), /keep to the steps I sent/);
  }
});

test('the landlord can still overrule a danger they have seen', () => {
  const reply = 'I smell burning';
  const p = decide('The AC stopped cooling.', { reply, issueId: 'ac', seenReply: reply });
  assert.equal(p.issue.id, 'ac');
  assert.match(p.notes.join(' '), /danger/);
});

test('a spending limit of zero forbids spending', () => {
  const p = decide('Water is leaking in the bathroom');
  for (const he of [false, true]) {
    const zero = tenantMessage(p, { he, letBook: true, cap: 0 });
    assert.doesNotMatch(zero, /₪|you can book|אפשר להזמין/);
    assert.match(zero, he ? /בלי אישור שלי/ : /without my OK/);
    assert.doesNotMatch(proMessage(p, 'x', { he, cap: 0 }), /₪/);
  }
  assert.match(tenantMessage(p, { letBook: true, cap: 250 }), /₪250/);
});
