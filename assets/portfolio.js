import { esc, recordPhoto } from './model.js';

const pieces = {
  vitrin: ['vitrin', 'FZD Store ana sayfası için masaüstü ve mobil tasarım çalışması', 1220, 804],
  kart: ['kart', 'FZD Store için hazırlanan ürün kartı önizlemesi', 1420, 592],
  ahsap: ['ahsap', 'Ahşap düğme kulplar için vitrin tasarımı', 920, 480],
  poster: ['poster', 'Yeni Zelanda temalı örnek seyahat posteri', 520, 780],
  rina: ['rina', 'Rina Cam & Ayna projesinden ayna uygulaması için temsili görsel', 750, 750],
  atolye: ['atolye', 'ONRYLMZ sitesindeki lazer kesim görseli', 505, 506],
};
function picture(key, loading = 'lazy') {
  const [file, alt, w, h] = pieces[key];
  return (
    '<img src="assets/work/' +
    file +
    '.webp" alt="' +
    alt +
    '" width="' +
    w +
    '" height="' +
    h +
    '" loading="' +
    loading +
    '" decoding="async">'
  );
}
function art(key, detail = false) {
  if (key === 'none') return '';
  const img = picture(key, detail ? 'eager' : 'lazy');
  return (
    '<div class="work-art art-' +
    key +
    '">' +
    (key === 'poster' ? '<div class="paper-print">' + img + '</div>' : img) +
    '</div>'
  );
}
function external(job) {
  return job.link
    ? '<a class="inline-link" target="_blank" rel="noopener noreferrer" href="' +
        esc(job.link) +
        '">Siteyi aç</a>'
    : '';
}
function galleryDetail(job) {
  if (job.photo) return recordPhoto(job);
  if (!job.photo && job.art === 'vitrin')
    return (
      '<div class="spread">' +
      art('vitrin', true) +
      '<div class="proof-switch" role="group" aria-label="Mağaza çalışmaları"><button aria-pressed="true" data-piece="vitrin">Ana sayfa</button><button aria-pressed="false" data-piece="kart">Ürün kartları</button></div></div>'
    );
  if (!job.photo && job.art === 'poster')
    return (
      '<div class="spread">' +
      art('poster', true) +
      '<div class="proof-switch" role="group" aria-label="Örnek baskı boyutu">' +
      ['5 × 7', '12 × 18', '16 × 20']
        .map(
          (s, i) => '<button data-size="' + i + '" aria-pressed="' + (i === 1) + '">' + s + ' inç</button>',
        )
        .join('') +
      '</div><p class="print-note" aria-live="polite"></p><small>Temsili baskı önizlemesi. Çerçeveye göre görselin kenarlarından ne kadar kesildiğini görebilirsin.</small></div>'
    );
  return art(job.art, true);
}
export function printLayout(index) {
  const [width, height] = [
    [5, 7],
    [12, 18],
    [16, 20],
  ][index];
  const cm = (inches) => (inches * 2.54).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const crop = Math.round(100 * (1 - height / width / (18 / 12)));
  return {
    ratio: width + '/' + height,
    caption:
      cm(width) +
      ' × ' +
      cm(height) +
      ' cm · ' +
      (crop ? 'Yükseklikten %' + crop + ' kesilir.' : 'Görselin tamamı sığar.'),
  };
}
export function portfolio(jobs, openInfo) {
  const panel = document.querySelector('#isler');
  if (!jobs.length) {
    panel.hidden = true;
    document.querySelector('nav a[href="#isler"]').hidden = true;
    document.querySelector('.skip').href = '#hakkimda';
    return;
  }
  const gallery = document.querySelector('#gallery');
  gallery.innerHTML = jobs
    .map(
      (job, i) =>
        '<article class="work' +
        (!i ? ' flagship' : '') +
        (!job.photo && job.art === 'none' ? ' plain' : '') +
        '">' +
        (!job.photo && job.art === 'none'
          ? ''
          : '<button class="view-art" aria-label="' +
            esc(job.title) +
            ' çalışmasını incele" aria-haspopup="dialog" data-job="' +
            i +
            '">' +
            (recordPhoto(job) || art(job.art)) +
            '</button>') +
        '<div class="work-copy"><span class="mono">' +
        esc(job.category) +
        '</span><h3>' +
        esc(job.title) +
        '</h3><p>' +
        esc(job.summary) +
        '</p>' +
        (i === 0 ? '<p>' + esc(job.detail) + '</p>' : '') +
        '<div class="actions"><button class="inline-link" aria-haspopup="dialog" data-job="' +
        i +
        '">' +
        (!job.photo && job.art === 'poster'
          ? 'Baskı ölçüsünü dene'
          : !job.photo && job.art === 'vitrin'
            ? 'Görselleri incele'
            : 'İşi incele') +
        '</button>' +
        external(job) +
        '</div></div></article>',
    )
    .join('');
  gallery.querySelectorAll('[data-job]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const job = jobs[Number(btn.dataset.job)];
        openInfo(
          job.title,
          '<div class="work-detail">' +
            galleryDetail(job) +
            '<p>' +
            esc(job.detail) +
            '</p><div class="tech mono">' +
            esc(job.tags) +
            '</div>' +
            external(job) +
            '</div>',
        );
        const pane = document.querySelector('.work-detail');
        pane.querySelectorAll('[data-piece]').forEach(
          (button) =>
            (button.onclick = () => {
              pane.querySelector('.work-art').innerHTML = picture(button.dataset.piece, 'eager');
              pane
                .querySelectorAll('[data-piece]')
                .forEach((b) => b.setAttribute('aria-pressed', b === button));
            }),
        );
        if (!job.photo && job.art === 'poster') {
          function resize(i) {
            const { ratio, caption } = printLayout(i);
            pane.querySelector('.paper-print').style.aspectRatio = ratio;
            pane.querySelector('.print-note').textContent = caption;
            pane
              .querySelectorAll('[data-size]')
              .forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.size) === i));
          }
          pane
            .querySelectorAll('[data-size]')
            .forEach((b) => (b.onclick = () => resize(Number(b.dataset.size))));
          resize(1);
        }
      }),
  );
}
