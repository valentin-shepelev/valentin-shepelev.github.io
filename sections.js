// полоска разделов (главная и канал): появляется после первого экрана, подсвечивает текущий раздел
(() => {
  const bar = document.querySelector('.spy');
  const links = [...bar.querySelectorAll('a')];
  const parts = links.map(a => document.querySelector(a.getAttribute('href')));
  const line = bar.querySelector('i');
  const update = () => {
    const page = document.documentElement;
    const atEnd = scrollY + innerHeight >= page.scrollHeight - 2;
    let now = 0;
    parts.forEach((part, i) => { if (part.querySelector('.head').getBoundingClientRect().top < innerHeight * .4) now = i; });
    if (atEnd) now = parts.length - 1;
    const start = parts[0].querySelector('.head').getBoundingClientRect().top + scrollY - 80;
    bar.classList.toggle('on', scrollY >= start);
    links.forEach((a, i) => a.toggleAttribute('aria-current', i === now));
    const length = page.scrollHeight - innerHeight - start;
    line.style.transform = `scaleX(${Math.min(1, Math.max(0, (scrollY - start) / length))})`;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();
