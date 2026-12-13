// Both the public renderer and the editor use the same plain-text schema.
export const fields = {
  profile: {
    name: 'Ad soyad',
    lead: 'Giriş yazısı',
    title: 'Unvan',
    role: 'İkinci unvan',
    location: 'Şehir ve ülke',
    email: 'E-posta',
    github: 'GitHub',
    linkedin: 'LinkedIn',
    intro: 'Hakkımda',
    focus: 'Bugünkü çalışmalarım',
    contact: 'İletişim mesajı',
  },
  chapters: { year: 'Yıl', title: 'Bölüm başlığı', label: 'Kurum veya alan', text: 'Anlatım' },
  experience: { period: 'Dönem', title: 'Görev', place: 'Kurum', text: 'Açıklama' },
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
  chapters: 'Zaman akışı',
  experience: 'Deneyim',
  education: 'Eğitim',
  skills: 'Beceriler',
  certificates: 'Sertifikalar',
  projects: 'Projeler',
};
export const covers = {
  map: 'Gezi rotası',
  lost: 'İlan karşılaştırma',
  shop: 'XML ürün seçimi',
  code: 'Yalnızca metin',
};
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
  if (data?.profile && typeof data.profile === 'object' && data.profile.lead === undefined) {
    data.profile.lead = [data.profile.title, data.profile.role].join(' · ');
    if (Array.isArray(data.projects))
      for (const item of data.projects) {
        if (!item || typeof item !== 'object') continue;
        item.image = { GEZENTİ: 'map', 'Kayıp Eşya Platformu': 'lost' }[item.title] || 'code';
      }
  }
  return data;
}
export function validate(data) {
  upgrade(data);
  for (const group of Object.keys(fields)) {
    const list = group === 'profile' ? [data?.profile] : data?.[group];
    const prefix = sections[group];
    if (!Array.isArray(list) || !list.length || list.length > (group === 'chapters' ? 15 : 50))
      throw Error(prefix + ' için kayıt sayısını kontrol et.');
    for (const [i, row] of list.entries()) {
      for (const [k, title] of Object.entries(fields[group])) {
        const v = row?.[k];
        const warn = () => {
          throw Error(prefix + ' · ' + (i + 1) + '. kayıtta “' + title + '” alanını kontrol et.');
        };
        if (typeof v !== 'string' || v.length > maxLength(group, k) || (!v.trim() && k !== 'link')) warn();
        if (['link', 'github', 'linkedin'].includes(k) && v) {
          try {
            const parsed = new URL(v);
            if (!/^https:\/\/[^\s]+$/i.test(v) || parsed.username || parsed.password) warn();
          } catch {
            warn();
          }
        }
        if (k === 'email' && !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v)) warn();
        if (k === 'image' && !Object.hasOwn(covers, v)) warn();
        if (k === 'year' && (!/^\d{4}$/.test(v) || (i && list[i - 1].year >= v)))
          throw Error('Yılları dört haneli, eskiden yeniye ve tekrarsız sırala.');
      }
    }
  }
  return data;
}
export async function loadProfile() {
  const res = await fetch(new URL('../profil.json', import.meta.url), { cache: 'no-cache' });
  if (!res.ok) throw Error('Profil yüklenemedi. Lütfen sayfayı yenile.');
  return validate(await res.json());
}
export const draftKey = 'mebalci.portfolio.v1.draft';
