import { ISSUES, UNKNOWN, PRO } from './kb.js';
import { building, light, place, placeName } from './scene.js';
import { decide, tenantMessage, proMessage, alsoMessage, checkQuote, quoteReply, isHebrew, money } from './engine.js';

const $ = (id) => document.getElementById(id);
const URGENCY = { now: 'Act now', today: 'Handle it today', week: 'This week is fine', later: 'No rush' };
const PAYER = { landlord: 'You', tenant: 'The tenant', committee: 'The building', upstairs: 'Usually the owner upstairs', depends: 'Depends on the cause', 'tenant-likely': 'Probably the tenant', none: 'Nobody, it is not a repair' };

const state = { text: '', reply: '', issueId: null, seenReply: '', repeat: null, offHours: null, he: false, book: null, cap: null, standHe: false };

// ---- output fields: the landlord can edit a message; it is only replaced when the plan really changes ----
function put(id, text, he) {
  const el = $(id);
  if (el.dataset.made !== text) { el.value = el.dataset.made = text; }
  el.dir = he ? 'rtl' : 'ltr'; el.lang = he ? 'he' : 'en';
  grow(el);
}
const grow = (el) => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 4}px`; };

for (const row of document.querySelectorAll('[data-for]')) {
  const field = $(row.dataset.for);
  const send = Object.assign(document.createElement('a'), { className: 'primary', textContent: 'Send on WhatsApp', target: '_blank', rel: 'noopener', href: 'https://wa.me/' });
  const copy = Object.assign(document.createElement('button'), { className: 'second', type: 'button', textContent: 'Copy' });
  send.addEventListener('click', () => { send.href = `https://wa.me/?text=${encodeURIComponent(field.value)}`; });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(field.value); } catch { field.select(); document.execCommand('copy'); }
    copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
  });
  row.append(send, copy);
}
document.querySelectorAll('.out').forEach((el) => el.addEventListener('input', () => grow(el)));
addEventListener('resize', () => document.querySelectorAll('.out, .planned #msg').forEach(grow));
$('msg').addEventListener('input', (e) => { if (document.body.classList.contains('planned')) grow(e.target); });

function render() {
  const plan = decide(state.text, state);
  const { issue, urgency, payer, pro, price } = plan;

  const idle = payer === 'tenant' || payer === 'none';
  $('pick').value = issue.id;
  const zone = place(plan, `${state.text} ${state.reply}`);
  light($('where'), zone);
  $('pin').textContent = placeName(zone);
  const alts = plan.alternatives;
  $('alts').hidden = !alts.length;
  $('alts').replaceChildren('It may also be: ', ...alts.map((a) => Object.assign(document.createElement('button'), { type: 'button', textContent: a.name[0], onclick: () => pick(a.id) })));
  $('verdict').dataset.u = urgency;
  $('urgency').textContent = URGENCY[urgency];
  $('first').textContent = plan.first;
  $('payer').textContent = PAYER[payer];
  $('pro').textContent = idle || !pro ? 'Nobody' : (pro !== 'committee' && issue.proName ? issue.proName[0] : PRO[pro][0]);
  $('price').textContent = price && !idle ? `${money(price[0])}–${Number(price[1]).toLocaleString('en-US')}` : idle || pro === 'committee' ? '₪0 for you' : 'Ask before the visit';
  $('why').textContent = plan.why;
  $('notes').replaceChildren(...plan.notes.map((n) => Object.assign(document.createElement('li'), { textContent: n })));
  $('repeat').checked = plan.repeat;
  $('off').checked = plan.offHours;

  const canBook = Boolean(price) && !idle && pro !== 'committee' && (!state.reply.trim() || Boolean(plan.change));
  const book = state.book ?? (urgency === 'now' && payer === 'landlord');
  const cap = state.cap ?? price?.[1] ?? null;
  $('allow').hidden = !canBook;
  $('book').checked = book;
  if (document.activeElement !== $('cap')) $('cap').value = cap ?? '';

  $('changed').hidden = !plan.change;
  $('changed').dataset.u = urgency;
  $('changedTitle').textContent = `The plan changed. ${URGENCY[urgency]}: ${issue.name[0]}.`;
  $('changedFirst').textContent = plan.first;
  $('tenantTitle').textContent = plan.change ? 'Send the tenant the new steps' : state.reply.trim() ? 'Send this answer to the tenant' : 'Send this to the tenant';

  put('tenant', tenantMessage(plan, { he: state.he, reply: state.reply, letBook: canBook && book, cap }), state.he);
  const also = alsoMessage(plan, { he: state.he });
  $('s-also').hidden = !also; if (also) put('also', also, state.he);
  const job = proMessage(plan, state.text, { he: state.he, reply: state.reply, cap: state.cap });
  $('s-pro').hidden = !job; $('s-reply').hidden = !job;
  if (job) { $('proTitle').textContent = `Send this to the ${$('pro').textContent}`; put('proMsg', job, state.he); }
  $('s-quote').hidden = !job || !price;
  renderQuote(price);
  document.querySelectorAll('.langbar [data-lang]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.lang === 'he') === state.he)));
}

function renderQuote(price) {
  const amount = Number($('quote').value);
  const r = checkQuote(amount, price);
  $('quoteOut').textContent = r ? r.text : price ? `Usual range: ${money(price[0])}–${Number(price[1]).toLocaleString('en-US')}, visit included.` : '';
  $('quoteOut').dataset.l = r?.level ?? '';
  const bad = r && r.level !== 'ok';
  $('quoteReply').hidden = !bad;
  if (bad) put('quoteMsg', quoteReply(amount, price, state.he), state.he);
}

function start(text) {
  Object.assign(state, { text: text.trim(), reply: '', issueId: null, seenReply: '', repeat: null, offHours: null, book: null, cap: null, he: isHebrew(text) });
  $('reply').value = ''; $('quote').value = '';
  $('err').hidden = Boolean(state.text);
  if (!state.text) { $('msg').focus(); return; }
  $('result').hidden = false; document.body.classList.add('planned'); $('go').textContent = 'Read again'; $('msg').rows = 1; grow($('msg'));
  render();
  $('urgency').focus({ preventScroll: true });
  $('result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

$('scene').insertAdjacentHTML('afterbegin', building('a'));
$('where').insertAdjacentHTML('afterbegin', building('b'));
light($('scene'), 'home');

$('pick').append(...[...ISSUES].sort((a, b) => a.name[0].localeCompare(b.name[0])).concat({ ...UNKNOWN, name: ['Something else'] })
  .map((i) => new Option(i.name[0], i.id)));

$('form').addEventListener('submit', (e) => { e.preventDefault(); start($('msg').value); });
$('form').noValidate = true;
$('msg').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); start($('msg').value); } });
$('examples').addEventListener('click', (e) => { if (e.target.matches('button')) { $('msg').value = e.target.textContent; start(e.target.textContent); } });
function pick(id) { Object.assign(state, { issueId: id, seenReply: state.reply, book: null, cap: null }); render(); }
$('pick').addEventListener('change', (e) => pick(e.target.value));
$('repeat').addEventListener('change', (e) => { state.repeat = e.target.checked; render(); });
$('off').addEventListener('change', (e) => { state.offHours = e.target.checked; state.cap = null; render(); });
$('book').addEventListener('change', (e) => { state.book = e.target.checked; render(); });
$('cap').addEventListener('input', (e) => { state.cap = Math.max(0, Number(e.target.value) || 0); state.book = true; render(); });
$('toSteps').addEventListener('click', () => { $('s-tenant').scrollIntoView({ block: 'start' }); $('tenant').focus({ preventScroll: true }); });
$('reply').addEventListener('input', (e) => { state.reply = e.target.value; render(); });
$('quote').addEventListener('input', render);
document.querySelector('.langbar').addEventListener('click', (e) => { if (e.target.dataset.lang) { state.he = e.target.dataset.lang === 'he'; render(); } });
$('again').addEventListener('click', () => { $('result').hidden = true; document.body.classList.remove('planned'); $('go').textContent = 'What should I do?'; $('msg').rows = 3; $('msg').style.height = ''; $('msg').value = ''; scrollTo(0, 0); $('msg').focus(); });

