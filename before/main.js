'use strict';
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const COL = {youth: ['#ff8a5c'], men: ['#7cc4ff'], tech: ['#8fe3b0'], work: ['#ffb3d1'], music: ['#5b2bd6', '#fff'], words: ['#f4ead2'], fast: ['#ff5c5c'], ugly: ['#c9b8a8'], end: ['#1f5c57', '#fff'], womb: ['#ffb3d1'], mind: ['#ffcf3a'], sport: ['#7cc4ff'], other: ['#8fe3b0'], usa: ['#1f4a5c', '#fff'], ger: ['#3a3340', '#fff'], ster: ['#5a2433', '#fff'], life: ['#d9cfc0'], pain: ['#b9c9cf']};
// one grumpy face for all centuries, only the hat changes
const HATS = {
  laurel: '<g fill="#2f9150" stroke="#241433" stroke-width="4"><ellipse cx="42" cy="82" rx="8" ry="17" transform="rotate(-8 42 82)"/><ellipse cx="50" cy="57" rx="8" ry="17" transform="rotate(28 50 57)"/><ellipse cx="72" cy="40" rx="8" ry="17" transform="rotate(58 72 40)"/><ellipse cx="158" cy="82" rx="8" ry="17" transform="rotate(8 158 82)"/><ellipse cx="150" cy="57" rx="8" ry="17" transform="rotate(-28 150 57)"/><ellipse cx="128" cy="40" rx="8" ry="17" transform="rotate(-58 128 40)"/></g>',
  hood: '<path fill="#8a5a33" fill-rule="evenodd" stroke="#241433" stroke-width="5" stroke-linejoin="round" d="M100 6C52 14 22 60 24 118c1 36 14 62 34 76h84c20-14 33-40 34-76C178 60 148 14 100 6zm0 42c34 0 52 26 52 62s-20 66-52 66-52-30-52-66 18-62 52-62z"/>',
  wig: '<g fill="#fff" stroke="#241433" stroke-width="5"><circle cx="38" cy="148" r="17"/><circle cx="162" cy="148" r="17"/><circle cx="34" cy="118" r="18"/><circle cx="166" cy="118" r="18"/><circle cx="38" cy="86" r="19"/><circle cx="162" cy="86" r="19"/><circle cx="56" cy="56" r="21"/><circle cx="144" cy="56" r="21"/><circle cx="84" cy="38" r="22"/><circle cx="116" cy="38" r="22"/></g>',
  top: '<path fill="#241433" d="M62 0h76l-5 52h33a7 7 0 0 1 0 14H34a7 7 0 0 1 0-14h33z"/><path fill="#e8402f" d="M65.500 36h69l-1.500 14H67z"/>',
  bowler: '<path fill="#5b3a24" stroke="#241433" stroke-width="5" d="M54 58c0-34 20-50 46-50s46 16 46 50z"/><path fill="#241433" d="M53 46h94v12H53z"/><rect x="28" y="55" width="144" height="13" rx="6.500" fill="#5b3a24" stroke="#241433" stroke-width="5"/>',
  specs: '<path fill="#241433" d="M46 82c-4-46 26-66 60-62 32 4 52 28 48 62-10-20-26-28-44-26-26 2-50 2-64 26z"/><g fill="none" stroke="#241433" stroke-width="7"><rect x="54" y="90" width="38" height="27" rx="8"/><rect x="108" y="90" width="38" height="27" rx="8"/><path d="M92 101h16"/></g>',
  cap: '<path fill="#e8402f" stroke="#241433" stroke-width="5" stroke-linejoin="round" d="M46 70c0-34 22-52 54-52s54 18 54 52z"/><path fill="#b52a1d" stroke="#241433" stroke-width="5" stroke-linejoin="round" d="M96 62h84c10 0 12 14 2 15H96z"/><circle cx="100" cy="18" r="5" fill="#241433"/>',
  doc: '<path fill="#241433" d="M44 98c-2-34 10-56 30-64-8 12-14 30-16 50zM156 98c2-34-10-56-30-64 8 12 14 30 16 50z"/><path fill="none" stroke="#241433" stroke-width="8" d="M50 72q50-16 100 0"/><circle cx="100" cy="44" r="23" fill="#e9f1f5" stroke="#241433" stroke-width="5"/><circle cx="100" cy="44" r="6" fill="#241433"/><path fill="#f4f4f4" stroke="#241433" stroke-width="5" stroke-linejoin="round" d="M62 168c8 10 24 16 38 16s30-6 38-16l16 36H46z"/><path stroke="#241433" stroke-width="4" d="M100 184v20"/>'};
