const $ = id => document.getElementById(id);
const all = s => [...document.querySelectorAll(s)];
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };

// Units: volume in cubic feet, money in taka.
const ITEMS = {
  home: {bed:['Bed',60], wardrobe:['Wardrobe',45], sofa:['Sofa',45], dining:['Dining set',50], fridge:['Fridge',30], washer:['Washer',18], tv:['TV',8], box:['Cartons',4]},
  office: {desk:['Desk',30], chair:['Chair',10], cabinet:['Cabinet',20], pc:['Computer',5], meeting:['Meeting table',70], box:['Cartons',4]}
};
const PRESETS = {
  home: {'1 bedroom':{bed:1,wardrobe:1,sofa:0,dining:1,fridge:1,washer:0,tv:1,box:10}, '2 bedrooms':{bed:2,wardrobe:2,sofa:1,dining:1,fridge:1,washer:1,tv:1,box:20}, '3 bedrooms':{bed:3,wardrobe:3,sofa:2,dining:1,fridge:1,washer:1,tv:2,box:30}},
  office: {'6 desks':{desk:6,chair:8,cabinet:2,pc:6,meeting:0,box:10}, '12 desks':{desk:12,chair:16,cabinet:4,pc:12,meeting:1,box:25}, '20 desks':{desk:20,chair:28,cabinet:6,pc:20,meeting:1,box:40}}
};
const DEFAULT = {home:'2 bedrooms', office:'12 desks'};
const ZONES = {
  North: ['Uttara','Pallabi','Mirpur','Bashundhara','Banani','Gulshan','Badda'],
  Central: ['Mohammadpur','Tejgaon','Rampura','Dhanmondi','Moghbazar','Khilgaon'],
  South: ['Motijheel','Old Dhaka']
};
const LEVELS = {
  truck: ['Truck only', 'Pack, carry down, load, unload and place everything yourself.'],
  crew: ['Truck and crew', 'Pack your cartons the day before. The crew carries and loads.'],
  full: ['Full shifting', 'Keep documents and valuables with you. The crew does the rest.']
};
const state = {kind:'home', preset:DEFAULT.home, goods:{}, level:'crew', custom:false, from:'Mirpur', to:'Dhanmondi', picking:'from', date:null};

const HINTS = {bed:'Single or double', wardrobe:'Two or three door', sofa:'Three seat or similar', dining:'Table and chairs', fridge:'Any size', washer:'Top or front load', tv:'With stand or bracket', box:'Added in fives', desk:'Work desk', chair:'Office chair', cabinet:'Files and storage', pc:'Monitor and CPU', meeting:'Seats six or more'};

// Extra work prices
const EXTRAS = {
  ac: ['AC unit', 'Remove and refit, per move', 2500],
  fit: ['Furniture', 'Take apart and reassemble', 1200],
  glass: ['Glass and mirrors', 'Corner guards and crating', 800],
  power: ['IPS or generator', 'Disconnect, carry, reconnect', 1500]
};
const chosenExtras = (level = state.level) => level === 'truck' ? [] : Object.keys(EXTRAS).filter(k => $('x-' + k)?.checked);

const taka = n => '৳' + (Math.round(n / 100) * 100).toLocaleString('en-IN');

function estimate(level = state.level) {
  const list = ITEMS[state.kind];
  const volume = Object.entries(state.goods).reduce((s,[k,q]) => s + q * list[k][1], 0);
  const small = volume <= 250;
  const capacity = small ? 250 : 600;
  const trips = Math.ceil(volume / capacity);
  const workers = level === 'truck' || !volume ? 0 : volume <= 250 ? 2 : volume <= 600 ? 4 : 6;
  const floors = ['from','to'].reduce((s,e) => s + ($(e + '-lift').checked ? 0 : +$(e + '-floor').value), 0);
  const parts = [];
  if (volume) {
    parts.push([`${small ? '1 ton pickup' : '3 ton covered van'} × ${trips} trip${trips > 1 ? 's' : ''}`, trips * (small ? 3500 : 6500)]);
    if (state.from !== state.to) parts.push(['Distance between areas', trips * 1000]);
    if (workers) {
      parts.push([`Crew of ${workers}`, workers * 900]);
      if (floors) parts.push([`${floors} floor${floors > 1 ? 's' : ''} without lift`, floors * 400]);
    }
    if (level === 'full') parts.push(['Packing and materials', volume * 8]);
    chosenExtras(level).forEach(k => parts.push([EXTRAS[k][0] + ' extra', EXTRAS[k][2]]));
  }
  const total = parts.reduce((s,p) => s + p[1], 0);
  return {volume, capacity, trips, small, workers, floors, parts, total, range: total ? `${taka(total * .9)} to ${taka(total * 1.15)}` : 'Add goods'};
}