// ---- the message to send once, before anything breaks ----
const STANDING = (cap) => [
`Hi, in case something breaks and I can't answer right away:

• Water you can't stop: close the main water tap of the apartment, then call me.
• Gas smell: don't touch switches, leave the apartment, call 102.
• Sparks or a burning smell: turn off the main switch, then call me. Fire: call 102.
• No power: check if the neighbours have power. If they don't, call the electric company, 103.

${cap > 0 ? `If water won't stop, there is no power, or the front door doesn't lock, and I don't answer for 30 minutes: book a professional yourself, up to ${money(cap)}. Send me the price before the work starts, and keep the receipt.` : 'Please don\'t book or pay anyone without my OK. If I don\'t answer, keep calling me.'}

For everything else, write me in one message: what broke, where, since when, a photo, and when someone can come in.`,
`היי, למקרה שמשהו מתקלקל ואין ממני תשובה מיד:

• מים שלא נעצרים: לסגור את ברז המים הראשי של הדירה, ואז להתקשר אליי.
• ריח גז: לא לגעת במתגים, לצאת מהדירה ולהתקשר 102.
• ניצוצות או ריח שרוף: להוריד את המפסק הראשי ואז להתקשר אליי. אם יש אש: 102.
• אין חשמל: לבדוק אם יש חשמל אצל השכנים. אם אין, להתקשר לחברת החשמל 103.

${cap > 0 ? `אם המים לא נעצרים, אין חשמל או שדלת הכניסה לא ננעלת, ואין ממני תשובה תוך 30 דקות: אפשר להזמין בעל מקצוע באופן עצמאי, עד ${money(cap)}. נא לשלוח לי את המחיר לפני תחילת העבודה ולשמור קבלה.` : 'נא לא להזמין ולא לשלם לאף אחד בלי אישור שלי. אם אין ממני תשובה, להמשיך להתקשר.'}

בכל מקרה אחר, נא לכתוב בהודעה אחת: מה התקלקל, איפה, ממתי, תמונה, ומתי אפשר להגיע.`];
function renderStanding() {
  put('stand', STANDING(Math.max(0, Number($('standCap').value) || 0))[state.standHe ? 1 : 0], state.standHe);
  document.querySelectorAll('.before [data-lang]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.lang === 'he') === state.standHe)));
}
$('before').addEventListener('toggle', renderStanding);
document.querySelector('.toplink').addEventListener('click', () => { $('before').open = true; });
$('standCap').addEventListener('input', renderStanding);
$('before').addEventListener('click', (e) => { if (e.target.dataset?.lang) { state.standHe = e.target.dataset.lang === 'he'; renderStanding(); } });
