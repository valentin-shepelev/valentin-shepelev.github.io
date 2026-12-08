/* Фон шапки канала: графики рисуются один раз и дальше плавно движутся, без смены кадров и вспышек. */
(function () {
  const canvas = document.querySelector(".banner canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BLUE = "61, 139, 255";
  const ORANGE = "255, 122, 47";
  const WHITE = "234, 241, 255";
  const rgba = (c, a) => `rgba(${c}, ${a})`;
  const ease = (p) => 1 - Math.pow(1 - Math.min(Math.max(p, 0), 1), 3);
  let w = 0, h = 0;
  // телефон: своя расстановка, графики слева и площадка справа, без наложений
  const narrow = () => w < 520;

  function resize() {
    const box = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    w = box.width;
    h = box.height;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (still) draw(20);
  }

  function grid() {
    ctx.strokeStyle = rgba(WHITE, 0.05);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = h * 0.2; y < h; y += h * 0.2) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }

  function histogram(t) {
    const count = 46, x0 = w * (narrow() ? 0.05 : 0.03), span = w * (narrow() ? 0.5 : 0.46), base = h * 0.9, step = span / count;
    for (let i = 0; i < count; i++) {
      const shape = Math.pow(i / 9, 1.6) * Math.exp(1 - Math.pow(i / 9, 1.6)) * 0.9 + 0.06;
      const breathe = 1 + 0.06 * Math.sin(t * 0.9 + i * 0.35);
      // на телефоне столбики повторяют форму кривой и стоят на одной с ней линии
      const bell = Math.exp(-Math.pow(((i + 0.5) / count - 0.5) / 0.17, 2) / 2);
      const height = h * (narrow() ? 0.64 * bell : 0.42 * shape) * breathe * ease((t - i * 0.04) / 1.6);
      ctx.fillStyle = rgba(i < (narrow() ? 30 : 14) ? BLUE : ORANGE, 0.42);
      ctx.fillRect(x0 + i * step, (narrow() ? h * 0.82 : base) - height, step * 0.65, height);
    }
  }

  function curve(t) {
    const x0 = w * (narrow() ? 0.05 : 0.2), span = w * (narrow() ? 0.5 : 0.34), base = h * (narrow() ? 0.82 : 0.72), top = h * (narrow() ? 0.72 : 0.5);
    const point = (u) => [x0 + u * span, base - top * Math.exp(-Math.pow((u - 0.5) / 0.17, 2) / 2)];
    const end = ease((t - 0.4) / 3);
    if (end <= 0) return;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const [x, y] = point((i / 120) * end);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = rgba(BLUE, 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const u = Math.min(end, 0.5 + 0.26 * Math.sin(t * 0.35));
    const [x, y] = point(u);
    ctx.strokeStyle = rgba(ORANGE, 0.55);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, base);
    ctx.stroke();
    ctx.fillStyle = rgba(ORANGE, 0.95);
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function rink(t) {
    const rw = narrow() ? w * 0.28 : Math.min(w * 0.3, h * 0.95), rh = h * 0.84;
    const x = narrow() ? w * 0.65 : w * 0.66 - rw, y = h * 0.08, r = rw * 0.24;
    const shown = ease(t / 2.5);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = rgba(WHITE, 0.24 * shown);
    ctx.beginPath();
    ctx.moveTo(x, y + rh);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.lineTo(x + rw - r, y);
    ctx.arcTo(x + rw, y, x + rw, y + r, r);
    ctx.lineTo(x + rw, y + rh);
    ctx.stroke();
    ctx.strokeStyle = rgba(ORANGE, 0.4 * shown);
    ctx.beginPath();
    ctx.moveTo(x, y + rh * 0.14);
    ctx.lineTo(x + rw, y + rh * 0.14);
    ctx.stroke();
    for (const cx of [x + rw * 0.25, x + rw * 0.75]) {
      ctx.beginPath();
      ctx.arc(cx, y + rh * 0.38, rw * 0.17, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(BLUE, 0.55 * shown);
    ctx.beginPath();
    ctx.moveTo(x, y + rh * 0.78);
    ctx.lineTo(x + rw, y + rh * 0.78);
    ctx.stroke();

    // броски: каждая точка медленно появляется и так же медленно гаснет
    for (let i = 0; i < 34; i++) {
      const a = (i * 0.618034) % 1, b = (i * 0.754878) % 1;
      const px = x + rw * (0.5 + (a - 0.5) * (0.35 + 0.55 * b));
      const py = y + rh * (0.17 + 0.55 * b);
      const fade = still ? 1 : Math.max(0, Math.sin((t / 14 + a) * Math.PI * 2) * 0.6 + 0.5);
      ctx.fillStyle = rgba(i % 5 ? BLUE : ORANGE, 0.7 * Math.min(fade, 1) * ease((t - i * 0.08) / 1.2));
      ctx.beginPath();
      ctx.arc(px, py, (2.5 + 3 * (1 - b)) * (narrow() ? 0.7 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    grid();
    histogram(t);
    curve(t);
    rink(t);
  }

  new ResizeObserver(resize).observe(canvas);
  resize();
  if (!still) {
    let started = null;
    requestAnimationFrame(function frame(now) {
      if (started === null) started = now;
      draw((now - started) / 1000);
      requestAnimationFrame(frame);
    });
  }
})();