const face = hat => `<svg viewBox="0 0 200 206" aria-hidden="true"><ellipse cx="100" cy="116" rx="56" ry="66" fill="#f2b48c" stroke="#241433" stroke-width="5"/><g fill="none" stroke="#241433" stroke-width="7" stroke-linecap="round"><path d="M62 84l30 12M138 84l-30 12"/><path stroke-width="4" d="M96 74v9M104 74v9"/><path d="M80 164q20-17 40 0"/></g><circle cx="76" cy="105" r="6" fill="#241433"/><circle cx="124" cy="105" r="6" fill="#241433"/><path fill="#e2946b" stroke="#241433" stroke-width="5" stroke-linejoin="round" d="M99 104c-4 14-14 22-12 30 2 7 24 7 26 0 2-8-10-16-14-30z"/>${HATS[hat]}</svg>`;

// language: ?de or ?en in the address, then the last choice, then the browser's language
let lang = /^\?(de|en)\b/.test(location.search) ? location.search.slice(1, 3) : '';
if (!lang) { try { lang = localStorage.getItem('before-lang') || ''; } catch {} }
if (lang !== 'de' && lang !== 'en') lang = /^de/i.test(navigator.language) ? 'de' : 'en';
const LN = {grc: 'Altgriechisch', la: 'Latein', ang: 'Altenglisch', gmh: 'Mittelhochdeutsch', ja: 'Japanisch', es: 'Spanisch', enm: 'Mittelenglisch', it: 'Italienisch', ru: 'Russisch', fr: 'Französisch', zh: 'Chinesisch', en: 'Englisch'};
const NO_ORIGINAL = ['before1680', 'before2020', 'science77', 'science2013', 'grave1934', 'grave1966', 'grave1976', 'grave1996']; // the English text is a translation, too
const whenDe = w => w.replace('2nd century AD', '2. Jahrhundert n. Chr.').replace('until the 1980s', 'bis in die 1980er').replace('until', 'bis').replace(/^c\. /, 'um ').replace(/AD (\d+)/, '$1 n. Chr.').replace('BC', 'v. Chr.').replace(' to ', ' bis ');
// one entry in the chosen language
function loc(q, v) {
  if (lang === 'en') return {...q, lo: q.l, src: q.src + (q.tr ? ` (${q.tr})` : '')};
  const [t, who, src, note, more, no] = DE[v][q.y], own = q.l === 'de', o = own || NO_ORIGINAL.includes(v + q.y) ? '' : q.o || q.q;
  return {...q, when: whenDe(q.when), q: own ? q.o : t, o, lo: q.l || 'en', ln: LN[q.l || 'en'], who, src: src + (own ? '' : ' (eigene Übersetzung)'), note, more, no};
}
const T = {
  en: {lang: 'Auf Deutsch', html: 'en', all: 'All', period: 'Period', topics: 'Topics', not: 'Not allowed: ', mem: '. Quoted from memory, not yet checked.', omem: '. Original wording from memory, not yet checked.', q: ['“', '”'],
    eras: ['All times', 'Ancient times', '500 to 1500', '1500 to 1800', '1800s', '1900 to 1950', 'Since 1950'], go: 'Guess the year', gh: 'When was this?', gi: 'Guess the year. The answer is usually earlier than you think.', next: 'Next quote', right: 'Right!', no: w => `No, ${w}.`, score: (r, n) => `${r} of ${n} right`,
    wh: 'Forced sterilisation by country', wi: 'It was not only the Nazis. The years are those of the laws or programmes. The numbers can’t be compared directly, because every country counted differently. Files often say that somebody agreed. That means little if the alternative was to stay locked up, lose your children or get no help. The list is not complete.', source: 'Source',
    fh: 'Too good to be true', said: 'Said to be from', real: 'Really from',
    small: n => `The quotes were collected and explained with the help of AI, many are shortened, and some come from newspapers or other collections instead of the original. The quotes were compared with sources on the web. Not every detail in the explanations was.${n ? ` ${n} quotes are marked as not yet checked.` : ''}`},
  de: {lang: 'In English', html: 'de', all: 'Alle', period: 'Zeitraum', topics: 'Themen', not: 'Nicht erlaubt: ', mem: '. Aus dem Gedächtnis zitiert, noch nicht überprüft.', omem: '. Wortlaut des Originals aus dem Gedächtnis, noch nicht überprüft.', q: ['„', '“'],
    eras: ['Alle Zeiten', 'Antike', '500 bis 1500', '1500 bis 1800', '19. Jahrhundert', '1900 bis 1950', 'Seit 1950'], go: 'Jahr raten', gh: 'Wann war das?', gi: 'Rate das Jahr. Meistens ist es länger her, als man denkt.', next: 'Nächstes Zitat', right: 'Richtig!', no: w => `Nein, ${w}.`, score: (r, n) => `${r} von ${n} richtig`,
    wh: 'Zwangssterilisation nach Ländern', wi: 'Es waren nicht nur die Nazis. Die Jahre sind die der Gesetze oder Programme. Direkt vergleichen kann man die Zahlen nicht, weil jedes Land anders gezählt hat. In den Akten steht oft, dass jemand zugestimmt hat. Das sagt wenig, wenn man sonst eingesperrt blieb, die Kinder verlor oder keine Hilfe bekam. Die Liste ist nicht vollständig.', source: 'Quelle',
    fh: 'Zu schön, um wahr zu sein', said: 'Angeblich von', real: 'In Wirklichkeit:',
    small: n => `Die Zitate wurden mit Hilfe von KI gesammelt, übersetzt und erklärt. Viele sind gekürzt, und manche stammen aus Zeitungen oder anderen Sammlungen statt aus dem Original. Die Zitate wurden mit Quellen im Netz verglichen, aber nicht jede Einzelheit in den Erklärungen.${n ? ` ${n} Zitate sind als noch nicht überprüft markiert.` : ''}`}
};
const LANGS = new Set(QUOTES.map(q => q.ln || 'English')).size;
const STUDY_LINK = `<a href="${STUDY}" target="_blank" rel="noopener">Protzko, Schooler: Science Advances</a>`;
const JENA = t => `<a href="https://uni-jena.de/unijenamedia/60675/jenaer-erklaerung.pdf" target="_blank" rel="noopener">${t}</a>`;
const VIEWS = {
  before: {list: QUOTES, top: '#ffcf3a', faces: ['laurel', 'hood', 'wig', 'top', 'bowler', 'specs', 'cap'],
    en: {title: 'Everything was better before', topics: TOPICS, fakes: FAKES,
      intro: `The young are rude, men are not real men any more and nobody wants to work. ${QUOTES.length} complaints in ${LANGS} languages from about 2,700 years, and always the same face.`,
      fakeintro: 'These two are on every list like this one. Both are made up.', end: 'Why we all do it',
      study: `Two psychologists tested this in 2019 with American adults. People who read a lot think that children no longer read; people who respect authority think that children no longer respect anyone. We compare the young with ourselves today and forget what we were like at their age. ${STUDY_LINK}`,
      small: 'An old complaint can still be right: that people always said it does not prove that nothing ever changes.'},
    de: {title: 'Früher war alles besser', topics: {youth: 'Die Jugend von heute', men: 'Es gibt keine echten Männer mehr', tech: 'Davon wird man dumm', work: 'Niemand will mehr arbeiten', music: 'Das ist doch keine Musik', words: 'Niemand kann mehr richtig sprechen', fast: 'Zu schnell, zu viel', ugly: 'So ein hässliches Gebäude', end: 'Es geht alles den Bach runter'},
      intro: `Die Jugend ist frech, Männer sind keine Männer mehr, und niemand will arbeiten. ${QUOTES.length} Klagen in ${LANGS} Sprachen aus rund 2.700 Jahren und immer dasselbe Gesicht.`,
      fakeintro: 'Diese beiden stehen auf jeder Liste wie dieser. Beide sind erfunden.', end: 'Warum wir das alle tun',
      study: `Das haben zwei Psychologen 2019 mit Erwachsenen in den USA getestet. Wer viel liest, glaubt, dass Kinder nicht mehr lesen. Wer Respekt vor Autoritäten hat, glaubt, dass Kinder vor niemandem mehr Respekt haben. Wir vergleichen die Jungen mit uns selbst heute und vergessen, wie wir in ihrem Alter waren. ${STUDY_LINK}`,
      small: 'Eine alte Klage kann trotzdem stimmen: Dass man das schon immer gesagt hat, beweist nicht, dass sich nie etwas ändert.',
      fakes: [
        {q: 'Die Jugend liebt heutzutage den Luxus. Sie hat schlechte Manieren, verachtet die Autorität …', who: '„Sokrates“', real: 'Kenneth John Freeman, Student in Cambridge, 1907', text: 'Freeman fasste antike Klagen in eigenen Worten zusammen. Zeitungen machten später ein Zitat daraus. Auch die New York Times fiel darauf herein und musste sich korrigieren.'},
        {q: 'Kinder gehorchen ihren Eltern nicht mehr. Jeder will ein Buch schreiben.', who: '„einer assyrischen Tontafel, 2800 v. Chr.“', real: 'amerikanische Zeitungen und Predigten, ab etwa 1900', text: 'Niemand hat diese Tafel je gefunden, und Alter und Fundort wechseln ständig. 2800 v. Chr. gab es noch kein assyrisches Reich und auch keine Bücher.'}]}},
  science: {list: SCI, top: '#ffb3d1', faces: ['doc', 'laurel'],
    en: {title: 'It’s for your own good', topics: SCI_TOPICS, fakes: SCI_FAKES,
      intro: `No cycling, no physics, no voting: your womb might suffer. ${SCI.length} things that women and others were not allowed to do, and the science that was used to explain it.`,
      fakeintro: 'These two are told everywhere, even by serious people. Nobody has found good evidence for either.', end: 'How to recognise it',
      study: 'Most of these people were not cranks. They were professors with good reputations, and some of them meant well. But the same things happen again and again. The result was known before anybody started measuring. Averages were used to forbid something to every single person. What people had never been allowed to do was taken as proof that they can’t do it. And the people concerned were talked about, but not asked.',
      small: 'Science was also what ended it, often because the people concerned did the measuring themselves: Mary Putnam Jacobi with her questionnaires, or Evelyn Hooker with men who were not patients. Differences between bodies do exist, and sometimes ignoring them is the mistake, as with the sleeping pill. The question is whether somebody gets better help because of them, or a ban.'},
    de: {title: 'Nur zu deinem Besten', topics: {womb: 'Wegen deiner Gebärmutter', mind: 'Weil du zu viel denken würdest', sport: 'Weil es zu anstrengend für dich ist', other: 'Weil du nicht normal bist'},
      intro: `Kein Fahrrad, keine Physik, kein Wahlrecht: Die Gebärmutter könnte leiden. ${SCI.length} Dinge, die Frauen und andere nicht durften, und die Wissenschaft, mit der man das erklärt hat.`,
      fakeintro: 'Diese beiden werden überall erzählt, auch von seriösen Leuten. Gute Belege hat für keine davon jemand gefunden.', end: 'Woran man es erkennt',
      study: 'Die meisten dieser Leute waren keine Spinner. Es waren Professoren mit gutem Ruf, und manche meinten es gut. Aber es passiert immer wieder dasselbe. Das Ergebnis stand fest, bevor jemand gemessen hat. Mit Durchschnittswerten wurde jeder einzelnen Person etwas verboten. Was Menschen nie tun durften, galt als Beweis, dass sie es nicht können. Und über die Betroffenen wurde geredet, aber gefragt hat sie niemand.',
      small: 'Beendet hat es auch die Wissenschaft, oft weil die Betroffenen selbst nachgemessen haben: Mary Putnam Jacobi mit ihren Fragebögen zum Beispiel. Oder weil jemand genauer hinsah, wie Evelyn Hooker bei Männern, die keine Patienten waren. Unterschiede zwischen Körpern gibt es, und manchmal ist es der Fehler, sie zu ignorieren, wie beim Schlafmittel. Die Frage ist, ob jemand deshalb besser behandelt wird oder etwas verboten bekommt.',
      fakes: [
        {q: 'Der Körper der Frau ist nicht für 80 Kilometer pro Stunde gemacht. Im Zug würde ihr die Gebärmutter herausfliegen.', who: 'Ärzten im 19. Jahrhundert', real: 'ein Interview von 2011', text: 'Das steht auf Hunderten Websites, und alle gehen auf eine einzige Bemerkung zurück, die eine Anthropologin gegenüber einer Zeitung gemacht hat. Wer in Büchern und Fachzeitschriften der Zeit danach gesucht hat, fand viele Sorgen über Züge, etwa um die Nerven und die schlechte Luft, aber keine fliegenden Gebärmütter.', link: 'Diskussion der Belege'},
        {q: 'Ärzte haben den Vibrator erfunden, weil sie es leid waren, hysterische Frauen mit der Hand zu behandeln.', who: 'der Medizingeschichte', real: 'ein Buch von 1999', text: 'Die Historikerin Rachel Maines hat das in „The Technology of Orgasm“ vermutet, und daraus wurden ein Theaterstück und ein Film. Andere haben ihre Quellen überprüft und festgestellt, dass das dort nicht steht. Frühe Vibratoren wurden gegen steife Rücken, Kopfschmerzen und fast alles andere verkauft, auch an Männer.', link: 'Helen King über die Belege'}]}},
  grave: {list: GRAVE, top: '#e6e0d6', faces: [],
    en: {title: 'In the name of science', topics: GRAVE_TOPICS, fakes: [],
      intro: `This part isn’t funny. ${GRAVE.length} cases in which doctors and researchers measured people, used them, operated on them or had them killed because their lives were thought to be worth less. Most of these researchers were highly respected.`,
      end: 'What these cases have in common',
      study: `Almost nothing here happened in secret. It was in journals, textbooks and laws, and was paid for with public money. It hit people who couldn’t say no: enslaved people, prisoners, patients, children, people in colonies. “Race” was there first, and the measurements were supposed to prove it afterwards. In 2019 zoologists in Jena put it like this: the concept of race is the result of racism, not its precondition. ${JENA('Jena Declaration (in German)')}`,
      small: 'There were always people who saw it at the time: Tiedemann, Drew, Buxtun, a mother who read the files. The rules that protect patients today, above all that nobody may be experimented on without having agreed, were written after the trial of the Nazi doctors in Nuremberg and after Tuskegee.'},
    de: {title: 'Im Namen der Wissenschaft', topics: {usa: 'Rassismus in den USA', ger: 'Rassenforschung in Deutschland', ster: 'Zwangssterilisation', life: 'Wessen Leben etwas wert ist', pain: '„Die spüren das nicht“'}, fakes: [],
      intro: `Dieser Teil ist nicht lustig. ${GRAVE.length} Fälle, in denen Ärzte und Forscher Menschen vermessen, benutzt, operiert oder in den Tod geschickt haben, weil ihr Leben angeblich weniger wert war. Die meisten dieser Forscher waren hoch angesehen.`,
      end: 'Was diese Fälle gemeinsam haben',
      study: `Fast nichts davon war geheim. Es stand in Fachzeitschriften, Lehrbüchern und Gesetzen und wurde mit öffentlichem Geld bezahlt. Getroffen hat es Menschen, die nicht Nein sagen konnten: Versklavte, Häftlinge, Kranke, Kinder, Menschen in Kolonien. Die „Rasse“ war zuerst da, und die Messungen sollten sie hinterher beweisen. Zoologen in Jena haben es 2019 so gesagt: Das Konzept der Rasse ist das Ergebnis von Rassismus und nicht dessen Voraussetzung. ${JENA('Jenaer Erklärung')}`,
      small: 'Es gab immer Leute, die es schon damals gesehen haben: Tiedemann, Drew, Buxtun, eine Mutter, die in den Akten las. Die Regeln, die Patienten heute schützen, vor allem, dass niemand ohne Einwilligung für Versuche benutzt werden darf, entstanden nach dem Nürnberger Ärzteprozess und nach Tuskegee.'}}
};
const src = q => (q.url ? `<a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.src)}</a>` : esc(q.src)) + (q.mem ? t.mem : q.omem ? t.omem : '');
let t = T[lang], view = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'before', V, hh = 0;
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(() => { if (V.faces.length) $('hero').innerHTML = face(V.faces[hh = (hh + 1) % V.faces.length]); }, 1400);

