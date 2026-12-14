import { recordPhoto } from './model.js';
import { mountScope } from './instrument.js';
import { mountDemo } from './samples.js';
import { portfolio } from './portfolio.js';
import { esc, loadProfile, validate, draftKey, viewFor, trackIndex } from './model.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const paths = {
  globe:
    '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2 12h20M4 6.5q8 3 16 0M4 17.5q8-3 16 0"/>',
  play: '<path fill="currentColor" stroke-linejoin="round" d="M6 3.7V20.3L20 12Z"/>',
  pause: '<path stroke-width="4" d="M8 5V19M16 5V19"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  prev: '<path fill="currentColor" d="m19 5-11 7 11 7Z"/><path stroke-width="2.6" d="M5 5v14"/>',
  next: '<path fill="currentColor" d="m5 5 11 7-11 7Z"/><path stroke-width="2.6" d="M19 5v14"/>',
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
  const time = new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const tick = () => ($('#clock').textContent = time.format(new Date()));
  tick();
  setInterval(tick, 1000);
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
    if (!e.composedPath().includes(menu) && $('#nav').classList.contains('open')) expand(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
      expand(false);
      menu.focus();
    }
  });
}

function openInfo(title, html) {
  const dialog = $('#info');
  $('#details').innerHTML = '<h2 id="dialog-title">' + esc(title) + '</h2>' + html;
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  dialog.showModal();
  dialog.scrollTop = 0;
}

