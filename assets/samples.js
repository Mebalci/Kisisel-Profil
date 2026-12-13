import { matchScore, weights, resolve, variants, points, route } from './demo.js';
const dec = (n) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 3 });

function compare(root) {
  root.innerHTML =
    '<div class="demo-head mono">İlan karşılaştırma</div><h4>Lacivert sırt çantası</h4><p>İki ilanda hangi bilgiler aynı?</p><div class="checks">' +
    ['şehir', ...Object.keys(weights)]
      .map(
        (k) =>
          '<label><input type="checkbox" checked value="' +
          k +
          '">' +
          k[0].toLocaleUpperCase('tr-TR') +
          k.slice(1) +
          '</label>',
      )
      .join('') +
    '</div><label class="slider">Metin benzerliği <output></output><input type="range" min="0" max="100" step="1" value="82"></label><div class="outcome" role="status"></div><small>Bu örnekte metin benzerliğini sen belirliyorsun. Asıl uygulama 0,90 ve üzerindeki eşleşmeleri bildiriyor.</small>';
  function update() {
    const fields = [...root.querySelectorAll('[type=checkbox]:checked')].map((i) => i.value);
    const similarity = Number(root.querySelector('[type=range]').value) / 100;
    const score = matchScore(fields.includes('şehir'), fields, similarity);
    root.querySelector('output').textContent = dec(similarity);
    root.querySelector('.outcome').innerHTML =
      score === null
        ? '<strong>Farklı şehir</strong> Karşılaştırma yapılmaz'
        : '<strong>' +
          dec(score) +
          '</strong>' +
          (score >= 0.9 ? 'Bildirim gönderilir' : 'Eşiğin altında kalır');
  }
  root.oninput = update;
  update();
}
function feed(root) {
  root.innerHTML =
    '<div class="demo-head mono">XML ürün seçimi</div><h4>Aynı kod, iki renk</h4><p>İki kalemin de üretici kodu 6030. Hangi ürünün aktarılacağını seç.</p><div class="selects"><label>Barkod<select><option value="">Bilinmiyor</option><option>111</option><option>222</option></select></label><label>Stok kodu<select><option value="">Bilinmiyor</option><option>K-01</option><option>K-02</option></select></label></div><table><thead><tr><th>Ürün</th><th>Barkod</th><th>Stok kodu</th></tr></thead><tbody>' +
    variants
      .map((p) => '<tr><td>' + p.name + '</td><td>' + p.barcode + '</td><td>' + p.code + '</td></tr>')
      .join('') +
    '</tbody></table><div class="outcome" role="status"></div><small>Örnek katalog. Seçim sadece bu ekranda çalışır.</small>';
  function update() {
    const [barcode, code] = [...root.querySelectorAll('select')].map((i) => i.value);
    const selected = resolve(variants, { barcode, code, producer_code: '6030' });
    root
      .querySelectorAll('tbody tr')
      .forEach((el, i) => el.classList.toggle('highlight', variants[i] === selected));
    root.querySelector('.outcome').textContent = selected.name
      ? selected.name + ' aktarılır.'
      : selected === 'conflicting_identifiers'
        ? 'Barkod ve stok kodu farklı ürünlere ait.'
        : 'İki ürün bulundu. Satır atlanır.';
  }
  root.onchange = update;
  update();
}
function trip(root) {
  let ids = [0, 1, 2];
  root.innerHTML =
    '<div class="demo-head mono">Ankara gezi planı</div><h4>Önce nereye?</h4><p>Durakları kapatıp gitmek istediğin sırayla tekrar seçebilirsin.</p><div class="map"><svg viewBox="0 0 400 268" aria-hidden="true"><polyline/></svg>' +
    points
      .map(
        ([name, x, y], i) =>
          '<button style="left:' +
          x / 4 +
          '%;top:' +
          y / 2.68 +
          '%" data-pin="' +
          i +
          '"><i></i>' +
          name +
          '</button>',
      )
      .join('') +
    '</div><div class="outcome" role="status"></div><small>Şematik örnek. Çizgiler seçim sıranı gösterir. Asıl uygulamada yolu OSRM hesaplıyor.</small>';
  const pins = root.querySelectorAll('button');
  function update() {
    const { names, path } = route(ids);
    pins.forEach((btn, i) => {
      btn.setAttribute('aria-pressed', ids.includes(i));
      btn.querySelector('i').textContent = ids.includes(i) ? ids.indexOf(i) + 1 : '+';
    });
    root.querySelector('polyline').setAttribute('points', path);
    root.querySelector('.outcome').textContent = names.join(' → ') || 'Bir durak seç.';
  }
  pins.forEach(
    (button, i) =>
      (button.onclick = () => {
        ids = ids.includes(i) ? ids.filter((x) => x !== i) : [...ids, i];
        update();
      }),
  );
  update();
}
export function mountDemo(root, type) {
  root.oninput = null;
  root.onchange = null;
  const render = { lost: compare, shop: feed, map: trip }[type];
  if (render) render(root);
}