let topic = '', era = '';
const ERAS = [['', -9999, 9999], ['a', -9999, 500], ['m', 500, 1500], ['n', 1500, 1800], ['o', 1800, 1900], ['p', 1900, 1950], ['r', 1950, 9999]], inEra = q => { const e = ERAS.find(e => e[0] === era); return q.y >= e[1] && q.y < e[2]; };
const count = k => V.list.filter(q => (!k || q.t === k) && inEra(q)).length;
function menu() {
  $('nav').innerHTML = `<select id="era" aria-label="${t.period}">${ERAS.map((e, i) => `<option value="${e[0]}">${t.eras[i]}</option>`).join('')}</select>` + [['', t.all], ...Object.entries(V.topics)].map(([k, n]) => `<button data-t="${k}">${n} <span>${count(k)}</span></button>`).join('');
  $('era').hidden = view !== 'before'; $('era').value = era;
}
const quoted = (q, s, l) => l === 'ja' || l === 'zh' ? `「${esc(s)}」` : t.q[0] + esc(s) + t.q[1];
function show() {
  for (const b of $('nav').querySelectorAll('button')) { b.setAttribute('aria-pressed', b.dataset.t === topic); b.lastChild.textContent = count(b.dataset.t); b.hidden = b.dataset.t !== topic && !count(b.dataset.t); }
  $('list').innerHTML = V.list.filter(q => (!topic || q.t === topic) && inEra(q)).map(x => {
    const q = loc(x, view), no = !q.no ? '' : view === 'grave' ? q.no : t.not + (lang === 'en' ? q.no.charAt(0).toLowerCase() + q.no.slice(1) : q.no);
    return `<section class="q" style="--c:${COL[q.t][0]};--f:${COL[q.t][1] || '#241433'}"><div class="side">${q.hat ? face(q.hat) : ''}<div class="when">${q.when}</div></div><div>${no ? `<p class="no">${esc(no)}</p>` : ''}<blockquote${q.o ? ` lang="${q.lo}" dir="auto"` : ''}>${quoted(q, q.o || q.q, q.o ? q.lo : '')}</blockquote>${q.o ? `<p class="tr">${quoted(q, q.q)} <span>${q.ln}</span></p>` : ''}<p class="who">${esc(q.who)}</p><p class="note">${esc(q.note)}</p><p class="note">${esc(q.more)}</p><p class="src">${src(q)}</p></div></section>`;
  }).join('') + (view === 'grave' && (!topic || topic === 'ster') ? where() : '');
}
// which countries sterilised people against their will
function where() {
  return `<section id="where"><h2>${t.wh}</h2><p>${t.wi}</p><dl>${STER.map(r => `<div><dt>${r[lang === 'de' ? 1 : 0]} <span>${lang === 'de' ? r[2].replace('1970s', '1970er').replace('1960s', '1960er') : r[2]}</span></dt><dd>${r[lang === 'de' ? 4 : 3]} <a href="${r[5]}" target="_blank" rel="noopener">${t.source}</a></dd></div>`).join('')}</dl></section>`;
}
$('nav').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  topic = b.dataset.t; show(); b.scrollIntoView({block: 'nearest', inline: 'center'}); toList();
};
$('nav').onchange = e => { era = e.target.value; if (!count(topic)) topic = ''; show(); toList(); };
function toList() {
  if ($('list').getBoundingClientRect().top < 0) scrollTo({top: $('list').offsetTop - $('nav').offsetHeight, behavior: 'instant'});
}
function open(v) {
  if (v !== view) topic = era = '';
  view = v; t = T[lang]; V = {...VIEWS[v], ...VIEWS[v][lang]}; hh = 0;
  document.documentElement.style.setProperty('--top', V.top); document.documentElement.lang = t.html; document.title = V.title;
  for (const b of $('tabs').children) { b.textContent = VIEWS[b.dataset.v][lang].title; b.setAttribute('aria-pressed', b.dataset.v === v); }
  $('lang').textContent = t.lang; $('lang').lang = lang === 'en' ? 'de' : 'en'; $('nav').setAttribute('aria-label', t.topics);
  $('title').textContent = V.title; $('intro').textContent = V.intro; $('hero').innerHTML = V.faces.length ? face(V.faces[0]) : ''; $('hero').hidden = !V.faces.length;
  $('go').hidden = $('game').hidden = v !== 'before'; $('fake').hidden = !V.fakes.length;
  $('go').textContent = t.go; $('gh').textContent = t.gh; $('next').textContent = t.next; $('fh').textContent = t.fh;
  $('fakeintro').textContent = V.fakeintro || ''; $('end').textContent = V.end; $('study').innerHTML = V.study;
  const urls = VIEWS[v].en.fakes;
  $('fakes').innerHTML = V.fakes.map((f, i) => `<div class="fk"><span class="stamp">FAKE</span><blockquote>${quoted(f, f.q)}</blockquote><p>${t.said} <b>${esc(f.who)}</b>.</p><p>${t.real} <b>${esc(f.real)}</b>.</p><p>${esc(f.text)} <a href="${urls[i].url}" target="_blank" rel="noopener">${f.link || 'Quote Investigator'}</a></p></div>`).join('');
  $('small').textContent = `${V.small} ${t.small(V.list.filter(q => q.mem || q.omem).length)}`;
  menu(); show(); $('nav').scrollLeft = 0;
}
$('tabs').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.dataset.v === view) return;
  open(b.dataset.v); try { history.replaceState(null, '', b.dataset.v === 'before' ? '#' : '#' + b.dataset.v); } catch {} scrollTo({top: 0, behavior: 'instant'});
};
$('lang').onclick = () => {
  lang = lang === 'en' ? 'de' : 'en'; try { localStorage.setItem('before-lang', lang); } catch {}
  try { history.replaceState(null, '', '?' + lang + location.hash); } catch {}
  open(view); right = played = 0; deck = []; deal();
};
open(view);

