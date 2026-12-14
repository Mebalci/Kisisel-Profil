// Both the public renderer and the editor use the same plain-text schema.
export const fields = {
  profile: {
    name: 'Ad soyad',
    title: 'Unvan',
    location: 'Şehir ve ülke',
    email: 'E-posta',
    github: 'GitHub',
    linkedin: 'LinkedIn',
    intro: 'Hakkımda',
    focus: 'Bugünkü çalışmalarım',
  },
  tracks: {
    title: 'Başvuru alanı',
    story: 'Hikâyemin son paragrafı',
    sample: 'CV için iş örneği',
    lead: 'Giriş yazısı',
    summary: 'CV özeti',
    tools: 'CV için beceri ve araçlar',
    contact: 'İletişim bölümündeki yazı',
  },
  work: {
    title: 'İş veya mağaza adı',
    category: 'Üst başlık',
    art: 'Hazır görsel (kendi görselini yüklemediğinde)',
    summary: 'Kısa açıklama',
    detail: 'Yaptığım işler',
    tags: 'Yöntemler ve araçlar',
    link: 'Site adresi (isteğe bağlı)',
  },
  chapters: { year: 'Yıl', title: 'Bölüm başlığı', label: 'Kurum veya alan', text: 'Anlatım' },
  experience: { kind: 'Deneyim türü', period: 'Dönem', title: 'Görev', place: 'Kurum', text: 'Açıklama' },
  education: { period: 'Dönem', title: 'Bölüm', place: 'Okul', text: 'Derece' },
  skills: { title: 'Alan', items: 'Beceriler' },
  certificates: { period: 'Yıl', title: 'Sertifika', place: 'Kurum' },
  projects: {
    title: 'Proje adı',
    category: 'Alan',
    image: 'Etkileşimli örnek',
    summary: 'Özet',
    detail: 'Detaylar',
    tags: 'Teknolojiler (virgülle ayır)',
    link: 'Proje adresi (isteğe bağlı)',
  },
};
export const sections = {
  profile: 'Profil',
  tracks: 'Başvuru sürümleri',
  work: 'İşlerim',
  chapters: 'Zaman akışı',
  experience: 'Deneyim',
  education: 'Eğitim',
  skills: 'Beceriler',
  certificates: 'Sertifikalar',
  projects: 'Yazılım projeleri',
};
export const covers = {
  map: 'Gezi rotası',
  lost: 'İlan karşılaştırma',
  shop: 'XML ürün seçimi',
  code: 'Yalnızca metin',
};
export const artOptions = {
  vitrin: 'FZD Store',
  poster: 'Seyahat posteri',
  ahsap: 'ÖzkanWood',
  rina: 'Cam ve ayna',
  atolye: 'Lazer kesim',
  none: 'Yalnızca metin',
};
export const jobTypes = {
  catalog: 'Mağaza içeriği',
  sites: 'Web projeleri',
  etsy: 'Kişisel mağaza',
  intern: 'Staj',
  short: 'Diğer işler',
  field: 'Saha ve idari görevler',
  job: 'İş deneyimi',
};
export const choices = { image: covers, art: artOptions, kind: jobTypes };
export const trackKeys = ['eticaret', 'teknik', 'ofis'];
export const trackLabels = ['E-ticaret', 'Teknik destek', 'Ofis ve operasyon'];
export function trackIndex(key) {
  return Math.max(0, trackKeys.indexOf(key));
}
export function trackURL(base, index, draft = false) {
  const url = new URL(base);
  url.hash = '';
  url.search = '';
  if (index > 0 && trackKeys[index]) url.searchParams.set('alan', trackKeys[index]);
  if (draft) url.searchParams.set('taslak', '1');
  return url.href;
}
export function viewFor(data, index = 0) {
  const track = data.tracks[index] || data.tracks[0];
  return {
    ...data,
    profile: { ...data.profile, lead: track.lead, contact: track.contact, role: track.title },
    track,
  };
}
export const limits = {
  name: 50,
  lead: 165,
  year: 4,
  title: 65,
  role: 50,
  label: 65,
  period: 40,
  location: 45,
  summary: 200,
  text: 420,
  intro: 750,
  focus: 750,
  detail: 1200,
  contact: 300,
  link: 400,
};
export function maxLength(group, key) {
  if (group === 'tracks' && ['summary', 'tools', 'story', 'sample'].includes(key)) return 420;
  if (group === 'chapters' && key === 'title') return 32;
  if (group === 'chapters' && key === 'text') return 260;
  return limits[key] ?? 180;
}
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
// Keep backups made with the first version readable.
export function upgrade(data) {
  if (
    data?.profile &&
    typeof data.profile === 'object' &&
    data.tracks === undefined &&
    data.profile.lead === undefined
  ) {
    data.profile.lead = [data.profile.title, data.profile.role].join(' · ');
    if (Array.isArray(data.projects))
      for (const item of data.projects) {
        if (!item || typeof item !== 'object') continue;
        item.image = { GEZENTİ: 'map', 'Kayıp Eşya Platformu': 'lost' }[item.title] || 'code';
      }
  }
  if (data?.profile && data.tracks === undefined && typeof data.profile.lead === 'string') {
    const p = data.profile;
    data.tracks = trackKeys.map(() => ({
      title: p.role || p.title,
      story: '',
      sample: '',
      lead: p.lead,
      contact: p.contact,
      summary: (p.intro || '').slice(0, 420),
      tools:
        data.skills
          ?.map?.((s) => s.items)
          .join(', ')
          .slice(0, 420) || p.title,
    }));
    data.work ??= [];
    if (Array.isArray(data.experience))
      for (const job of data.experience) if (job && typeof job === 'object') job.kind ??= 'job';
    delete p.lead;
    delete p.role;
    delete p.contact;
  }
  return data;
}
export function validPhoto(value) {
  return typeof value === 'string' && value.length <= 100000 &&
    /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value);
}
export function fitsBackup(data) {
  return new TextEncoder().encode(JSON.stringify(data, null, 2)).length < 950000;
}
export function recordPhoto(row) {
  return validPhoto(row.photo)
    ? '<img class="record-photo" src="' + row.photo + '" alt="' + esc(row.title || row.name || '') + '" loading="lazy">'
    : '';
}
export function validate(data) {
  upgrade(data);
  for (const group of Object.keys(fields)) {
    const list = group === 'profile' ? [data?.profile] : data?.[group];
    const prefix = sections[group];
    if (
      !Array.isArray(list) ||
      (group === 'tracks' && list.length !== trackKeys.length) ||
      (group !== 'work' && !list.length) ||
      list.length > (group === 'chapters' ? 15 : 50)
    )
      throw Error(prefix + ' için kayıt sayısını kontrol et.');
    for (const [i, row] of list.entries()) {
      if (row?.photo !== undefined && !validPhoto(row.photo)) throw Error(prefix + ' · Geçersiz görsel.');
      for (const [k, title] of Object.entries(fields[group])) {
        const v = row?.[k];
        const warn = () => {
          throw Error(prefix + ' · ' + (i + 1) + '. kayıtta “' + title + '” alanını kontrol et.');
        };
        if (
          typeof v !== 'string' ||
          v.length > maxLength(group, k) ||
          (!v.trim() && !['link', 'sample', 'story'].includes(k))
        )
          warn();
        if (['link', 'github', 'linkedin'].includes(k) && v) {
          try {
            const parsed = new URL(v);
            if (!/^https:\/\/[^\s]+$/i.test(v) || parsed.username || parsed.password) warn();
          } catch {
            warn();
          }
        }
        if (k === 'email' && !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v)) warn();
        if (Object.hasOwn(choices, k) && !Object.hasOwn(choices[k], v)) warn();
        if (k === 'year' && (!/^\d{4}$/.test(v) || (i && list[i - 1].year >= v)))
          throw Error('Yılları dört haneli, eskiden yeniye ve tekrarsız sırala.');
      }
    }
  }
  if (!fitsBackup(data)) throw Error('Görsel alanı doldu. Bir görseli kaldırıp yeniden dene.');
  return data;
}
export async function loadProfile() {
  const res = await fetch(new URL('../profil.json', import.meta.url), { cache: 'no-cache' });
  if (!res.ok) throw Error('Profil yüklenemedi. Lütfen sayfayı yenile.');
  return validate(await res.json());
}
export const draftKey = 'mebalci.portfolio.v1.draft';
