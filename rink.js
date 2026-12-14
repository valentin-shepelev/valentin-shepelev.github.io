/* Площадка под углом: клик по льду показывает, сколько бросков было из этого места и сколько зашло. */
(function () {
const NS = 'http://www.w3.org/2000/svg';
const BLUE = '#3d8bff', WHITE = '#eaf1ff', ORANGE = '#ff7a2f', RED = '#ff5a5f';
const TILT = 50 * Math.PI / 180, YAW = -6 * Math.PI / 180, DIST = 320, W = 720;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const svg = document.getElementById('rk-svg'), card = document.getElementById('rk-card');

/* ---------- проекция ---------- */
function raw(x, y, z = 0) {
  const rx = x * Math.cos(YAW) - y * Math.sin(YAW), ry = x * Math.sin(YAW) + y * Math.cos(YAW);
  const depth = DIST + ry * Math.sin(TILT) - z * Math.cos(TILT);
  return [rx / depth, -(ry * Math.cos(TILT) + z * Math.sin(TILT)) / depth];
}
function arc(cx, cy, r, a0 = 0, a1 = 360, n = 48) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}
const edge = [[72, 14.5, 0], [-72, 14.5, 90], [-72, -14.5, 180], [72, -14.5, 270]]
  .flatMap(([cx, cy, a]) => arc(cx, cy, 28, a, a + 90, 18));
const projected = edge.flatMap(([x, y]) => [raw(x, y, 5), raw(x, y, -5)]);
const us = projected.map(p => p[0]), vs = projected.map(p => p[1]);
const SCALE = (W - 16) / (Math.max(...us) - Math.min(...us));
const OX = 8 - Math.min(...us) * SCALE, OY = 6 - Math.min(...vs) * SCALE;
const H = Math.ceil((Math.max(...vs) - Math.min(...vs)) * SCALE + 18);
svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
const P = (x, y, z = 0) => { const [u, v] = raw(x, y, z); return [OX + u * SCALE, OY + v * SCALE]; };
function unproject(X, Y) {
  const u = (X - OX) / SCALE, v = (Y - OY) / SCALE;
  const ry = -v * DIST / (Math.cos(TILT) + v * Math.sin(TILT)), rx = u * (DIST + ry * Math.sin(TILT));
  return [rx * Math.cos(YAW) + ry * Math.sin(YAW), -rx * Math.sin(YAW) + ry * Math.cos(YAW)];
}

/* ---------- рисование ---------- */
function el(parent, name, attrs = {}) {
  const e = parent.appendChild(document.createElementNS(NS, name));
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}
const path = (pts, z = 0, close = false) =>
  'M' + pts.map(([x, y]) => P(x, y, z).map(n => n.toFixed(1)).join(' ')).join(' L') + (close ? ' Z' : '');
const line = (parent, pts, color, width, op = 1, fill = 'none', close = false, z = 0) =>
  el(parent, 'path', { d: path(pts, z, close), fill, stroke: color, 'stroke-width': width, opacity: op });
const fill = (parent, pts, color, op = 1) => el(parent, 'path', { d: path(pts, 0, true), fill: color, opacity: op });
const strip = (x, half) => [[x - half, -42.5], [x + half, -42.5], [x + half, 42.5], [x - half, 42.5]];

const defs = el(svg, 'defs');
defs.innerHTML = `
  <radialGradient id="rk-ice" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#1b315f"/><stop offset="1" stop-color="#0a1128"/></radialGradient>
  <linearGradient id="rk-shine" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".07"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <clipPath id="rk-clip"><path d="${path(edge, 0, true)}"/></clipPath>
  <filter id="rk-soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="13"/></filter>`;

el(svg, 'path', { d: path(edge, -10, true), fill: BLUE, opacity: .35, filter: 'url(#rk-soft)' });
const far = el(svg, 'g'), slab = el(svg, 'g');
fill(svg, edge, 'url(#rk-ice)');
const ice = el(svg, 'g', { 'clip-path': 'url(#rk-clip)' });
const near = el(svg, 'g');

/* толщина льда и стекло: дальние панели за льдом, ближние перед ним */
edge.map((a, i) => [a, edge[(i + 1) % edge.length]])
  .sort((p, q) => (q[0][1] + q[1][1]) - (p[0][1] + p[1][1]))
  .forEach(([a, b]) => {
    const front = (a[1] + b[1]) / 2 < 0;
    const quad = (g, z0, z1, color, op) => el(g, 'polygon', {
      points: [P(...a, z0), P(...b, z0), P(...b, z1), P(...a, z1)].join(' '),
      fill: color, 'fill-opacity': op, stroke: color, 'stroke-opacity': op, 'stroke-width': .5
    });
    if (front) { quad(slab, -5, 0, '#1d3566', 1); quad(near, 0, 5, '#8fb6ff', .07); }
    else quad(far, 0, 5, '#2b4a86', .7);
  });
/* стойки стекла */
for (let i = 0; i < edge.length; i += 4) {
  const [x, y] = edge[i];
  line(y < 0 ? near : far, [[x, y]], '#8fb6ff', 1).setAttribute('d', `M${P(x, y, 0)} L${P(x, y, 5)}`);
}
line(near, edge, '#c6d2ec', 1.6, .8, 'none', true, 5);
line(near, edge, '#c6d2ec', 1, .5, 'none', true, 0);

/* разметка */
fill(ice, strip(0, .7), RED, .8);
[-25, 25].forEach(x => fill(ice, strip(x, .9), BLUE, .95));
[-89, 89].forEach(x => line(ice, [[x, -36.5], [x, 36.5]], RED, 1.4, .85));
line(ice, arc(0, 0, 15), BLUE, 1.8);
line(ice, arc(0, -42.5, 10, 0, 180), RED, 1.3, .8);
[-1, 1].forEach(s => {
  const gx = 89 * s;
  line(ice, s > 0 ? arc(gx, 0, 6, 90, 270) : arc(gx, 0, 6, -90, 90), RED, 1.4, 1, 'rgba(61,139,255,.4)', true);
  [-1, 1].forEach(t => line(ice, [[gx, 11 * t], [100 * s, 14 * t]], RED, 1.1, .7));
  [-22, 22].forEach(fy => {
    line(ice, arc(69 * s, fy, 15), RED, 1.4, .9);
    fill(ice, arc(69 * s, fy, 1.3), RED);
    [-2.8, 2.8].forEach(dx => [-1, 1].forEach(t => line(ice, [[69 * s + dx, fy + 15 * t], [69 * s + dx, fy + 17 * t]], RED, 1.4, .9)));
    [-1, 1].forEach(a => [-1, 1].forEach(b => line(ice, [[69 * s + 2 * a, fy + 4 * b], [69 * s + 2 * a, fy + .9 * b], [69 * s + 5 * a, fy + .9 * b]], RED, 1, .8)));
    fill(ice, arc(20 * s, fy, 1), RED, .8);
  });
});
fill(ice, arc(0, 0, 1), BLUE);
/* логотип канала в центре льда: лежит в плоскости площадки */
const [lx, ly] = P(0, 0), lw = P(10, 0)[0] - P(-10, 0)[0];
el(ice, 'image', { href: 'img/vs_logo.png', x: lx - lw / 2, y: ly - lw / 2, width: lw, height: lw, opacity: .9,
  transform: `translate(0 ${ly}) scale(1 ${Math.cos(TILT).toFixed(3)}) translate(0 ${-ly})` });

/* броски последнего сезона, проступают волнами от ворот */
const appear = [];
const waves = Array.from({ length: 16 }, (_, i) => {
  const g = el(ice, 'g');
  if (!still) appear.push(() => g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 200 + i * 80, fill: 'backwards' }));
  return g;
});
RINK_DATA.dots.forEach(([x, y, goal], i) => {
  const jx = x + ((i * 7919) % 101) / 101 - .5, jy = y + ((i * 3571) % 103) / 103 - .5;
  const [X, Y] = P(jx, jy), k = DIST / (DIST + jy * Math.sin(TILT)), r = (goal ? 1.8 : 1.05) * k;
  const wave = Math.min(15, Math.floor(Math.hypot(Math.abs(jx) - 89, jy) / 5));
  el(waves[wave], 'ellipse', { cx: X.toFixed(1), cy: Y.toFixed(1), rx: r.toFixed(2), ry: (r * .75).toFixed(2),
    fill: goal ? ORANGE : '#8fbaff', opacity: goal ? .9 : .42 });
});
fill(ice, edge, 'url(#rk-shine)').style.pointerEvents = 'none';

