import {
  esc,
  fields,
  sections,
  choices,
  trackLabels,
  trackURL,
  maxLength,
  loadProfile,
  validate,
  draftKey,
  upgrade,
} from '../assets/model.js';
import { fitsBackup, recordPhoto } from '../assets/model.js';
import { preparePhoto } from './photo.js';
import { production, publish } from './publish.js';

const $ = (s) => document.querySelector(s);
const live = production(location) && window.top === window.self;
const hints = {
  profile:
    'Bu bilgiler tüm sürümlerde ortak. Karşılama yazısını ve CV özetini Başvuru sürümlerinden değiştir.',
  tracks:
    'Tek portfolyon var. Ana bağlantı e-ticaret görünümünü açar. Teknik destek ve ofis bağlantıları aynı içerikleri farklı sırayla gösterir. Giriş yazısı ve indirilen CV de seçilen alana göre değişir. İşlerini bir kez eklemen yeterli.',
  work: 'Yeni bir iş eklerken kendi görselini yükleyebilir veya hazır görsellerden birini seçebilirsin.',
  projects: 'İlk üç proje öne çıkar. Uygun projeler için etkileşimli örnek seçebilirsin.',
  chapters: 'Yılları eskiden yeniye sırala. Bugün ekranı profilden otomatik oluşturulur.',
  experience: 'En güncel deneyim en üstte olsun.',
};
let current = 'profile',
  data,
  base,
  source,
  notice;
