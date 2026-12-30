import { ISSUES, UNKNOWN, PRO } from './kb.js';

const LEVELS = ['later', 'week', 'today', 'now'];

// Words that change the plan whatever broke.
const SIGNALS = {
  repeat: /\bagain\b|(second|third|fourth|2nd|3rd|4th) time|came back|keeps coming back|every (week|month)|\bשוב\b|(^|\s)שוב(\s|$|[.,!])|פעם (שנייה|שלישית|רביעית)|חזר(ה)? שוב|(^|\s)ו?זה חזר|like last (month|week|time|year|winter)/i,
  offHours: /saturday|shabb?at|weekend|holiday|\b(2[0-3]|0?[0-6]):[0-5]\d\b|בשבת|סוף שבוע|(^|\s)חג(\s|$)/i,
  building: /(whole|entire) building|all (the )?(apartments|flats|neighbou?rs)|neighbou?rs?[^.]{0,60}\b(also|too|same|none|neither|as well)\b|כל הבניין|גם (ל|אצל )(ה)?שכנים/i,
  fault: /\b(i|we|my (son|daughter|kids?|child|children|dog|cat|friend|husband|wife|guests?|roommate))\b[^.]{0,40}\b(broke|cracked|dropped|smashed|damaged|knocked|spilled|flushed|threw|hit|kicked|drilled|scratched|tore|ripped|burned)\b|by (accident|mistake)|שברתי|שברנו|הפלתי|(הבן|הבת|הילד|הילדה|הכלב|החתול|חבר)( שלי| שלנו)? (שבר|הפיל|זרק|פגע|שרט|קרע)|קדחתי|בטעות/i,
  flooding: /flood|everywhere|pouring|gush|spray|won't stop|can't stop|bucket[^.]{0,20}full|מוצף|מוצפ|הצפה|מלא מים|לא נעצר|זורם/i,
  neighboursOk: /(other (apartments|flats)[^.]{0,12}(fine|ok|work))|neighbou?rs? ([a-z]+ ){0,3}(have|has) (water|power|electricity|light|it\b)|neighbou?rs?'? [^.]{0,20}(is|are|works?) (fine|ok|normal)|(לשכנים|אצל השכנים|לשכן|לשכנה) יש/i,
  outside: /\boutside\b|locked out|can't get in|cannot get in|בחוץ|מחוץ לדירה/i,
  ground: /(ground|first) floor|קומת קרקע|קומה ראשונה/i,
  fragile: /\bbaby|babies|toddler|insulin|newborn|elderly|pregnan|disabled|wheelchair|oxygen|asthma|תינוק|קשיש|הריון|היריון|נכה|אסתמה/i,
};

export const isHebrew = (t) => (t.match(/[א-ת]/g) || []).length > (t.match(/[a-z]/gi) || []).length;