new IntersectionObserver(([entry], watch) => {
  if (entry.isIntersecting) { appear.forEach(start => start()); watch.disconnect(); }
}, { threshold: .15 }).observe(svg);

/* ворота с сеткой */
[-1, 1].forEach(s => {
  const x0 = 89 * s, x1 = 92.5 * s, g = el(svg, 'g', { stroke: RED, 'stroke-width': 1.5, fill: 'none' });
  const seg = (a, b, w = 1.5) => el(g, 'path', { d: `M${P(...a)} L${P(...b)}`, 'stroke-width': w });
  seg([x0, -3, 0], [x0, -3, 4]); seg([x0, 3, 0], [x0, 3, 4]); seg([x0, -3, 4], [x0, 3, 4]);
  seg([x0, -3, 4], [x1, -2.4, 2.5]); seg([x0, 3, 4], [x1, 2.4, 2.5]);
  seg([x1, -2.4, 2.5], [x1, 2.4, 2.5]); seg([x1, -2.4, 0], [x1, -2.4, 2.5]); seg([x1, 2.4, 0], [x1, 2.4, 2.5]);
  for (let t = -2; t <= 2; t++) seg([x0, t * 1.2, 4], [x1, t, 2.5], .5);
});

/* ---------- выбор места ---------- */
const R = 6;                                   // радиус места, футы
const sum = test => RINK_DATA.cells.reduce((a, [x, y, n, g]) => test(x, y) ? [a[0] + n, a[1] + g] : a, [0, 0]);
const [ALL, ALLG] = sum(() => true);
const average = (100 * ALLG / ALL).toFixed(1);

