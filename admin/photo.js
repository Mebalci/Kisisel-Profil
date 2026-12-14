export async function preparePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw Error('JPG, PNG veya WebP biçiminde bir görsel seç.');
  if (file.size > 12 * 1024 * 1024) throw Error('12 MB veya daha küçük bir görsel seç.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { throw Error('Görsel açılamadı. Başka bir dosya dene.'); }
    const canvas = document.createElement('canvas');
    for (const edge of [1400, 1100, 850, 620, 420]) {
      const ratio = Math.min(1, edge / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const encoded = canvas.toDataURL('image/jpeg', 0.78);
      if (encoded.startsWith('data:image/jpeg;base64,') && encoded.length <= 100000) return encoded;
    }
    throw Error('Bu görsel küçültülemedi. Daha küçük bir kopyasını seç.');
  } finally { URL.revokeObjectURL(url); }
}
