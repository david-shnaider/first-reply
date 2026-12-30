import { ISSUES, UNKNOWN, PRO, WATER_OFF, KEEP_OFF } from './kb.js';

const LEVELS = ['later', 'week', 'today', 'now'];

// Words that change the plan whatever broke.
const SIGNALS = {
  repeat: /\bagain\b|(second|third|fourth|2nd|3rd|4th) time|came back|keeps coming back|every (week|month)|\bשוב\b|(^|\s)שוב(\s|$|[.,!])|פעם (שנייה|שלישית|רביעית)|חזר(ה)? שוב|(^|\s)ו?זה חזר|like last (month|week|time|year|winter)/i,
  offHours: /saturday|shabb?at|weekend|holiday|\b(2[0-3]|0?[0-6]):[0-5]\d\b|בשבת|סוף שבוע|(^|\s)חג(\s|$)/i,
  building: /(whole|entire) building|all (the )?(apartments|flats|neighbou?rs)|neighbou?rs?[^.]{0,60}\b(also|too|same|none|neither|as well)\b|כל הבניין|גם (ל|אצל )(ה)?שכנים/i,
  heBroke: /\b(he|she|the tenant|tenant)\b[^.]{0,25}\b(broke|cracked|smashed|damaged|drilled|knocked|dropped)\b/i,
  fault: /\b(i|we|my (son|daughter|kids?|child|children|dog|cat|friend|husband|wife|guests?|roommate))\b[^.]{0,40}\b(broke|cracked|dropped|smashed|damaged|knocked|spilled|flushed|threw|hit|kicked|drilled|scratched|tore|ripped|burned)\b|by (accident|mistake)|שברתי|שברנו|הפלתי|(הבן|הבת|הילד|הילדה|הכלב|החתול|חבר)( שלי| שלנו)? (שבר|הפיל|זרק|פגע|שרט|קרע)|קדחתי|בטעות/i,
  flooding: /flood|everywhere|pouring|gush|spray|won't stop|can't stop|bucket[^.]{0,20}full|מוצף|מוצפ|הצפה|מלא מים|לא נעצר|זורם/i,
  neighboursOk: /(other (apartments|flats)[^.]{0,12}(fine|ok|work))|neighbou?rs? ([a-z]+ ){0,3}(have|has) (water|power|electricity|light|it\b)|neighbou?rs?'? [^.]{0,20}(is|are|works?) (fine|ok|normal)|(לשכנים|אצל השכנים|לשכן|לשכנה) יש/i,
  outside: /\boutside\b|locked out|can't get in|cannot get in|בחוץ|מחוץ לדירה/i,
  ground: /(ground|first) floor|קומת קרקע|קומה ראשונה/i,
  fragile: /\bbaby|babies|toddler|insulin|newborn|elderly|pregnan|disabled|wheelchair|oxygen|asthma|תינוק|קשיש|הריון|היריון|נכה|אסתמה/i,
};

export const isHebrew = (t) => (t.match(/[א-ת]/g) || []).length > (t.match(/[a-z]/gi) || []).length;