const mark = el(svg, 'g');                     // кружок на льду, шайбы и линия к карточке
const hover = el(svg, 'path', { fill: 'none', stroke: WHITE, 'stroke-width': 1, 'stroke-dasharray': '3 4', opacity: 0 });
const area = el(mark, 'path', { fill: 'rgba(234,241,255,.12)', stroke: WHITE, 'stroke-width': 1.8 });
const ring = el(mark, 'path', { fill: 'none', stroke: WHITE, 'stroke-width': 1.2, class: 'rk-ring' });
const pucks = el(mark, 'g');
const beam = el(mark, 'path', { id: 'rk-beam', fill: 'none', stroke: WHITE, 'stroke-width': 1.6, pathLength: 1 });
const hit = el(svg, 'path', { id: 'rk-hit', d: path(edge, 0, true), fill: 'transparent' });

function placeName(ax, ay) {                   // ax, ay в координатах атаки: чужие ворота справа
  const d = Math.hypot(ax - 89, ay);
  if (ax > 89) return 'From behind the net';
  if (ax < -25) return 'From their own end';
  if (ax < 25) return 'From the neutral zone';
  if (d <= 11) return 'Right in front of the net';
  if (Math.hypot(ax - 69, Math.abs(ay) - 22) <= 15) return 'From the faceoff circle';
  if (ax < 40) return 'From the blue line';
  if (ax >= 80) return 'From a sharp angle';
  // по центру между кругами это слот, дальше от ворот верхний слот; крыло только сбоку
  if (ax >= 54 && Math.abs(ay) <= 12) return 'From the slot';
  if (ax < 54 && Math.abs(ay) <= 15) return 'From the high slot';
  return 'From the wing';
}

let flying = [], timers = [];
function shoot(x, y, side, share) {
  flying.forEach(a => a.cancel()); timers.forEach(clearTimeout); timers = [];
  pucks.replaceChildren();
  if (still) return;
  const TOTAL = 20, scored = Math.round(share * TOTAL);
  // голы равномерно среди двадцати бросков
  for (let i = 0; i < TOTAL; i++) {
    const goal = Math.floor((i + 1) * scored / TOTAL) > Math.floor(i * scored / TOTAL);
    timers.push(setTimeout(() => {
      const miss = (i % 2 ? 1 : -1) * (5 + (i * 7) % 6);
      const [x1, y1] = P(x, y), [x2, y2] = P((goal ? 90.5 : 96) * side, goal ? ((i * 3) % 5) - 2 : miss, goal ? 1.5 : 0);
      const puck = el(pucks, 'line', { stroke: goal ? ORANGE : '#9fc0ff', 'stroke-width': goal ? 3 : 1.6, 'stroke-linecap': 'round' });
      let t0;
      const step = t => {
        if (!puck.isConnected) return;
        t0 ??= t; const k = (t - t0) / 520;
        const at = q => { const e = Math.max(0, Math.min(1, q)); return [x1 + (x2 - x1) * e, y1 + (y2 - y1) * e]; };
        const [hx, hy] = at(k), [tx, ty] = at(k - .35);
        puck.setAttribute('x1', tx); puck.setAttribute('y1', ty); puck.setAttribute('x2', hx); puck.setAttribute('y2', hy);
        if (k < 1.35) return requestAnimationFrame(step);
        puck.remove();
        if (goal) {                            // вспышка в воротах
          const [gx, gy] = P(89 * side, 0, 2);
          const flash = el(pucks, 'circle', { cx: gx, cy: gy, r: 4, fill: ORANGE });
          flash.animate([{ r: '4px', opacity: .9 }, { r: '18px', opacity: 0 }], { duration: 450 }).onfinish = () => flash.remove();
        }
      };
      requestAnimationFrame(step);
    }, 450 + i * 110));
  }
}