// guessing game: no quotes whose words give the time away, answers clearly apart
const GAME = QUOTES.filter(q => !/american male|eunucht|ultra|potiers|ninepence|photographic|smartphone|waltz|american masc|freud|bicycle|eiffel|yeah|railway|printing|telegraph|google|disco|txt|comic-book|hitler|maine|industrial nation|bicycles|dance|^nobody wants to work anymore\.$/i.test(q.q));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
let deck = [], cur, right = 0, played = 0;
function deal() {
  if (!deck.length) deck = shuffle(GAME);
  cur = deck.pop(); const picks = [cur];
  for (const q of shuffle(QUOTES)) if (picks.length < 4 && !q.when.includes(' to ') && picks.every(p => p.when !== q.when && Math.abs(p.y - q.y) >= 25)) picks.push(q);
  picks.sort((a, b) => a.y - b.y);
  $('gq').textContent = t.q[0] + loc(cur, 'before').q + t.q[1]; $('say').innerHTML = ''; $('next').hidden = true;
  if (!played) $('score').textContent = t.gi;
  $('opts').innerHTML = picks.map(p => `<button data-w="${p.when}">${loc(p, 'before').when}</button>`).join('');
}
$('opts').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const ok = b.dataset.w === cur.when, q = loc(cur, 'before'); played++; right += ok;
  for (const x of $('opts').children) { x.disabled = true; if (x.dataset.w === cur.when) x.className = 'ok'; else if (x === b) x.className = 'no'; }
  $('say').innerHTML = `<b>${ok ? t.right : t.no(q.when)}</b> ${esc(q.who)}. ${esc(q.note)}<br><br>${esc(q.more)}`;
  $('score').textContent = t.score(right, played); $('next').hidden = false; $('next').focus({preventScroll: true});
};
$('next').onclick = () => { deal(); $('opts').firstChild.focus({preventScroll: true}); };
deal();
