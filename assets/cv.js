// Only requested on download. Keep the text searchable, including Turkish glyphs.
const styles = [
  ['Manrope_400Regular', 'normal'],
  ['Manrope_700Bold', 'bold'],
];
const url = (file) => new URL('pdf/' + file, import.meta.url).href;
async function bytes(file) {
  const res = await fetch(url(file));
  if (!res.ok) throw Error(file);
  const buffer = new Uint8Array(await res.arrayBuffer());
  let str = '';
  for (let i = 0; i < buffer.length; i += 4096) str += String.fromCharCode(...buffer.subarray(i, i + 4096));
  return btoa(str);
}
function library() {
  if (window.jspdf) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.onload = resolve;
    s.onerror = reject;
    s.src = url('jspdf.umd.min.js');
    document.head.append(s);
  });
}
export async function download(data) {
  const [fonts] = await Promise.all([Promise.all(styles.map(([name]) => bytes(name + '.ttf'))), library()]);
  const doc = renderCV(window.jspdf.jsPDF, data, fonts);
  doc.save(data.profile.name.replaceAll(' ', '-') + '-CV.pdf');
}
export function renderCV(PDF, data, fonts) {
  const doc = new PDF({ unit: 'pt', format: 'a4', compress: true, putOnlyUsedFonts: true });
  styles.forEach(([name, style], i) => {
    doc.addFileToVFS(name + '.ttf', fonts[i]);
    doc.addFont(name + '.ttf', 'Manrope', style);
  });
  const p = data.profile;
  doc.setProperties({ title: p.name + ' · Özgeçmiş', author: p.name });
  const ink = '#10213F',
    text = '#31445B',
    copper = '#98441C',
    width = 505;
  let y = 56;
  function font(size, bold = false, color = text) {
    doc
      .setFont('Manrope', bold ? 'bold' : 'normal')
      .setFontSize(size)
      .setTextColor(color);
  }
  function page() {
    doc.addPage();
    y = 48;
    font(10, true, ink);
    doc.text(p.name, 45, y);
    y += 22;
  }
  function room(h) {
    if (y + h > 794) page();
  }
  function lines(value, size, bold = false) {
    font(size, bold);
    return doc.splitTextToSize(value, width);
  }
  function write(row, size = 10.5, bold = false, color = text, link = '') {
    font(size, bold, color);
    const arr = Array.isArray(row) ? row : lines(row, size, bold);
    for (const t of arr) {
      room(size * 1.38);
      font(size, bold, color);
      if (link) doc.textWithLink(t, 45, y, { url: link });
      else doc.text(t, 45, y);
      y += size * 1.38;
    }
  }
  function heading(label) {
    room(96);
    y += 14;
    write(label, 14, true, copper);
    doc.setDrawColor('#CED6DF');
    doc.line(45, y - 9, 550, y - 9);
    y += 9;
  }
  function block(title, body, link = '') {
    const a = lines(title, 11, true),
      b = lines(body, 10.4);
    room(a.length * 15.2 + b.length * 14.4 + 9);
    write(a, 11, true, ink, link);
    y += 2;
    write(b, 10.4);
    y += 9;
  }
  doc.setFillColor(16, 33, 63);
  doc.rect(0, 0, 595.28, 9, 'F');
  write(p.name, 26, true, ink);
  write(p.title + '  /  ' + p.role, 12, true, copper);
  y += 6;
  write(p.location + '    ·    ' + p.email, 10, false, ink, 'mailto:' + p.email);
  const links = [
    ['LinkedIn', p.linkedin],
    ['GitHub', p.github],
    ['Portfolyo', 'https://mebalci.github.io/Kisisel-Profil/'],
  ];
  font(10, true, copper);
  links.forEach(([title, href], i) => doc.textWithLink(title, 45 + i * 65, y, { url: href }));
  y += 25;
  write(p.intro + ' ' + p.focus, 10.4);
  heading('Deneyim');
  for (const r of data.experience) block(r.title + '  /  ' + r.place + '  ·  ' + r.period, r.text);
  heading('Eğitim');
  for (const r of data.education) {
    write(r.title + '  ·  ' + r.text + '  /  ' + r.place + '  ·  ' + r.period, 10.2);
    y += 4;
  }
  if (y > 525) page();
  heading('Projeler');
  for (const r of data.projects) block(r.title + '  /  ' + r.tags, r.summary, r.link);
  heading('Teknik beceriler');
  for (const r of data.skills) {
    write(r.title + '  /  ' + r.items, 10.3);
    y += 3;
  }
  heading('Sertifikalar');
  for (const r of data.certificates) {
    write(r.title + '  ·  ' + r.place + '  ·  ' + r.period, 10.3);
    y += 3;
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    font(9, false, text);
    doc.text(p.email, 45, 816);
    doc.text(i + ' / ' + n, 550, 816, { align: 'right' });
  }
  return doc;
}
