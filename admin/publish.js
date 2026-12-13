import { validate } from '../assets/model.js';
const endpoint = 'https://api.github.com/repos/Mebalci/Kisisel-Profil/contents/profil.json';
export function production(url) {
  return (
    url.origin === 'https://mebalci.github.io' &&
    /^\/Kisisel-Profil\/admin\/(index\.html)?$/.test(url.pathname)
  );
}
function b64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export async function publish(token, base, data) {
  if (!production(location) || window.top !== window.self)
    throw Error('Canlı site yönetim panelini ayrı sekmede aç.');
  if (!/^github_pat_[\w]+$/.test(token))
    throw Error('Bu depo için oluşturulan sınırlı GitHub anahtarını gir.');
  validate(data);
  const options = {
    redirect: 'error',
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
  };
  const conflict =
    'GitHub’daki içerik değişmiş. Önce yedek indir, ardından güncel sürümü alıp değişikliklerini karşılaştır.';
  const permission = 'GitHub erişimi reddetti. Anahtarın süresini ve depo yazma iznini kontrol et.';
  const live = await fetch(endpoint + '?ref=main', options);
  if (!live.ok) throw Error(permission);
  const { sha, content } = await live.json();
  const remote = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(content), (c) => c.charCodeAt(0))));
  if (JSON.stringify(remote) !== JSON.stringify(base)) throw Error(conflict);
  if (JSON.stringify(data) === JSON.stringify(base)) throw Error('Yayınlanacak değişiklik yok.');
  const result = await fetch(endpoint, {
    ...options,
    method: 'PUT',
    body: JSON.stringify({
      message: 'Portfolyo içeriğini güncelle',
      branch: 'main',
      sha,
      content: b64(JSON.stringify(data, null, 2) + '\n'),
    }),
  });
  if (!result.ok) throw Error([409, 422].includes(result.status) ? conflict : permission);
  return (await result.json()).commit.sha;
}
