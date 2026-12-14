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
import { trackKeys } from './model.js';

export async function download(data, index = 0) {
  const [fonts] = await Promise.all([Promise.all(styles.map(([name]) => bytes(name + '.ttf'))), library()]);
  const doc = renderCV(window.jspdf.jsPDF, data, fonts, index);
  doc.save(data.profile.name.replaceAll(' ', '-') + '-' + trackKeys[index] + '-CV.pdf');
}
export function selectedJobs(data, index) {
  const order = [
    ['catalog', 'etsy', 'sites', 'job', 'field'],
    ['field', 'intern', 'job', 'sites'],
    ['catalog', 'etsy', 'field', 'job', 'sites'],
  ][index] || ['job'];
  const selected = data.experience
    .filter((r) => order.includes(r.kind))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return {
    selected: selected.length ? selected : data.experience,
    more: selected.length ? data.experience.filter((r) => !order.includes(r.kind)) : [],
  };
}

// Extra contact is only passed by an offline export. No phone field is stored by the website.
export function renderCV(PDF, data, fonts, index = 0, extraContact = '') {
  const doc = new PDF({ unit: 'pt', format: 'a4', compress: true, putOnlyUsedFonts: true });
  styles.forEach(([name, style], i) => {
    doc.addFileToVFS(name + '.ttf', fonts[i]);
    doc.addFont(name + '.ttf', 'Manrope', style);
  });
  const p = data.profile,
    t = data.tracks[index] || data.tracks[0],
    { selected, more } = selectedJobs(data, index);
  doc.setProperties({ title: p.name + ' · ' + t.title, author: p.name });
  const ink = '#181A17',
    body = '#343632',
    accent = '#A1361D',
    gray = '#54564F',
    rule = '#CCCFC7';
  const left = 42,
    right = 553,
    width = right - left;
  let y = 53;
  const mode = (size, bold = false, color = body) =>
    doc
      .setFont('Manrope', bold ? 'bold' : 'normal')
      .setFontSize(size)
      .setTextColor(color);
  function room(height) {
    if (y + height <= 793) return;
    doc.addPage();
    y = 39;
    mode(10, true, ink).text(p.name, left, y);
    y += 24;
  }
  function lines(value, size, bold = false, maxWidth = width) {
    mode(size, bold);
    return doc.splitTextToSize(value, maxWidth);
  }
  function write(text, size = 10.4, bold = false, color = body, href = '') {
    for (const line of lines(text, size, bold)) {
      room(size * 1.35);
      mode(size, bold, color);
      if (href) doc.textWithLink(line, left, y, { url: href });
      else doc.text(line, left, y);
      y += size * 1.35;
    }
  }
  function header(title) {
    room(66);
    y += 12;
    mode(12.4, true, accent).text(title, left, y);
    doc
      .setDrawColor(rule)
      .setLineWidth(0.55)
      .line(left + doc.getTextWidth(title) + 12, y - 4, right, y - 4);
    y += 20;
  }
  function links(pairs, size = 10) {
    let x = left;
    for (const [label, href] of pairs) {
      const span = mode(size, true).getTextWidth(label);
      if (span > width) {
        if (x > left) y += 16;
        write(label, size, true, ink, href);
        x = left;
        continue;
      }
      if (x + span > right) {
        x = left;
        y += 16;
      }
      room(16);
      mode(size, true, ink);
      doc.textWithLink(label, x, y, { url: href });
      doc
        .setDrawColor(gray)
        .setLineWidth(0.45)
        .line(x, y + 2, x + span, y + 2);
      x += span + 18;
    }
    if (x > left) y += 16;
  }
  function row(title, date, description, compact = false) {
    const size = compact ? 10.1 : 10.9;
    const dateWidth = mode(9.4).getTextWidth(date);
    const fit = mode(size, !compact).getTextWidth(title) + dateWidth + 12 < width;
    const height = fit ? 16 : lines(title, size, !compact).length * size * 1.35 + 15;
    const n = description ? lines(description, 10.15).length : 0;
    room(Math.min(110, height + 14 * n));
    if (fit) {
      mode(size, !compact, ink).text(title, left, y);
      mode(9.4, false, gray).text(date, right, y, { align: 'right' });
      y += compact ? 15 : 16;
    } else {
      write(title, size, !compact, ink);
      write(date, 9.4, false, gray);
    }
    if (description) write(description, 10.15);
    y += compact ? 2 : 7;
  }
  doc.setFillColor(accent).rect(left, 24, 24, 3.2, 'F');
  write(p.name, 23, true, ink);
  write(t.title, 13.7, true, accent);
  y += 2;
  write([p.location, extraContact, p.email].filter(Boolean).join('    /    '), 10.2, false, ink);
  y += 1;
  links(
    [
      ['LinkedIn', p.linkedin],
      ['GitHub', p.github],
      ...data.work
        .filter((w) => w.link)
        .slice(0, 4)
        .map((w) => [w.title, w.link]),
    ],
    9.5,
  );
  y += 6;
  write(t.summary, 10.6);
  header('İlgili deneyim');
  for (const job of selected) row(job.place + '  /  ' + job.title, job.period, job.text);
  if (more.length) {
    header('Diğer deneyimler');
    for (const job of more) row(job.place + '  /  ' + job.title, job.period, null, true);
  }
  if (t.sample) {
    header('Uygulamadan bir örnek');
    write(t.sample, 10.35);
  }
  header('Eğitim');
  for (const edu of data.education)
    row(edu.title + '  /  ' + edu.place + '  ·  ' + edu.text, edu.period, null, true);
  header('Beceri ve araçlar');
  write(t.tools, 10.3);
  if (index === 1) {
    const tech = data.certificates.filter((c) => /cisco/i.test(c.place));
    if (tech.length) {
      y += 5;
      write('Cisco   /   ' + tech.map((c) => c.title + ' (' + c.period + ')').join('  ·  '), 9.6);
    }
  }
  const total = doc.getNumberOfPages();
  for (let n = 1; n <= total; n++) {
    doc.setPage(n);
    doc.setLineWidth(0.6).setDrawColor(rule).line(left, 798, right, 798);
    mode(9, false, gray).textWithLink(p.email, left, 815, { url: 'mailto:' + p.email });
    doc.text(n + ' / ' + total, right, 815, { align: 'right' });
  }
  return doc;
}