const goodsLabel = () => state.preset + (state.custom ? ' (edited)' : '');
const timeLabel = v => { const [h,m] = v.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${h < 12 ? 'am' : 'pm'}`; };
const dateLabel = d => d.toLocaleDateString('en-GB', {weekday:'long', day:'numeric', month:'long', year:'numeric'});

function render() {
  const noCrew = state.level === 'truck';
  Object.keys(EXTRAS).forEach(k => { const box = $('x-' + k); if (box) box.disabled = noCrew; });
  $('extra-note').hidden = !noCrew;
  const e = estimate();
  all('.range').forEach(n => n.textContent = e.range);
  all('.slip-route').forEach(n => n.textContent = `${state.from} to ${state.to}`);
  const used = e.volume ? Math.round(e.volume / (e.capacity * e.trips) * 100) : 0;
  $('truck-name').textContent = e.volume ? (e.small ? '1 ton pickup' : '3 ton covered van') : 'Truck is empty';
  $('truck-fill').textContent = e.volume ? `${used}% of the space used` : 'Add goods';
  $('meter').style.width = used + '%';
  $('s-crew').textContent = e.workers;
  $('s-trips').textContent = e.trips;
  $('s-floors').textContent = state.level === 'truck' ? 0 : e.floors;
  const biggest = Math.max(1, ...e.parts.map(p => p[1]));
  $('parts').replaceChildren(...e.parts.map(([a,b]) => {
    const d = el('div'), bar = el('i');
    bar.style.width = Math.round(b / biggest * 100) + '%';
    d.append(el('dt', a), el('dd', taka(b)), bar);
    return d;
  }));
  $('slip-note').textContent = !e.volume ? 'Add at least one item to see a price.'
    : (e.trips > 1 ? `One truck is not enough, so ${e.trips} trips are included. ` : '') + 'The range allows for traffic and small differences on the day.';

  // Service level: prices, and what the choice means
  const totals = Object.fromEntries(Object.keys(LEVELS).map(k => [k, estimate(k).total]));
  all('[data-level]').forEach(b => b.querySelector('.lv-price').textContent = totals[b.dataset.level] ? 'about ' + taka(totals[b.dataset.level]) : 'Add goods');
  $('res-title').textContent = `${LEVELS[state.level][0]}: ${e.range}`;
  $('res-diff').textContent = !e.total ? 'Add goods to compare the prices.' : Object.keys(LEVELS).filter(k => k !== state.level).map(k => {
    const d = totals[k] - e.total;
    return `${LEVELS[k][0]} is about ${taka(Math.abs(d))} ${d > 0 ? 'more' : 'less'}`;
  }).join('. ') + '.';
  $('res-you').textContent = LEVELS[state.level][1];
  $('res-cta').textContent = `Book ${LEVELS[state.level][0].toLowerCase()}`;

  $('sum-goods').textContent = goodsLabel();
  $('sum-level').textContent = LEVELS[state.level][0];
  $('sum-extras').textContent = chosenExtras().map(k => EXTRAS[k][0]).join(', ') || 'None';
  const t = $('time').value;
  $('sum-when').textContent = state.date || t ? `${state.date ? dateLabel(state.date) : 'No date yet'}${t ? ', ' + timeLabel(t) : ''}` : 'Not chosen yet';
  if (e.volume) $('e-goods').hidden = true;
  const t2 = $('time').value;
  const message = `MoveKori estimate\n${state.from} to ${state.to}\n${goodsLabel()}, ${LEVELS[state.level][0]}\n${e.range}${state.date ? '\n' + dateLabel(state.date) : ''}${t2 ? ', ' + timeLabel(t2) : ''}`;
  all('.share').forEach(a => a.href = 'https://wa.me/?text=' + encodeURIComponent(message));
}

// Goods
function goodsList() {
  $('items').replaceChildren(...Object.entries(ITEMS[state.kind]).map(([k,[label]]) => {
    const li = el('li');
    li.innerHTML = `<span class="item"><svg width="32" height="32" aria-hidden="true"><use href="#i-${k}"/></svg><span>${label}<small>${HINTS[k]}</small></span></span><span class="step"><button type="button" aria-label="Fewer: ${label}">−</button><output aria-live="polite"></output><button type="button" aria-label="More: ${label}">+</button></span>`;
    const by = k === 'box' ? 5 : 1;
    const [less, more] = li.querySelectorAll('button'), out = li.querySelector('output');
    const sync = () => { less.disabled = !state.goods[k]; more.disabled = state.goods[k] >= 99; out.textContent = state.goods[k]; };
    const change = d => { state.goods[k] = Math.min(99, Math.max(0, state.goods[k] + d)); state.custom = true; sync(); render(); };
    less.onclick = () => change(-by);
    more.onclick = () => change(by);
    sync();
    return li;
  }));
}
function setPreset(name) {
  state.preset = name;
  state.custom = false;
  state.goods = {...PRESETS[state.kind][name]};
  all('#presets button').forEach(b => b.setAttribute('aria-pressed', b.textContent === name));
  goodsList(); render();
}
function setKind(kind) {
  state.kind = kind;
  $('presets').replaceChildren(...Object.keys(PRESETS[kind]).map(n => {
    const b = el('button', n); b.type = 'button'; b.onclick = () => setPreset(n); return b;
  }));
  setPreset(DEFAULT[kind]);
  const office = kind === 'office';
  $('hero-title').textContent = `Shift your ${office ? 'office' : 'home'} across Dhaka with one booking`;
  $('day-lead').textContent = office ? 'A typical day for a twelve desk office.' : 'A typical day for a two bedroom flat.';
  $('q-last').textContent = office ? 'Can we get a company invoice?' : 'Can you move at night or on a holiday?';
  $('a-last').textContent = office ? 'Yes. Give the company name when we call and the invoice comes with the written price.' : 'Ask for any date and time. The team confirms it with you by phone before it is booked.';
}
all('input[name=kind]').forEach(r => r.onchange = () => {
  setKind(r.value);
  setStage(current);
  $('reset-note').textContent = `Switched to ${r.value}. Goods were reset to ${state.preset}.`;
});

$('extras').append(...Object.entries(EXTRAS).map(([k,[name, what, price]]) => {
  const label = el('label'), box = el('input'), text = el('span');
  box.type = 'checkbox'; box.id = 'x-' + k; box.onchange = render;
  text.append(el('strong', name), el('small', what), el('em', '+ ' + taka(price)));
  label.append(box, text);
  return label;
}));

// Route: one picker, two ends
function showRoute() {
  ['from','to'].forEach(end => {
    $(end + '-name').textContent = state[end];
    $('end-' + end).classList.toggle('active', state.picking === end);
    document.querySelector(`[data-end=${end}]`).setAttribute('aria-pressed', state.picking === end);
  });
  $('pick-title').textContent = state.picking === 'from' ? 'Pick the area you are moving from' : 'Now pick the area you are moving to';
  all('#zones button').forEach(b => {
    const tags = ['from','to'].filter(end => state[end] === b.dataset.area);
    b.classList.toggle('chosen', tags.length > 0);
    b.replaceChildren(b.dataset.area, ...tags.map(t => el('b', t === 'from' ? 'From' : 'To')));
  });
}
$('zones').append(...Object.entries(ZONES).map(([zone, names]) => {
  const box = el('div', '', 'zone'), list = el('div');
  list.append(...names.map(name => {
    const b = el('button', name); b.type = 'button'; b.dataset.area = name;
    b.onclick = () => { state[state.picking] = name; state.picking = state.picking === 'from' ? 'to' : 'from'; showRoute(); render(); };
    return b;
  }));
  box.append(el('h4', zone), list);
  return box;
}));
all('[data-end]').forEach(b => b.onclick = () => { state.picking = b.dataset.end; showRoute(); });
all('.floor').forEach(s => s.append(...Array.from({length:11}, (_,i) => new Option(i ? `Floor ${i}` : 'Ground', i))));
$('from-floor').value = 4; $('to-floor').value = 2;
all('.end-extra select, .end-extra input').forEach(n => n.onchange = render);

// Service level: table and slip stay in step
const MATRIX = [['Covered truck and driver',1,1,1],['Loading and unloading',0,1,1],['Furniture wrapping',0,1,1],['Packing cartons and materials',0,0,1],['Placing furniture in rooms',0,0,1]];
function setLevel(level) {
  state.level = level;
  const col = Object.keys(LEVELS).indexOf(level);
  all('[data-level]').forEach((b,i) => { b.setAttribute('aria-checked', i === col); b.tabIndex = i === col ? 0 : -1; });
  all('[data-seg]').forEach(b => b.setAttribute('aria-pressed', b.dataset.seg === level));
  $('matrix').replaceChildren(...MATRIX.map(([label,...has]) => {
    const li = el('li');
    li.innerHTML = `<span>${label}</span>` + has.map((h,i) => `<span class="${i === col ? 'on ' : ''}${h ? '' : 'no'}">${h ? 'Included' : 'Not included'}</span>`).join('');
    return li;
  }));
  render();
}
all('[data-seg]').forEach(b => b.onclick = () => setLevel(b.dataset.seg));
all('[data-level]').forEach((b,i,list) => {
  b.onclick = () => setLevel(b.dataset.level);
  b.onkeydown = ev => {
    const step = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[ev.key];
    if (!step) return;
    ev.preventDefault();
    const next = list[(i + step + 3) % 3];
    setLevel(next.dataset.level); next.focus();
  };
});

// Office wording for the moving day: [title, text, your part, photo, alt]
const OFFICE = [
  ['Crew arrives','The crew lead checks desks and equipment against your list and photographs large items.','Name one person to answer questions.','team','Three movers in green uniforms beside the van'],
  ['Label and pack','Desks are taken apart and every carton and computer is labelled by team.','Ask staff to back up files and clear drawers.','pack2','Two movers in green uniforms sealing cartons and wrapping a screen'],
  ['Carry and load','Furniture goes in first and is tied down. Computers travel padded.','Walk through the empty floor once.'],
  ['Arrive at the new office','The crew lead calls when the truck turns into the street, then parks at the building.','Tell building security the truck is coming.'],
  ['Unload and set up','Desks are rebuilt and each carton goes to its team area.','Check equipment against the photos, then pay.','team','Three movers in green uniforms beside the van']
];

// Moving day: runs by itself while on screen; a time step can be picked
const STAGES = [
  ['8:00','Meet','Crew arrives','The crew lead confirms the goods against your estimate and photographs large items.','Show anything fragile or heavy.','arrive-crew','Two movers in green uniforms walking up to the gate of a residential building','50% 50%'],
  ['8:30','Pack','Wrap and pack','Beds are taken apart, glass is padded and cartons are labelled by room.','Keep documents, jewellery and medicine with you.','pack3','Two movers in green uniforms packing a bedroom','50% 45%'],
  ['11:00','Carry','Carry and load','Heavy furniture is carried down and tied in first. Cartons fill the gaps.','Walk through the empty rooms once.','carry','Three movers in green uniforms carrying a wrapped sofa to the van','45% 50%'],
  ['13:00','Arrive','Arrive at your new home','The crew lead calls when the truck turns into your street, then parks at your gate.','Tell the building guard the truck is coming.','arrive-home','The white van with a green stripe parked in front of a residential building','55% 55%'],
  ['15:00','Settle','Unload and set up','Each carton goes to its labelled room. Beds are put back together.','Check large items against the photos, then pay.','family','A family opening cartons in their new flat','50% 68%']
];
const day = $('day'), stage = day.querySelector('.stage');
let current = 0;
function setStage(i) {
  current = i;
  let [time,, title, text, you, photo, alt, pos] = STAGES[i];
  if (state.kind === 'office') { const o = OFFICE[i]; [title, text, you] = o; if (o[3]) { photo = o[3]; alt = o[4]; pos = '50% 45%'; } }
  all('#clock button').forEach((b,j) => b.setAttribute('aria-pressed', i === j));
  Object.assign($('stage-img'), {src: `assets/${photo}.jpg`, alt});
  $('stage-img').style.objectPosition = pos;
  $('stage-time').textContent = time; $('stage-title').textContent = title; $('stage-text').textContent = text; $('stage-you').textContent = you;
  stage.classList.remove('swap'); void stage.offsetWidth; stage.classList.add('swap');
}
$('clock').append(...STAGES.map(([time, short],i) => {
  const li = el('li'), b = el('button', time); b.type = 'button'; b.append(el('small', short));
  b.onclick = () => setStage(i); li.append(b); return li;
}));
// Reduced motion removes the fill animation in CSS, so the day then stays on the chosen step
$('clock').addEventListener('animationend', () => setStage((current + 1) % STAGES.length));
new IntersectionObserver(([entry]) => day.classList.toggle('offscreen', !entry.isIntersecting), {threshold: .35}).observe(day);
STAGES.forEach(s => new Image().src = `assets/${s[5]}.jpg`);
setStage(0);

// Booking: any date from tomorrow, any time
const today = new Date(); today.setHours(0,0,0,0);
let view = new Date(today.getFullYear(), today.getMonth(), 1);
function calendar() {
  const y = view.getFullYear(), m = view.getMonth();
  $('month').textContent = view.toLocaleDateString('en-GB', {month:'long', year:'numeric'});
  $('prev').disabled = y === today.getFullYear() && m === today.getMonth();
  const blanks = Array.from({length: view.getDay()}, () => el('span'));
  const days = Array.from({length: new Date(y, m + 1, 0).getDate()}, (_,i) => {
    const d = new Date(y, m, i + 1), b = el('button', String(i + 1));
    b.type = 'button'; b.disabled = d <= today;
    b.setAttribute('aria-label', dateLabel(d));
    b.setAttribute('aria-pressed', !!state.date && d.getTime() === state.date.getTime());
    b.onclick = () => { state.date = d; $('e-day').hidden = true; calendar(); render(); $('cal').querySelector('[aria-pressed=true]').focus(); };
    return b;
  });
  $('cal').replaceChildren(...blanks, ...days);
}
$('prev').onclick = () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); calendar(); };
$('next').onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); calendar(); };
$('slots').innerHTML = ['07:00','09:00','11:00','14:00','16:00','19:00'].map(v => `<label><input type="radio" name="slot" value="${v}"><span>${timeLabel(v)}</span></label>`).join('');
all('[name=slot]').forEach(r => r.onchange = () => { $('time').value = r.value; $('e-slot').hidden = true; render(); });
$('time').oninput = () => { all('[name=slot]').forEach(r => r.checked = r.value === $('time').value); if ($('time').value) $('e-slot').hidden = true; render(); };

$('form').onsubmit = ev => {
  ev.preventDefault();
  const name = $('name').value.trim(), mobile = $('mobile').value.replace(/[\s-]/g, '').replace(/^\+?88/, '');
  const checks = [
    ['day', !!state.date, $('cal').querySelector('button:enabled') || $('next')],
    ['slot', !!$('time').value, $('time')],
    ['name', !!name, $('name')],
    ['mobile', /^01\d{9}$/.test(mobile), $('mobile')],
    ['goods', !!estimate().volume, $('send')]
  ];
  checks.forEach(([k,ok,target]) => {
    $('e-' + k).hidden = ok;
    if (k === 'name' || k === 'mobile') { target.setAttribute('aria-invalid', !ok); target.setAttribute('aria-describedby', 'e-' + k); }
  });
  const bad = checks.find(c => !c[1]);
  if (bad) return bad[2].focus();
  $('send').disabled = true; $('send').textContent = 'Sending…';
  setTimeout(() => {
    $('send').disabled = false; $('send').textContent = 'Send request';
    $('form').hidden = true; $('done').hidden = false;
    const extra = chosenExtras().map(k => EXTRAS[k][0]).join(', '), note = $('special').value.trim();
    $('ref').textContent = 'MK-' + String(Date.now()).slice(-6);
    $('done-text').textContent = `${name}, your request is for ${dateLabel(state.date)} at ${timeLabel($('time').value)}: ${state.from} to ${state.to}, ${LEVELS[state.level][0].toLowerCase()}, ${estimate().range}. The team will call ${mobile} to confirm.${extra ? ' Extra work: ' + extra + '.' : ''}${note ? ' Your note: ' + note : ''}`;
    $('done').focus();
  }, 600);
};
$('again').onclick = () => { $('done').hidden = true; $('form').hidden = false; $('name').focus(); };

// Mobile price bar: shown between the first screen and the date section
const seen = new Map();
const dockWatch = new IntersectionObserver(entries => {
  entries.forEach(en => seen.set(en.target, en.isIntersecting));
  $('dock').hidden = [...seen.values()].some(Boolean);
});
[document.querySelector('.hero'), $('book'), document.querySelector('footer')].forEach(n => dockWatch.observe(n));

// Menu and unbuilt links
const menuBtn = document.querySelector('.menu-btn'), menu = $('menu');
const setMenu = open => { menu.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); };
menuBtn.onclick = () => setMenu(!menu.classList.contains('open'));
menu.addEventListener('click', ev => { if (ev.target.closest('a')) setMenu(false); });
addEventListener('keydown', ev => { if (ev.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
let toastTimer;
all('.stub').forEach(b => b.onclick = () => {
  setMenu(false);
  $('toast').textContent = `${b.textContent} is not available on this page yet.`; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, 3000);
});

setKind('home'); showRoute(); setLevel('crew'); calendar();
