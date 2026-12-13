import { constellation } from './sky.js';
import { esc, loadProfile, validate, draftKey } from './model.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const paths = {
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  play: '<path fill="currentColor" stroke-linejoin="round" d="M6 3.7V20.3L20 12Z"/>',
  pause: '<path stroke-width="4" d="M8 5V19M16 5V19"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  linkedin:
    '<rect x="3" y="3" width="18" height="18" rx="3" stroke-width="1.9"/><path d="M7.5 10.6V17M11.5 10.6V17M11.5 13.6c0-4.1 5-4.2 5-.5V17" stroke-width="2"/><circle cx="7.5" cy="7.3" r=".57" fill="currentColor"/>',
  github:
    '<path fill="currentColor" stroke="none" d="M12 .85A11.22 11.22 0 0 0 8.45 22.71c.56.11.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.24-1.65-1.24-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.63 1.23 3.27.94.1-.73.39-1.23.71-1.51-2.49-.28-5.11-1.25-5.11-5.55 0-1.23.44-2.24 1.15-3.02-.11-.29-.5-1.44.11-2.98 0 0 .94-.3 3.09 1.15a10.7 10.7 0 0 1 5.62 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.22 2.69.11 2.98.72.78 1.15 1.79 1.15 3.02 0 4.31-2.63 5.26-5.13 5.54.4.35.76 1.03.76 2.08v3.11c0 .3.2.65.77.54A11.22 11.22 0 0 0 12 .85Z"/>',
  mail: '<rect x="2.25" y="4.5" width="19.5" height="15" rx="2.8"/><path d="m3 6.5 8 6a1.7 1.7 0 0 0 2 0l8-6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H6a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2"/>',
  menu: '<path d="M4 8h16M4 16h16"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
};
const icon = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[name] + '</svg>';
all('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
let timeout;
function notify(message) {
  clearTimeout(timeout);
  $('.toast').textContent = message;
  timeout = setTimeout(() => ($('.toast').textContent = ''), 3800);
}

function background() {
  for (let i = 0; i < 46; i++) {
    const star = document.createElement('i');
    star.style.cssText =
      'left:' +
      Math.random() * 100 +
      '%;top:' +
      Math.random() * 37 +
      '%;animation-delay:-' +
      Math.random() * 6 +
      's;animation-duration:' +
      (1.5 + Math.random() * 3) +
      's';
    $('.sky').append(star);
  }
  const time = new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    hour: '2-digit',
    minute: '2-digit',
  });
  const tick = () => ($('#clock').textContent = time.format(new Date()));
  tick();
  setInterval(tick, 15000);
  let sound;
  $('#audio').onclick = async (e) => {
    const button = e.currentTarget;
    try {
      sound ??= (await import('./sound.js')).ambience();
      const enabled = await sound.toggle();
      button.setAttribute('aria-pressed', enabled);
      button.title = enabled ? 'Ortam sesini kapat' : 'Ortam sesini aç';
    } catch {
      notify('Tarayıcı ortam sesini açamadı.');
    }
  };
}

function navigation() {
  const menu = $('#menu');
  function expand(open) {
    menu.setAttribute('aria-expanded', open);
    $('#nav').classList.toggle('open', open);
    menu.innerHTML = icon(open ? 'close' : 'menu');
  }
  menu.onclick = () => expand(menu.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && $('#nav').classList.contains('open')) expand(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
      expand(false);
      menu.focus();
    }
  });
}