function timeline({ profile, chapters }) {
  const end = chapters.length,
    buttons = [],
    labels = [...chapters.map((c) => c.year), 'Bugün'];
  const rail = $('#rail'),
    scale = $('.scale'),
    play = $('#play'),
    scene = $('#scene');
  let current = end,
    playing = false,
    timer,
    deadline = 0,
    remainder = 0,
    offset = 0,
    span = end;
  const [first, ...last] = profile.name.trim().split(/\s+/);
  const intro = '<h1>' + esc(first) + '<br>' + esc(last.join(' ')) + '</h1><p>' + esc(profile.lead) + '</p>';
  function pause() {
    if (playing) remainder = Math.max(1, deadline - performance.now());
    clearTimeout(timer);
    playing = false;
    play.innerHTML = icon('play');
    play.title = current === end ? 'Zaman çizelgesini oynat' : 'Devam et';
    play.setAttribute('aria-label', play.title);
  }
  function layout() {
    const capacity = Math.max(2, Math.floor(scale.clientWidth / (innerWidth < 760 ? 43 : 65)));
    span = Math.min(end, capacity);
    offset = Math.max(0, Math.min(current - Math.round(span / 2), end - span));
    buttons.forEach((b, i) => {
      b.hidden = i < offset || i > offset + span;
      b.setAttribute('aria-pressed', i === current);
    });
    scale.style.setProperty('--at', ((current - offset) / span) * 100 + '%');
    const marks = span * Math.max(1, Math.round(scale.clientWidth / span / 40));
    scale.style.setProperty('--major', marks);
    scale.style.setProperty('--fine', marks * 5);
  }
  function show(i, auto = false) {
    const next = (i + end + 1) % (end + 1);
    const resume = auto && next === current;
    pause();
    if (!resume) remainder = 0;
    current = next;
    const chapter = chapters[current];
    $('.cover').classList.toggle('past', !!chapter);
    scene.innerHTML = chapter
      ? '<div class="marker"><b>' +
        esc(chapter.year) +
        '</b>' +
        esc(chapter.label) +
        '</div><h1>' +
        esc(chapter.title) +
        '</h1><p>' +
        esc(chapter.text) +
        '</p>' + recordPhoto(chapter) + '<button id="today">Bugüne dön</button>'
      : intro;
    if (chapter)
      $('#today').onclick = () => {
        show(end);
        play.focus({ preventScroll: true });
      };
    if (!resume && !drag && !matchMedia('(prefers-reduced-motion:reduce)').matches)
      scene.animate(
        [
          { opacity: 0.4, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 240, easing: 'ease-out' },
      );
    setSignal(current, chapter?.year || '');
    layout();
    if (auto && chapter) {
      const duration = remainder || Math.max(7300, chapter.text.split(/\s+/).length * 350);
      deadline = performance.now() + duration;
      timer = setTimeout(() => show(current + 1, true), duration);
      play.innerHTML = icon('pause');
      play.title = 'Duraklat';
      playing = true;
    } else {
      play.title = chapter ? 'Devam et' : 'Zaman çizelgesini oynat';
    }
    play.setAttribute('aria-label', play.title);
  }
  const setSignal = mountScope({ select: show, stop: pause, end, announce: notify });
  labels.forEach((label, i) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.title = chapters[i]?.title || 'Bugün';
    b.onclick = () => show(i);
    rail.append(b);
    buttons.push(b);
  });
  let drag = null;
  scale.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const rect = scale.getBoundingClientRect();
    drag = { x: e.clientX, start: rect.x, width: rect.width, offset, span, moved: false };
    if (e.target === rail || e.target.closest('.ticks'))
      show(offset + Math.max(0, Math.min(span, Math.round(((e.clientX - rect.x) / rect.width) * span))));
  });
  scale.addEventListener('pointermove', (e) => {
    if (!drag || (Math.abs(e.clientX - drag.x) < 4 && !drag.moved)) return;
    if (!drag.moved) {
      scale.setPointerCapture(e.pointerId);
      scale.classList.add('dragging');
      drag.moved = true;
    }
    const i =
      drag.offset +
      Math.max(0, Math.min(drag.span, Math.round(((e.clientX - drag.start) / drag.width) * drag.span)));
    if (i !== current) show(i);
  });
  const endDrag = () => {
    drag = null;
    scale.classList.remove('dragging');
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  $('#prev').onclick = () => show(current - 1);
  $('#next').onclick = () => show(current + 1);
  play.onclick = () => (playing ? pause() : show(current === end ? 0 : current, true));
  $('.cover').addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    show(current + (e.key === 'ArrowRight' ? 1 : -1));
    if (rail.contains(e.target)) buttons[current].focus({ preventScroll: true });
  });
  let begin;
  $('.copy').ontouchstart = (e) => (begin = e.touches[0]);
  $('.copy').ontouchend = (e) => {
    if (!begin) return;
    const dx = begin.clientX - e.changedTouches[0].clientX,
      dy = begin.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) show(current + Math.sign(dx));
    begin = null;
  };
  all('[href="#giris"]').forEach((a) => a.addEventListener('click', () => show(end)));
  $('#guide').onclick = () => {
    pause();
    openInfo(
      'MB Model 06',
      '<p>İlk bölümüm elektronik haberleşmeydi. O yüzden bu sayfada yıllar arasında bir osiloskopla geziyorsun.</p><dl><dt>Büyük düğme</dt><dd>Bir yıl seçmek için sağa sola sürükle veya bir kez tıkla. Klavyede yön tuşlarını da kullanabilirsin.</dd><dt>İki küçük düğme</dt><dd>Soldaki dalganın yüksekliğini, sağdaki hızını değiştirir. Hızı sıfıra getirince görüntü sabitlenir.</dd><dt>Kırmızı tuş</dt><dd>Ekranı açıp kapatır.</dd><dt>Ekran</dt><dd>Yılan oynamak için dokun. Yön tuşlarını kullan veya parmağını kaydır. Çıkmak için Esc tuşuna ya da kırmızı düğmeye bas.</dd></dl>',
    );
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  new IntersectionObserver(([item]) => {
    if (!item.isIntersecting) pause();
  }).observe($('.hero'));
  new ResizeObserver(layout).observe(scale);
  show(end);
}
function resume(data, index) {
  $('#about').innerHTML =
    '<p>' +
    esc(data.profile.intro) +
    '</p><p>' +
    esc(data.profile.focus) +
    '</p>' +
    recordPhoto(data.profile) +
    (data.track.story ? '<p>' + esc(data.track.story) + '</p>' : '');
  const tabs = all('#tabs button'),
    panel = $('#records');
  function tab(button) {
    for (const b of tabs) {
      b.setAttribute('aria-selected', button === b);
      b.setAttribute('aria-controls', 'records');
      b.tabIndex = button === b ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby', button.id);
    const rows = data[button.dataset.key];
    const renderEntry = (r) =>
      '<article class="entry">' +
      (r.place
        ? '<div><strong>' + esc(r.place) + '</strong><small>' + esc(r.period) + '</small></div>'
        : '') +
      '<h3>' +
      esc(r.title) +
      '</h3>' +
      recordPhoto(r) +
      (r.text || r.items ? '<p>' + esc(r.text || r.items) + '</p>' : '') +
      '</article>';
    if (button.dataset.key !== 'experience') {
      panel.innerHTML = rows.map(renderEntry).join('');
      return;
    }
    const featured =
      index === 1
        ? ['field', 'intern', 'sites', 'job']
        : index === 2
          ? ['catalog', 'etsy', 'field', 'job']
          : ['catalog', 'etsy', 'sites', 'job'];
    const primary = rows.filter((r) => featured.includes(r.kind));
    const rest = rows.filter((r) => !featured.includes(r.kind));
    primary.sort((a, b) => featured.indexOf(a.kind) - featured.indexOf(b.kind));
    panel.innerHTML =
      primary.map(renderEntry).join('') +
      (rest.length
        ? '<details class="more-jobs" ' +
          (!primary.length ? 'open' : '') +
          '><summary>Diğer deneyimler (' +
          rest.length +
          ')' +
          icon('plus') +
          '</summary>' +
          rest.map(renderEntry).join('') +
          '</details>'
        : '');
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
    } else if (['#isler', '#projeler', '#iletisim', '#hakkimda'].includes(location.hash))
      $(location.hash).scrollIntoView({ behavior: 'instant' });
  }
  tab(tabs[0]);
  route();
  window.addEventListener('hashchange', () => {
    if (tabs.some((b) => '#' + b.id === location.hash)) route();
  });
}