// Phones type curly apostrophes, and people leave them out.
const plain = (t) => t.replace(/[’‘`´]/g, "'").replace(/\b(won|can|don|doesn|didn|isn|couldn)t\b/gi, "$1't");

// ---- danger: checked before the kind of repair, in the first message and in every answer ----
const HAZARD = '(gas|smok\\w*|spark\\w*|burn\\w*|fire|flames?|flood\\w*|shocks?)';
const DENIED = new RegExp(`\\b(no|not|isn't|aren't|wasn't|without|(can't|cannot|don't|doesn't|didn't) (smell|see|feel))( (any|a|the|more|longer|smell|signs?|of|or))*\\s+${HAZARD}( smell)?((,| or| and no|, no)\\s+${HAZARD})*|(אין|בלי|לא)( (שום|יותר|ריח|של|מריח|מריחים|רואה|רואים))*\\s+(גז|עשן|ניצוצות|שרוף|אש|הצפה)`, 'gi');
const WATER_LOOSE = /\bunder ?water\b|(floor|kitchen|bathroom|room|apartment|hallway) (is |was )?(all )?(full of|covered (in|with)) water|(hose|pipe) (just )?(popped|came|blew|fell|slipped) off|\bflood(?!light)|overflow|gushing|pouring (out|in|down|from|onto|through|all|everywhere)|water[^.]{0,20}(pour|gush|spray|shoot|rising)|spraying (everywhere|water|all)|(pipe|hose|heater|boiler|tank)[^.]{0,15}(burst|explod)|burst (water )?(pipe|hose)|water (is |was |went )*(everywhere|all over)|מוצף|מוצפ|הצפה|מציף|מציפ|הוצפ|צינור[^.]{0,20}(התפוצץ|פוצץ)|פיצוץ[^.]{0,10}צינור|מים[^.]{0,20}(בכל |משפריצ|פורצ|מתפרצ)/i;
const WATER_NOT_STOPPING = /water[^.]{0,30}(won't|will not|doesn't|does not|can't|cannot|not|never) (be )?(stop|clos|shut|turn)|(can't|cannot|couldn't|unable to|don't know how to) (stop|close|shut|turn)[^.]{0,25}(water|tap|faucet|valve)|מים[^.]{0,20}לא (נעצר|נפסק|מפסיק|נסגר)|לא (מצליח|מצליחה|מצליחים|יכול|יכולה|יודע|יודעת)[^.]{0,8} (לסגור|לעצור)[^.]{0,12}(מים|ברז)/i;
const TRAPPED = /(stuck|trapped)[^.]{0,20}(in|inside) (the |our )?(elevator|lift)|(תקוע|תקועה|נתקע|נתקעה)[^.]{0,12}(במעלית|בתוך המעלית)/i;
const TOILET = /toilet|cistern|ניאגרה|אסלה|שירותים/i;
const TOILET_OFF = ['Close the small tap behind the toilet, and do not flush', 'לסגור את הברז הקטן מאחורי האסלה, ולא להוריד מים'];
const OWN_STEPS = ['ceiling', 'below', 'rain', 'boiler_leak', 'toilet_block']; // running water with better steps than "burst pipe"
const NO_POWER = /(no (electricity|power)|(electricity|power) (is|went) (out|off))[^.]{0,30}(apartment|house|home|rooms?|kitchen|everywhere|at all)|(apartment|house|half|everything)[^.]{0,30}no (electricity|power)|אין (לי |לנו )?חשמל[^.]{0,20}(בבית|בדירה|בחצי|בכל)/i;
const byId = (id) => ISSUES.find((i) => i.id === id);

/** The danger the words describe, if any: { issue, water }. A denied danger ("no smell of gas") does not count. */
export function emergency(text) {
  const t = plain(text).replace(/(smoke|fire) (detector|alarm)s?|גלאי ה?עשן/gi, ' ').replace(DENIED, ' ');
  const hit = (id) => byId(id).re.some(([re, w]) => w >= 10 && re.test(t));
  for (const id of ['gas', 'fire', 'electric_danger']) if (hit(id)) return { issue: byId(id) };
  if (TRAPPED.test(t)) return { issue: byId('common') };
  // A dripping tap or a running cistern also "won't stop", but nothing is flooding.
  const water = WATER_LOOSE.test(t) || (WATER_NOT_STOPPING.test(t) && !/drip|מטפטף/i.test(t) && !TOILET.test(t));
  if (water) return { issue: classify(t).find((r) => r.score >= 8 && OWN_STEPS.includes(r.issue.id))?.issue || byId('flood'), water };
  if (hit('falling')) return { issue: byId('falling') };
  return null;
}

export function classify(raw) {
  const text = plain(raw);
  return ISSUES
    .map((issue) => ({ issue, score: issue.re.reduce((s, [re, w]) => s + (re.test(text) ? w : 0), 0) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || LEVELS.indexOf(b.issue.urgency) - LEVELS.indexOf(a.issue.urgency));
}

export function signals(raw) {
  const text = plain(raw);
  return Object.fromEntries(Object.entries(SIGNALS).map(([k, re]) => [k, re.test(text)]));
}

const round50 = (n) => Math.round(n / 50) * 50;
export const usualPrice = (price, offHours) => price && (offHours ? [round50(price[0] * 1.5), round50(price[1] * 2)] : price);
export const money = (n) => '₪' + Number(n).toLocaleString('en-US');

/** Decide: what broke, how urgent it is, who pays, who to send, what is a normal price. */
export function decide(text, { reply = '', issueId = null, seenReply = '', repeat = null, offHours = null } = {}) {
  const all = `${text}\n${reply}`;
  const ranked = classify(text);
  let issue = byId(issueId) || (issueId ? UNKNOWN : ranked[0]?.issue);
  // The tenant's answer may name what the first message did not ("There's a leak" -> "from the boiler").
  if (!issueId && reply) {
    const better = classify(all)[0]?.issue;
    if (!issue || issue.id === 'leak') issue = better || issue;
  }
  issue = issue || UNKNOWN;
  // Danger wins over the kind of repair. A choice made by hand stands until the tenant writes about a new danger.
  const danger = emergency(all);
  const seen = issueId && emergency(`${text}\n${seenReply}`);
  const useDanger = danger && (!issueId || danger.issue.id !== seen?.issue.id);
  if (useDanger) issue = danger.issue;
  else if (reply && !issueId && issue.urgency !== 'now' && NO_POWER.test(plain(reply))) issue = byId('power');
  const s = signals(all);
  const isRepeat = repeat ?? s.repeat;
  const isOff = offHours ?? s.offHours;

  let { urgency, payer, pro, first, why, now = [] } = issue;
  const vulnerable = s.fragile && urgency !== 'now';
  if (vulnerable && urgency !== 'today') urgency = LEVELS[LEVELS.indexOf(urgency) + 1];
  if (s.flooding && ['leak', 'boiler_leak', 'rain'].includes(issue.id)) urgency = 'now';
  if (useDanger) urgency = 'now';
  if (useDanger && danger.water && ['flood', 'boiler_leak', 'toilet_block'].includes(issue.id)) {
    first = byId('flood').first;
    now = [...new Set([...(TOILET.test(all) ? [TOILET_OFF] : []), ...(issue.id === 'boiler_leak' ? now : []), WATER_OFF, KEEP_OFF, ...(issue.id === 'flood' ? now : [])])];
  }
  if (issue.id === 'window' && s.ground) urgency = 'now';
  if (issue.id === 'fixture' && urgency === 'week' && /\b(fell down|falling|leaning|shattered|about to fall|exploded)\b|(shower door|shower screen|glass|mirror)[^.]{0,30}(fell|off|broke)|נופל|התנפצ|התפוצצ|ליפול|(מקלחון|זכוכית|מראה|ארון)[^.]{0,20}(נפל|נשבר)/i.test(all)) {
    urgency = 'today'; first = 'Ask first if anyone is hurt. What is left can still fall, so nobody should use it or stand near it. Then send someone to secure it today.';
  }
  const notes = [];
  if (s.building && !['gas', 'electric_danger', 'flood', 'below', 'ceiling', 'falling', 'key'].includes(issue.id)) {
    payer = 'committee'; pro = 'committee';
    first = issue.id === 'power'
      ? 'The whole building is affected, so do not pay an electrician. Call the electric company, 103, and tell the building committee.'
      : 'The whole building is affected, so do not order your own technician. Report it to the building committee.';
    why = 'A problem in shared systems is paid for by the building, not by you.';
  }
  if (s.neighboursOk && ['power', 'no_water', 'intercom', 'dirty_water'].includes(issue.id)) {
    payer = 'landlord'; if (pro === 'committee') pro = 'electrician';
    first = 'The neighbours are fine, so the problem is inside your apartment. Let the tenant do the quick check, and send someone today if it does not help.';
    if (issue.id === 'no_water') urgency = 'now';
  }
  if (issue.id === 'key' && s.outside) {
    urgency = 'now';
    first = 'The tenant is outside right now. A spare key from you or a neighbour is the fastest and cheapest fix. If there is none, send the message: the locksmith is the tenant\'s cost.';
  }
  if (issue.id === 'common' && TRAPPED.test(all)) {
    urgency = 'now'; first = 'Someone is trapped. Call fire and rescue, 102, now. Then call the building committee for the elevator company.';
  }
  if ((s.fault || (s.heBroke && !/plumber|technician|electrician|contractor|worker|neighbou?r/i.test(all))) && !['committee', 'tenant', 'none'].includes(payer)) {
    payer = 'tenant-likely';
    why = 'The message suggests the tenant or a guest caused it. Then the cost is usually theirs. Ask how it happened before you agree to pay.';
  }
  if (danger && !useDanger && issue.id !== danger.issue.id) notes.push(`The words also describe danger: ${danger.issue.name[0].toLowerCase()}. If that is still true, deal with it first.`);
  if (vulnerable) notes.push('The message mentions someone who may be at risk (a baby, an older or a sick person). Do this one first today.');
  if (isRepeat) notes.push('It happened before. ' + issue.root);
  if (isOff && urgency !== 'now' && pro !== 'committee' && !['tenant', 'none'].includes(payer)) notes.push('If the tenant can manage until a weekday, wait: night and Shabbat visits cost about 1.5 to 2 times more.');

  const price = pro === 'committee' ? null : usualPrice(issue.price, isOff);
  // Don't ask the tenant what the message already says.
  const told = [[/neighbour/i, s.neighboursOk || s.building], [/^Since when/, /since|yesterday|last (night|week|month)|\bfor (a|the|two|three|\d)|מאתמול|מהבוקר|כבר /i.test(all)]];
  const fresh = (items = []) => items.filter(([en]) => !told.some(([re, known]) => known && re.test(en)));
  // What the tenant was told before this answer. If the plan moved, "keep to the steps I sent" would be wrong.
  const before = reply.trim() ? decide(text, { issueId: seenReply.trim() ? null : issueId, repeat, offHours }) : null;
  const moved = before && (issue.id !== before.issue.id || LEVELS.indexOf(urgency) > LEVELS.indexOf(before.urgency));
  return { issue, now: fresh(now), ask: fresh(issue.ask), change: moved ? (urgency === 'now' ? 'danger' : 'new') : null, before, urgency, payer, pro, first, why, notes, price, repeat: isRepeat, offHours: isOff,
    known: issue.id !== 'unknown', alternatives: classify(all).filter((r) => r.score >= 5 && r.issue.id !== issue.id).map((r) => r.issue).slice(0, 2) };
}

const T = {
  hi: ['Hi, thanks for telling me. I\'m on it.', 'היי, תודה שעדכנת. זה בטיפול.'],
  hiCalm: ['Hi, thanks for telling me.', 'היי, תודה שעדכנת.'],
  now: ['Please do this now:', 'מה לעשות עכשיו:'],
  check: ['Please try this first:', 'קודם כדאי לנסות:'],
  ask: ['Then reply in one message, so the right person comes the first time:', 'אחר כך אשמח לתשובה בהודעה אחת, כדי שיגיע האדם הנכון כבר בפעם הראשונה:'],
  hours: ['When someone can come in, today and tomorrow', 'באילו שעות אפשר להגיע, היום ומחר'],
  how: ['How it happened', 'איך זה קרה'],
  before: ['When it happened before, and who fixed it', 'מתי זה קרה בעבר, ומי תיקן'],
  thanks: ['Thanks, that helps.', 'תודה, זה עוזר.'],
  changed: ['Thanks for telling me. This is urgent, and it changes what to do.', 'תודה שעדכנת. זה דחוף, וההנחיות משתנות.'],
  instead: ['Stop the earlier steps. Please do this now:', 'להפסיק את הצעדים הקודמים. מה לעשות עכשיו:'],
  tell: ['Then tell me right away:', 'ואז לעדכן אותי מיד:'],
  also: ['Please also send me:', 'אשמח לקבל גם:'],
};

const list = (items, i, mark) => items.map((x, n) => `${mark || `${n + 1}.`} ${x[i]}`).join('\n');

/** Permission to spend. Zero means zero: nobody is booked without the landlord's OK. */
function booking({ urgency, pro }, proName, cap, i) {
  if (cap == null || pro === 'committee') return null;
  if (!(cap > 0)) return ['Please don\'t book or pay anyone without my OK, even if I don\'t answer right away. Call me again.', 'נא לא להזמין ולא לשלם לאף אחד בלי אישור שלי, גם אם אין ממני תשובה מיד. להתקשר אליי שוב.'][i];
  const wait = urgency === 'now' ? ['30 minutes', '30 דקות'] : ['3 hours', '3 שעות'];
  return [
    `If I don't answer within ${wait[0]}, you can book a ${proName[0]} yourself, up to ${money(cap)}. Send me the price before the work starts, and keep the receipt.`,
    `אם אין ממני תשובה תוך ${wait[1]}, אפשר להזמין ${proName[1]} באופן עצמאי, עד ${money(cap)}. נא לשלוח לי את המחיר לפני תחילת העבודה, ולשמור קבלה.`,
  ][i];
}

/** The message to the tenant: safety steps, every question at once, and a spending limit if the landlord can't answer. */
export function tenantMessage(plan, { he = false, reply = '', letBook = false, cap = null } = {}) {
  const i = he ? 1 : 0;
  const { issue, urgency, payer, pro } = plan;
  const proName = issue.proName && pro !== 'committee' ? issue.proName : PRO[pro] || ['professional', 'בעל מקצוע'];
  if (issue.tenant && payer !== 'committee') return `${T.hiCalm[i]}\n\n${issue.tenant[i]}`;

  if (reply.trim()) {
    const next = pro === 'committee'
      ? ['I am reporting it to the building committee and will tell you when they come.', 'הנושא עובר לטיפול ועד הבית, ואעדכן מתי יגיעו.']
      : [`I am arranging a ${proName[0]} and will send you the time.`, `אני בתיאום עם ${proName[1]}, ואשלח לך שעה.`];
    if (plan.change) {
      const danger = plan.change === 'danger';
      const isNew = (old) => (x) => danger || !old.some((o) => o[0] === x[0]);
      const steps = plan.now.filter(isNew(plan.before.now));
      const ask = plan.ask.filter(isNew(plan.before.ask)).slice(0, 3);
      return [
        (danger ? T.changed : T.thanks)[i],
        steps.length && `${(danger ? T.instead : T.check)[i]}\n${list(steps, i)}`,
        ask.length && `${(danger ? T.tell : T.also)[i]}\n${list(ask, i, '•')}`,
        !['gas', 'fire'].includes(issue.id) && next[i],
        letBook && booking(plan, proName, cap, i),
      ].filter(Boolean).join('\n\n');
    }
    const keep = plan.now.length ? [['Until then, please keep to the steps I sent.', 'עד אז, נא להמשיך לפי ההנחיות ששלחתי.'][i]] : [];
    return [T.thanks[i], next[i], ...keep].join('\n');
  }

  const parts = [(urgency === 'later' || urgency === 'week' ? T.hiCalm : T.hi)[i]];
  if (plan.now.length) parts.push(`${(urgency === 'now' ? T.now : T.check)[i]}\n${list(plan.now, i)}`);
  const ask = [...plan.ask];
  if (plan.repeat) ask.push(T.before);
  if (payer === 'tenant-likely' && !ask.some((q) => /how did it happen/i.test(q[0]))) ask.push(T.how);
  if (pro && pro !== 'committee' && issue.id !== 'gas') ask.push(T.hours);
  parts.push(`${T.ask[i]}\n${list(ask, i, '•')}`);
  if (letBook) parts.push(booking(plan, proName, cap, i));
  return parts.filter(Boolean).join('\n\n');
}

/** The message to the professional: enough to bring the right part and to agree on a price before the visit. */
export function proMessage(plan, text, { he = false, reply = '', cap = null } = {}) {
  const i = he ? 1 : 0;
  const { issue, pro, price } = plan;
  if (plan.payer === 'tenant' || !pro || pro === 'fire') return null;
  const limit = cap ?? price?.[1];
  const name = issue.name[i];
  const quote = text.trim().replace(/\s+/g, ' ').slice(0, 300);
  const details = reply.trim().replace(/\s+/g, ' ');

  if (pro === 'committee') return [
    [`Hello, I own an apartment in the building. My tenant reports: "${quote}"`, `שלום, יש לי דירה בבניין. השוכרים מדווחים: "${quote}"`][i],
    details && [`More details: ${details}`, `פרטים נוספים: ${details}`][i],
    ['Do other apartments have the same problem? Please send the building\'s service company, and tell me the date.', 'האם יש אותה תקלה בדירות נוספות? נא לשלוח את חברת השירות של הבניין, ולעדכן אותי בתאריך.'][i],
  ].filter(Boolean).join('\n\n');

  const proName = (issue.proName || PRO[pro])[i];
  return [
    [`Hello, I need a ${proName} for an apartment I rent out.`, `שלום, דרוש ${proName} לדירה שאני משכיר/ה.`][i],
    [`Problem: ${name}. The tenant wrote: "${quote}"`, `התקלה: ${name}. הודעת השוכרים: "${quote}"`][i],
    details ? [`Details from the tenant: ${details}`, `פרטים מהשוכרים: ${details}`][i] : ['I will forward photos and details as soon as I have them.', 'תמונות ופרטים יישלחו ברגע שיגיעו.'][i],
    plan.repeat && [`This has happened before. Please find the cause, and give me the price of a lasting repair as well as a quick one.`, 'זה כבר קרה בעבר. נא לאתר את הסיבה, ולתת מחיר גם לפתרון קבוע ולא רק לתיקון מהיר.'][i],
    issue.bring && [`Please bring: ${issue.bring[0]}.`, `נא להביא: ${issue.bring[1]}.`][i],
    ['Before you come, please tell me: the price of the visit, the likely total, and the earliest time.', 'לפני ההגעה, נא לכתוב לי: מחיר הביקור, המחיר הכולל המשוער, והשעה הקרובה ביותר.'][i]
      + (limit > 0 ? [` Please don't go above ${money(limit)} without my OK.`, ` נא לא לעבור ${money(limit)} בלי אישור שלי.`][i]
        : limit === 0 ? [' Please don\'t come or start paid work before I approve the price.', ' נא לא להגיע ולא להתחיל עבודה בתשלום לפני שאאשר את המחיר.'][i] : ''),
  ].filter(Boolean).join('\n\n');
}

export function alsoMessage(plan, { he = false } = {}) {
  return plan.issue.also ? plan.issue.also[he ? 1 : 0] : null;
}

/** Is the quote normal for this job? */
export function checkQuote(amount, price) {
  if (!price || !(amount > 0)) return null;
  const [lo, hi] = price;
  if (amount <= hi) return { level: 'ok', text: amount < lo * 0.6 ? 'Lower than usual. Ask if it covers the visit, parts and VAT.' : 'Within the usual range. Ask for a receipt and a warranty in writing.' };
  const over = money(amount - hi);
  return amount <= hi * 1.35
    ? { level: 'high', text: `${over} above the usual top price. Ask to split it into visit, parts and labour before you agree.` }
    : { level: 'very', text: `${over} above the usual top price. Don't approve it yet: get a second price, unless there is danger or running water.` };
}

export const quoteReply = (amount, price, he) => he
  ? `תודה. ${money(amount)} גבוה מהמקובל לעבודה כזו (בערך ${money(price[0])}–${money(price[1])}). אפשר לפרט: ביקור, חלקים ועבודה? נא לא להתחיל לפני שאאשר.`
  : `Thanks. ${money(amount)} is higher than usual for this job (about ${money(price[0])}–${money(price[1])}). Can you split it into visit, parts and labour? Please don't start before I approve.`;