function timeline({ profile, chapters }) {
  const end = chapters.length;
  const hero = $('.hero'),
    play = $('#play'),
    rail = $('#timeline');
  let current = end,
    playing = false,
    timer,
    deadline = 0,
    remaining = 0;
  const stops = [...chapters.map((c) => c.year), 'Bugün'];
  const [first, ...rest] = profile.name.trim().split(/\s+/);
  rail.innerHTML = stops
    .map(
      (s, i) =>
        '<button type="button" class="stop" aria-label="' +
        esc(s + (i === end ? '' : ', ' + chapters[i].title)) +
        '"><i></i>' +
        esc(s) +
        '</button>',
    )
    .join('');
  const buttons = all('.stop');
  const intro =
    '<div class="eyebrow">Merhaba, ben</div><h1>' +
    esc(first) +
    '<br>' +
    esc(rest.join(' ')) +
    '<span class="accent">.</span></h1><p class="roles">' +
    esc(profile.title) +
    ' <b>&amp;</b> ' +
    esc(profile.role) +
    '</p>';
  const scene = $('#scene');
  function windowStops() {
    const capacity = Math.max(3, Math.floor(rail.clientWidth / (innerWidth <= 760 ? 44 : 62)) + 1);
    const start = Math.max(0, Math.min(current - Math.floor(capacity / 2), stops.length - capacity));
    buttons.forEach((b, i) => (b.hidden = i < start || i >= start + capacity));
  }
  function setPlaying(active, pause = false) {
    if (pause && playing) remaining = Math.max(1, deadline - performance.now());
    clearTimeout(timer);
    playing = active;
    rail.querySelector('.progress')?.remove();
    play.innerHTML =
      icon(active ? 'pause' : 'play') +
      (active ? 'Duraklat' : current === end ? 'Hikâyemi oynat' : 'Devam et');
  }
  function show(index, autoplay = false, animate = true) {
    if (index !== current || !autoplay) remaining = 0;
    current = (index + stops.length) % stops.length;
    const c = chapters[current];
    setPlaying(autoplay && !!c);
    hero.classList.toggle('past', !!c);
    hero.querySelector('.constellation')?.remove();
    if (c) $('.sky').insertAdjacentHTML('beforeend', constellation(c.year));
    hero.style.setProperty(
      '--tone',
      'hue-rotate(' +
        Math.round(-14 + (current / end) * 26) +
        'deg) saturate(' +
        (0.56 + (current / end) * 0.45) +
        ')',
    );
    scene.innerHTML = c
      ? '<div class="eyebrow">' +
        esc(c.year) +
        '</div><h1>' +
        esc(c.title) +
        '<span class="accent">.</span></h1><p class="roles">' +
        esc(c.label) +
        '</p><p class="narration">' +
        esc(c.text) +
        '</p>'
      : intro;
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      scene.animate(
        [
          { opacity: 0.15, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 410, easing: 'ease-out' },
      );
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', current === i));
    windowStops();
    if (playing) {
      const duration = Math.max(8500, c.text.split(/\s+/).length * 355);
      buttons[current].insertAdjacentHTML(
        'beforeend',
        '<svg class="progress" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" pathLength="1"/></svg>',
      );
      const delay = remaining || duration;
      remaining = 0;
      buttons[current].style.setProperty('--duration', duration + 'ms');
      buttons[current].querySelector('.progress circle').style.animationDelay = delay - duration + 'ms';
      deadline = performance.now() + delay;
      timer = setTimeout(() => show(current + 1, true), delay);
    }
  }
  play.onclick = () =>
    playing ? setPlaying(false, true) : show(current === end ? 0 : current, true, current === end);
  $('#prev').onclick = () => show(current - 1);
  $('#next').onclick = () => show(current + 1);
  buttons.forEach((b, i) => (b.onclick = () => show(i)));
  hero.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    show(current + (e.key === 'ArrowLeft' ? -1 : 1));
    if (rail.contains(e.target)) buttons[current].focus({ preventScroll: true });
  });
  let start;
  $('.stage').addEventListener('touchstart', (e) => (start = e.touches[0]), { passive: true });
  $('.stage').addEventListener(
    'touchend',
    (e) => {
      const to = e.changedTouches[0];
      if (!start || !to) return;
      const dx = start.clientX - to.clientX;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(start.clientY - to.clientY))
        show(current + Math.sign(dx));
      start = null;
    },
    { passive: true },
  );
  all('a[href="#giris"]').forEach((a) => a.addEventListener('click', () => show(end)));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setPlaying(false, true);
  });
  new IntersectionObserver(([entry]) => {
    hero.classList.toggle('offscreen', !entry.isIntersecting);
    if (!entry.isIntersecting) setPlaying(false, true);
  }).observe(hero);
  new ResizeObserver(windowStops).observe(rail);
  show(end, false, false);
}