function select(x, y) {
  x = Math.max(-97, Math.min(97, x)); y = Math.max(-40, Math.min(40, y));
  // место считается как атака на ближние к нему ворота, оба конца площадки вместе
  const side = x >= 0 ? 1 : -1, ax = x * side, ay = y * side;
  const [n, g] = sum((cx, cy) => (cx - ax) ** 2 + (cy - ay) ** 2 <= R * R);
  const enough = n >= 200, share = n ? g / n : 0;

  area.setAttribute('d', path(arc(x, y, R), 0, true));
  ring.setAttribute('d', path(arc(x, y, R), 0, true));
  const [X, Y] = P(x, y);

  // карточка встаёт над точкой, но не выходит за края
  const stage = card.parentElement.clientWidth, k = stage / W;
  const cw = card.offsetWidth, left = Math.max(0, Math.min(stage - cw, X * k - cw / 2));
  card.style.left = left + 'px';
  const top = (left + cw / 2) / k;
  beam.setAttribute('d', `M${X} ${Y} L${X} ${Math.max(8, Y - 34)} L${top} 8 L${top} -4`);
  beam.classList.remove('go'); void beam.getBoundingClientRect(); beam.classList.add('go');

  card.innerHTML = `<p class="rk-where">${placeName(ax, ay)}</p>
    <p class="rk-big">${enough ? (100 * share).toFixed(1) + '%' : n.toLocaleString('en-US')}</p>
    <p class="rk-what">${enough
      ? `of shots go in. ${g.toLocaleString('en-US')} goals on ${n.toLocaleString('en-US')} shots.`
      : 'shots from here, too few to judge.'}</p>`;
  shoot(x, y, side, enough ? share : 0);
}

/* ---------- управление ---------- */
const SPOTS = [['Net front', 83, 0], ['Slot', 71, 0], ['Faceoff circle', 68, 22], ['Blue line', 34, -8], ['Neutral zone', 6, 14]];
const buttons = SPOTS.map(([name, x, y]) => {
  const b = document.getElementById('rk-spots').appendChild(document.createElement('button'));
  b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', 'false');
  b.onclick = () => { stopDemo(); press(b); select(x, y); };
  return b;
});
const press = on => buttons.forEach(b => b.setAttribute('aria-pressed', String(b === on)));

document.getElementById('rk-hint').textContent =
  `Click anywhere on the ice. Regular season shots, ${RINK_DATA.from.slice(0, 4)} to today, without empty nets and blocked shots. League average: ${average}%.`;

function at(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return unproject(p.x, p.y);
}
hit.addEventListener('pointermove', e => { const [x, y] = at(e); hover.setAttribute('d', path(arc(x, y, R), 0, true)); hover.setAttribute('opacity', .7); });
hit.addEventListener('pointerleave', () => hover.setAttribute('opacity', 0));
hit.addEventListener('click', e => { stopDemo(); press(null); select(...at(e)); });
svg.appendChild(hit);

/* пока никто не нажал, места меняются сами */
let demo, turn = 0;
const next = () => { const i = turn++ % 4; press(buttons[i]); select(SPOTS[i][1] * (i % 2 ? -1 : 1), SPOTS[i][2] * (i % 2 ? -1 : 1)); };
const stopDemo = () => { stopped = true; clearInterval(demo); };
let seen = false, stopped = false;
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }, { threshold: .4 }).observe(svg);
const run = () => {
  if (!seen) return setTimeout(run, 300);
  if (stopped) return;
  next();
  if (!still) demo = setInterval(() => !document.hidden && seen && next(), 5000);
};
setTimeout(run, still ? 0 : 1500);
})();