function projectCopy(p) {
  let label = '';
  if (p.link) {
    const host = new URL(p.link).hostname;
    label = host === 'github.com' ? 'Kodu incele' : host === 'youtu.be' ? 'Oynanışı izle' : 'Siteye git';
  }
  return (
    '<p>' +
    esc(p.detail) +
    '</p>' + recordPhoto(p) + '<div class="tech mono">' +
    esc(
      p.tags
        .split(',')
        .map((t) => t.trim())
        .join(' / '),
    ) +
    '</div>' +
    (label
      ? '<a class="source-link" href="' +
        esc(p.link) +
        '" target="_blank" rel="noopener noreferrer">' +
        (label === 'Kodu incele' ? icon('github') : '') +
        label +
        '</a>'
      : '')
  );
}
function projects(items) {
  const cases = $('#cases'),
    bench = $('#bench');
  let id = -1;
  function select(i) {
    if (id === i) i = -1;
    id = i;
    const p = items[i];
    cases.querySelectorAll('article').forEach((a, j) => {
      a.classList.toggle('current', j === i);
      a.querySelector('button').setAttribute('aria-expanded', j === i);
      a.querySelector('.case-body').hidden = i !== j;
    });
    bench.replaceChildren();
    bench.setAttribute('aria-label', p ? p.title + ' örneği' : 'Proje örneği');
    bench.hidden = !p || p.image === 'code';
    $('.showcase').classList.toggle('no-demo', bench.hidden);
    if (!bench.hidden) mountDemo(bench, p.image);
  }
  cases.innerHTML = items
    .slice(0, 3)
    .map(
      (p, i) =>
        '<article><h3><button aria-controls="case-' +
        i +
        '">' +
        esc(p.title) +
        icon('plus') +
        '</button></h3><div class="case-body" id="case-' +
        i +
        '">' +
        projectCopy(p) +
        '</div></article>',
    )
    .join('');
  const list = [...cases.querySelectorAll('article')];
  function place() {
    if (id >= 0 && matchMedia('(max-width: 850px)').matches) list[id].append(bench);
    else $('.showcase').append(bench);
  }
  list.forEach(
    (article, i) =>
      (article.querySelector('button').onclick = () => {
        select(i);
        place();
        if (article.getBoundingClientRect().top < 0) article.scrollIntoView({ block: 'start' });
      }),
  );
  select(0);
  place();
  matchMedia('(max-width: 850px)').addEventListener('change', place);
  $('#more').hidden = items.length <= 3;
  $('#count').textContent = '(' + Math.max(0, items.length - 3) + ')';
  $('#archive').innerHTML = items
    .slice(3)
    .map(
      (p, i) =>
        '<button data-project="' +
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
  all('[data-project]').forEach(
    (b) =>
      (b.onclick = () => {
        const p = items[b.dataset.project];
        openInfo(p.title, projectCopy(p) + (p.image !== 'code' ? '<div class="sample"></div>' : ''));
        if (p.image !== 'code') mountDemo($('.sample'), p.image);
      }),
  );
}
function contact(p) {
  $('#city').textContent = p.location;
  $('#repo').href = p.github;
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
          '<span>' +
          label +
          '</span></a>',
      )
      .join('');
  });
}

async function main() {
  const isDraft = new URLSearchParams(location.search).has('taslak');
  const raw = isDraft ? validate(JSON.parse(localStorage.getItem(draftKey))?.data) : await loadProfile();
  const index = trackIndex(new URLSearchParams(location.search).get('alan'));
  const data = viewFor(raw, index);
  if (index) {
    $('#isler').before($('#hakkimda'));
    $('#nav').prepend($('#nav a[href="#hakkimda"]'));
    $('.skip').href = '#hakkimda';
    $('.skip').textContent = 'Özgeçmişe geç';
  }
  if (index === 1) {
    $('#isler').before($('#projeler'));
    $('#nav a[href="#isler"]').before($('#nav a[href="#projeler"]'));
  }
  if (isDraft) notify('Bu cihazdaki taslağı görüntülüyorsun.');
  document.title = data.profile.name + ' · ' + data.track.title;
  document.querySelector('meta[name=description]').content = data.profile.lead;
  background();
  navigation();
  timeline(data);
  contact(data.profile);
  projects(data.projects);
  portfolio(data.work, openInfo);
  resume(data, index);
  all('[data-cv]').forEach(
    (button) =>
      (button.onclick = async () => {
        all('[data-cv]').forEach((b) => (b.disabled = true));
        try {
          const { download } = await import('./cv.js');
          await download(raw, index);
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