function resume(data) {
  $('#about').innerHTML = '<p>' + esc(data.profile.intro) + '</p><p>' + esc(data.profile.focus) + '</p>';
  const tabs = all('#tabs button'),
    panel = $('#records');
  function tab(button) {
    for (const b of tabs) {
      b.setAttribute('aria-selected', button === b);
      b.setAttribute('aria-controls', 'records');
      b.tabIndex = button === b ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby', button.id);
    panel.innerHTML = data[button.dataset.key]
      .map(
        (r) =>
          '<article class="entry">' +
          (r.place
            ? '<div><strong>' + esc(r.place) + '</strong><small>' + esc(r.period) + '</small></div>'
            : '') +
          '<h3>' +
          esc(r.title) +
          '</h3>' +
          (r.text || r.items ? '<p>' + esc(r.text || r.items) + '</p>' : '') +
          '</article>',
      )
      .join('');
  }
  tabs.forEach((b, i) => {
    b.onclick = () => tab(b);
    b.onkeydown = (e) => {
      const index = { ArrowLeft: i + tabs.length - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[
        e.key
      ];
      if (index === undefined) return;
      e.preventDefault();
      const next = tabs[index % tabs.length];
      tab(next);
      next.focus();
    };
  });
  function route() {
    const active = tabs.find((b) => '#' + b.id === location.hash);
    if (active) {
      tab(active);
      $('#hakkimda').scrollIntoView({ behavior: 'instant' });
    } else if (['#projeler', '#iletisim', '#hakkimda'].includes(location.hash))
      $(location.hash).scrollIntoView({ behavior: 'instant' });
  }
  tab(tabs[0]);
  route();
  window.addEventListener('hashchange', () => {
    if (tabs.some((b) => '#' + b.id === location.hash)) route();
  });
}

function projects(items) {
  const art = (p) =>
    '<div class="art ' +
    p.image +
    '"><img loading="lazy" alt="" src="assets/' +
    (p.image === 'code' ? 'ankara-small' : 'projects') +
    '.webp"></div>';
  const title = (p, i) =>
    '<button data-project="' + i + '" aria-haspopup="dialog">' + esc(p.title) + icon('plus') + '</button>';
  $('#featured').innerHTML = items
    .slice(0, 3)
    .map(
      (p, i) =>
        '<article class="card">' +
        art(p) +
        '<span class="kicker">' +
        esc(p.category) +
        '</span>' +
        title(p, i) +
        '<p>' +
        esc(p.summary) +
        '</p></article>',
    )
    .join('');
  $('#more').hidden = items.length <= 3;
  $('#count').textContent = String(items.length - 3);
  $('#archive').innerHTML = items
    .slice(3)
    .map(
      (p, i) =>
        '<button class="archive-item" data-project="' +
        (i + 3) +
        '" aria-haspopup="dialog">' +
        esc(p.title) +
        '<span>' +
        esc(p.category) +
        '</span>' +
        icon('plus') +
        '</button>',
    )
    .join('');
  const modal = $('#project');
  modal.querySelector('.close').onclick = () => modal.close();
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
  all('[data-project]').forEach(
    (b) =>
      (b.onclick = () => {
        const p = items[b.dataset.project];
        const link = !p.link
          ? ''
          : '<a class="pill warm" target="_blank" rel="noopener noreferrer" href="' +
            esc(p.link) +
            '">' +
            (new URL(p.link).hostname === 'github.com' ? 'GitHub’da incele' : 'Siteyi ziyaret et') +
            '</a>';
        $('#project-content').innerHTML =
          art(p) +
          '<div class="dialog-copy"><div class="kicker">' +
          esc(p.category) +
          '</div><h2 id="project-title">' +
          esc(p.title) +
          '</h2><p>' +
          esc(p.detail) +
          '</p><div class="tags">' +
          p.tags
            .split(',')
            .map((t) => '<span>' + esc(t.trim()) + '</span>')
            .join('') +
          '</div>' +
          link +
          '</div>';
        modal.showModal();
        modal.scrollTop = 0;
      }),
  );
}

function contact(p) {
  $('#city').textContent = p.location;
  $('#copyright').textContent = '© ' + new Date().getFullYear() + ' ' + p.name;
  $('#contact-copy').textContent = p.contact;
  const email = $('#email');
  email.textContent = p.email;
  email.href = 'mailto:' + p.email;
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(p.email);
      notify('E-posta adresi kopyalandı.');
    } catch {
      notify('Kopyalamak için adresi seçebilirsin.');
    }
  };
  all('.socials').forEach((el) => {
    el.innerHTML = [
      ['github', 'GitHub', p.github],
      ['linkedin', 'LinkedIn', p.linkedin],
      ['mail', 'E-posta', email.href],
    ]
      .map(
        ([name, label, url]) =>
          '<a href="' +
          esc(url) +
          '" aria-label="' +
          label +
          '" title="' +
          label +
          '" ' +
          (name === 'mail' ? '' : 'target="_blank" rel="noopener noreferrer"') +
          '>' +
          icon(name) +
          '</a>',
      )
      .join('');
  });
}

async function main() {
  const isDraft = new URLSearchParams(location.search).has('taslak');
  const data = isDraft ? validate(JSON.parse(localStorage.getItem(draftKey))?.data) : await loadProfile();
  if (isDraft) notify('Bu cihazdaki taslağı görüntülüyorsun.');
  document.title = data.profile.name + ' · ' + data.profile.title;
  document.querySelector('meta[name=description]').content = data.profile.focus;
  background();
  navigation();
  timeline(data);
  contact(data.profile);
  projects(data.projects);
  resume(data);
  all('[data-cv]').forEach(
    (button) =>
      (button.onclick = async () => {
        all('[data-cv]').forEach((b) => (b.disabled = true));
        try {
          const { download } = await import('./cv.js');
          await download(data);
        } catch (err) {
          console.error(err);
          notify('PDF oluşturulamadı. Bağlantını kontrol edip tekrar dene.');
        } finally {
          all('[data-cv]').forEach((b) => (b.disabled = false));
        }
      }),
  );
}
main().catch((error) => {
  console.error(error);
  $('#scene').insertAdjacentHTML(
    'beforeend',
    '<p>İçerik yüklenemedi. <a class="accent" href="./">Tekrar dene</a></p>',
  );
});