function warn(message) {
  clearTimeout(notice);
  $('.toast').textContent = message;
  notice = setTimeout(() => ($('.toast').textContent = ''), 5200);
}
function save() {
  try {
    localStorage.setItem(draftKey, JSON.stringify({ base, data }));
    $('#status').textContent = 'Taslak bu cihazda kaydedildi · ' + new Date().toLocaleTimeString('tr-TR');
    return true;
  } catch {
    $('#status').textContent = 'Kayıt yapılamadı. Taslağını yedekle.';
    return false;
  }
}
function confirmChange(title, description, action) {
  $('#question').textContent = title;
  $('#description').textContent = description;
  $('#yes').onclick = () => {
    $('#confirm').close();
    action();
  };
  $('#confirm').showModal();
}
function editField(row, key, label, index) {
  const val = esc(row[key]);
  const area = [
    'lead',
    'text',
    'intro',
    'focus',
    'summary',
    'detail',
    'contact',
    'items',
    'tools',
    'sample',
    'story',
  ].includes(key);
  const wide = area || ['link', 'tags', 'place'].includes(key);
  const attrs =
    ' data-key="' + key + '" data-index="' + index + '" maxlength="' + maxLength(current, key) + '"';
  let input;
  if (area) input = '<textarea rows="' + (val.length > 150 ? 5 : 3) + '"' + attrs + '>' + val + '</textarea>';
  else if (Object.hasOwn(choices, key))
    input =
      '<select' +
      attrs +
      '>' +
      Object.entries(choices[key])
        .map(
          ([id, title]) =>
            '<option value="' + id + '" ' + (val === id ? 'selected' : '') + '>' + title + '</option>',
        )
        .join('') +
      '</select>';
  else
    input =
      '<input' +
      attrs +
      ' value="' +
      val +
      '" type="' +
      (['link', 'github', 'linkedin'].includes(key) ? 'url' : key === 'email' ? 'email' : 'text') +
      '">';
  return '<label class="' + (wide ? 'wide' : '') + '">' + label + input + '</label>';
}
function rowTitle(row, index) {
  if (current === 'tracks') return trackLabels[index] + ' · ' + row.title;

  return [row.year, row.title || 'Yeni kayıt', row.place].filter(Boolean).join(' · ');
}
function render(open = 0) {
  const single = current === 'profile';
  $('#sections').innerHTML = Object.entries(sections)
    .map(
      ([key, title]) =>
        '<button data-section="' +
        key +
        '" ' +
        (current === key ? 'aria-current="true"' : '') +
        '>' +
        title +
        (key === 'profile' ? '' : '<small>' + data[key].length + '</small>') +
        '</button>',
    )
    .join('');
  document
    .querySelector('[aria-current]')
    .scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'instant' });
  $('h1').textContent = sections[current];
  $('#add').hidden = single || current === 'tracks';
  $('#hint').textContent = hints[current] || 'Kayıtları düzenle veya görünmesini istediğin sıraya taşı.';
  const list = single ? [data.profile] : data[current];
  $('#edit').innerHTML = list
    .map((row, i) => {
      let inputs = Object.entries(fields[current])
        .map(([key, label]) => editField(row, key, label, i))
        .join('');
      if (current !== 'tracks') inputs += '<div class="wide upload"><label>' + (row.photo ? 'Görseli değiştir' : 'Görsel ekle') +
        '<input type="file" data-photo="' + i + '" accept="image/jpeg,image/png,image/webp"></label><small>JPG, PNG veya WebP · En fazla 12 MB</small>' +
        recordPhoto(row) + (row.photo ? '<button type="button" data-remove-photo="' + i + '">Yüklenen görseli kaldır</button>' : '') + '</div>';
      if (single) return '<div class="editor">' + inputs + '</div>';
      if (current === 'tracks') {
        return (
          '<details class="panel" ' +
          (i === open ? 'open' : '') +
          '><summary>' +
          esc(rowTitle(row, i)) +
          '</summary><div class="editor">' +
          inputs +
          '<div class="row-tools"><button data-show="' +
          i +
          '">Taslağı gör</button><button data-pdf="' +
          i +
          '">CV indir</button><button data-link="' +
          i +
          '">Bağlantıyı kopyala</button></div></div></details>'
        );
      }
      return (
        '<details class="panel" ' +
        (open === i ? 'open' : '') +
        '><summary>' +
        esc(rowTitle(row, i)) +
        '</summary><div class="editor">' +
        inputs +
        '<div class="row-tools" data-index="' +
        i +
        '">' +
        (i > 0 ? '<button data-action="up">Yukarı taşı</button>' : '') +
        (i < list.length - 1 ? '<button data-action="down">Aşağı taşı</button>' : '') +
        (list.length > 1 ? '<button data-action="delete">Sil</button>' : '') +
        '</div></div></details>'
      );
    })
    .join('');
}
function reveal(i) {
  render(i);
  document.querySelector('.panel[open]').scrollIntoView({ block: 'center' });
  save();
}
function bind() {
  $('#sections').onclick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    current = button.dataset.section;
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  $('#edit').oninput = (e) => {
    const { index, key } = e.target.dataset;
    if (!key) return;
    const row = current === 'profile' ? data.profile : data[current][index];
    row[key] = e.target.value;
    const summary = e.target.closest('details')?.querySelector('summary');
    if (summary) summary.textContent = rowTitle(row, Number(index));
    save();
  };
  function photoRow(index) { return current === 'profile' ? data.profile : data[current][index]; }
  $('#edit').onchange = async (e) => {
    const input = e.target;
    if (!input.matches('[data-photo]') || !input.files[0]) return;
    const index = Number(input.dataset.photo), row = photoRow(index), file = input.files[0];
    input.disabled = true;
    try {
      const photo = await preparePhoto(file);
      if (!input.isConnected || photoRow(index) !== row) return;
      const previous = row.photo;
      row.photo = photo;
      if (!fitsBackup(data) || !save()) {
        if (previous) row.photo = previous;
        else delete row.photo;
        throw Error('Görsel kaydedilemedi. Daha küçük bir dosya seç veya eski bir görseli kaldır.');
      }
      render(index);
      warn('Görsel taslağa eklendi.');
    } catch (err) { warn(err.message); }
    finally { input.disabled = false; input.value = ''; }
  };
  $('#edit').onclick = async (e) => {
    if (e.target.hasAttribute('data-remove-photo')) {
      const i = Number(e.target.dataset.removePhoto), row = photoRow(i), previous = row.photo;
      delete row.photo;
      if (!save()) { row.photo = previous; warn('Değişiklik kaydedilemedi.'); return; }
      render(i);
      return;
    }
    const { link, show, pdf } = e.target.dataset;
    if (link !== undefined) {
      const href = trackURL(new URL('../', location.href), Number(link));
      try {
        await navigator.clipboard.writeText(href);
        warn(
          live
            ? 'Yayımlanmış sürümün bağlantısı kopyalandı.'
            : 'Özel önizleme bağlantısı kopyalandı. Yalnızca kendi hesabında açılır.',
        );
      } catch {
        window.prompt('Bağlantıyı kopyala', href);
      }
      return;
    }
    if (show !== undefined) {
      preview(Number(show));
      return;
    }
    if (pdf !== undefined) {
      try {
        validate(data);
        const { download } = await import('../assets/cv.js');
        await download(data, Number(pdf));
      } catch (err) {
        warn(err.message);
      }
      return;
    }
    const action = e.target.dataset.action;
    if (!action) return;
    const list = data[current];
    const i = Number(e.target.parentElement.dataset.index);
    if (action === 'delete')
      confirmChange('Kayıt silinsin mi?', rowTitle(list[i], i), () => {
        list.splice(i, 1);
        reveal(Math.max(i - 1, 0));
      });
    else {
      const j = i + (action === 'up' ? -1 : 1);
      [list[i], list[j]] = [list[j], list[i]];
      reveal(j);
    }
  };
  $('#add').onclick = () => {
    const list = data[current];
    if (list.length >= (current === 'chapters' ? 15 : 50))
      return warn('Bu bölümdeki kayıt sınırına ulaştın.');
    list.push(
      Object.fromEntries(
        Object.keys(fields[current]).map((k) => [
          k,
          k === 'image' ? 'code' : k === 'art' ? 'none' : k === 'kind' ? 'job' : '',
        ]),
      ),
    );
    reveal(list.length - 1);
    $('.panel[open] input').focus({ preventScroll: true });
  };
  function preview(i = 0) {
    try {
      validate(data);
      if (save()) window.open(trackURL(new URL('../', location.href), i, true), '_blank', 'noopener');
    } catch (err) {
      warn(err.message);
    }
  }
  $('#preview').onclick = () =>
    preview(
      current === 'tracks'
        ? Math.max(
            0,
            [...document.querySelectorAll('details')].findIndex((d) => d.open),
          )
        : 0,
    );
  $('#reset').onclick = () =>
    confirmChange(
      'Taslak sıfırlansın mı?',
      'Bu cihazdaki düzenlemelerin yerine sitede kayıtlı içerik gelecek.',
      async () => {
        try {
          source = await loadProfile();
          base = source;
          data = structuredClone(source);
          localStorage.removeItem(draftKey);
          render();
          $('#status').textContent = 'Sitedeki içerik geri yüklendi.';
        } catch {
          warn('Sitedeki içerik alınamadı.');
        }
      },
    );
  $('#export').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }),
    );
    link.download = 'profil.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  };
  $('#import').onclick = () => $('#file').click();
  $('#file').onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      if (f.size > 1000000) throw Error('Yedek dosyası çok büyük.');
      const incoming = validate(JSON.parse(await f.text()));
      confirmChange('Yedek yüklensin mi?', 'Mevcut taslağın yerine bu dosya kullanılacak.', () => {
        data = incoming;
        base = source;
        render();
        save();
      });
    } catch (err) {
      warn(err instanceof SyntaxError ? 'Geçerli bir JSON dosyası seç.' : err.message);
    }
  };
  for (const close of document.querySelectorAll('[data-close]'))
    close.onclick = () => close.closest('dialog').close();
  $('#publish').onclick = () => {
    try {
      validate(data);
    } catch (err) {
      warn(err.message);
      return;
    }
    $('#sandbox').hidden = live;
    $('#live').hidden = !live;
    $('#commit').textContent = live ? 'GitHub’a gönder' : 'Yedek indir';
    $('#error').textContent = '';
    $('#send').showModal();
  };
  $('#send').onclose = () => {
    $('#token').value = '';
  };
  $('#commit').onclick = async () => {
    if (!live) {
      $('#export').click();
      $('#send').close();
      return;
    }
    const token = $('#token').value.trim();
    $('#token').value = '';
    $('#commit').disabled = true;
    $('#error').textContent = 'GitHub sürümü kontrol ediliyor…';
    const submitted = structuredClone(data);
    try {
      const hash = await publish(token, base, submitted);
      source = base = submitted;
      save();
      $('#status').textContent =
        'GitHub’a kaydedildi · ' + hash.slice(0, 7) + ' · Yayın güncellemesi birkaç dakika sürebilir.';
      $('#send').close();
    } catch (err) {
      const msg =
        err instanceof TypeError
          ? 'Bağlantı kesildi. Tekrar göndermeden önce GitHub’daki sürümü kontrol et.'
          : err.message;
      $('#error').textContent = msg;
      if (!$('#send').open) warn(msg);
    } finally {
      $('#commit').disabled = false;
    }
  };
}
async function start() {
  source = await loadProfile();
  base = source;
  data = structuredClone(source);
  $('#status').textContent = live
    ? 'Güncellemeler önce bu cihazda saklanır.'
    : 'Özel önizleme · Canlı siteye yazılmaz.';
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey));
    if (saved?.data && saved?.base && JSON.stringify(saved.data) !== JSON.stringify(saved.base)) {
      validate(saved.base);
      upgrade(saved.data);
      if (
        Object.keys(fields).some((key) =>
          key === 'profile' ? !saved.data.profile : !Array.isArray(saved.data[key]),
        )
      )
        throw Error();
      data = upgrade(saved.data);
      base = saved.base;
      $('#status').textContent =
        JSON.stringify(base) === JSON.stringify(source)
          ? 'Bu cihazdaki taslak geri yüklendi.'
          : 'Sitede farklı bir sürüm var. Önce taslağını yedekle.';
    }
  } catch {
    warn('Eski taslak okunamadı. Sitenin içeriği açıldı.');
  }
  if (!live) $('#publish').textContent = 'Yayın seçenekleri';
  bind();
  render();
}
start().catch(() => ($('#status').textContent = 'Panel açılamadı. Sayfayı yenileyip tekrar dene.'));