export function classify(text) {
  return ISSUES
    .map((issue) => ({ issue, score: issue.re.reduce((s, [re, w]) => s + (re.test(text) ? w : 0), 0) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || LEVELS.indexOf(b.issue.urgency) - LEVELS.indexOf(a.issue.urgency));
}

export function signals(text) {
  return Object.fromEntries(Object.entries(SIGNALS).map(([k, re]) => [k, re.test(text)]));
}

const round50 = (n) => Math.round(n / 50) * 50;
export const usualPrice = (price, offHours) => price && (offHours ? [round50(price[0] * 1.5), round50(price[1] * 2)] : price);
export const money = (n) => '₪' + Number(n).toLocaleString('en-US');

/** Decide: what broke, how urgent it is, who pays, who to send, what is a normal price. */
export function decide(text, { reply = '', issueId = null, custom = null, repeat = null, offHours = null } = {}) {
  const all = `${text}\n${reply}`;
  const ranked = classify(text);
  let issue = custom || ISSUES.find((i) => i.id === issueId) || ranked[0]?.issue;
  // The tenant's answer may name what the first message did not ("There's a leak" -> "from the boiler").
  if (!issueId && !custom && reply) {
    const better = classify(all)[0]?.issue;
    if (!issue || issue.id === 'leak') issue = better || issue;
  }
  issue = issue || UNKNOWN;
  const s = signals(all);
  const isRepeat = repeat ?? s.repeat;
  const isOff = offHours ?? s.offHours;

  let { urgency, payer, pro, first, why } = issue;
  const vulnerable = s.fragile && urgency !== 'now';
  if (vulnerable && urgency !== 'today') urgency = LEVELS[LEVELS.indexOf(urgency) + 1];
  if (s.flooding && ['leak', 'boiler_leak', 'washer', 'rain'].includes(issue.id)) urgency = 'now';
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
  if (issue.id === 'common' && /(stuck|trapped)[^.]{0,20}(in|inside) (the |our )?(elevator|lift)|(תקוע|תקועה|נתקע|נתקעה)[^.]{0,12}(במעלית|בתוך המעלית)/i.test(all)) {
    urgency = 'now'; first = 'Someone is trapped. Call fire and rescue, 102, now. Then call the building committee for the elevator company.';
  }
  if (s.fault && !['committee', 'tenant', 'none'].includes(payer)) {
    payer = 'tenant-likely';
    why = 'The message suggests the tenant or a guest caused it. Then the cost is usually theirs. Ask how it happened before you agree to pay.';
  }
  if (vulnerable) notes.push('The message mentions someone who may be at risk (a baby, an older or a sick person). Do this one first today.');
  if (isRepeat) notes.push('It happened before. ' + issue.root);
  if (isOff && urgency !== 'now' && pro !== 'committee' && !['tenant', 'none'].includes(payer)) notes.push('If the tenant can manage until a weekday, wait: night and Shabbat visits cost about 1.5 to 2 times more.');

  const price = pro === 'committee' ? null : usualPrice(issue.price, isOff);
  // Don't ask the tenant what the message already says.
  const told = [[/neighbour/i, s.neighboursOk || s.building], [/^Since when/, /since|yesterday|last (night|week|month)|\bfor (a|the|two|three|\d)|מאתמול|מהבוקר|כבר /i.test(all)]];
  const fresh = (items = []) => items.filter(([en]) => !told.some(([re, known]) => known && re.test(en)));
  return { issue, now: fresh(issue.now), ask: fresh(issue.ask), urgency, payer, pro, first, why, notes, price, repeat: isRepeat, offHours: isOff,
    known: issue.id !== 'unknown', alternatives: ranked.filter((r) => r.score >= 5 && r.issue.id !== issue.id).map((r) => r.issue).slice(0, 2) };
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
};

const list = (items, i, mark) => items.map((x, n) => `${mark || `${n + 1}.`} ${x[i]}`).join('\n');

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
  if (letBook && cap && pro !== 'committee') {
    const wait = urgency === 'now' ? ['30 minutes', '30 דקות'] : ['3 hours', '3 שעות'];
    parts.push([
      `If I don't answer within ${wait[0]}, you can book a ${proName[0]} yourself, up to ${money(cap)}. Send me the price before the work starts, and keep the receipt.`,
      `אם אין ממני תשובה תוך ${wait[1]}, אפשר להזמין ${proName[1]} באופן עצמאי, עד ${money(cap)}. נא לשלוח לי את המחיר לפני תחילת העבודה, ולשמור קבלה.`,
    ][i]);
  }
  return parts.join('\n\n');
}

/** The message to the professional: enough to bring the right part and to agree on a price before the visit. */
export function proMessage(plan, text, { he = false, reply = '' } = {}) {
  const i = he ? 1 : 0;
  const { issue, pro, price } = plan;
  if (plan.payer === 'tenant' || !pro) return null;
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
      + (price ? [` Please don't go above ${money(price[1])} without my OK.`, ` נא לא לעבור ${money(price[1])} בלי אישור שלי.`][i] : ''),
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
