import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { validate, esc } from '../assets/model.js';
import { publish, production } from '../admin/publish.js';
import { renderCV } from '../assets/cv.js';
import pdf from '../assets/pdf/jspdf.umd.min.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const profile = JSON.parse(read('profil.json'));
const url = new URL('https://mebalci.github.io/Kisisel-Profil/admin/');
test('Content, local assets, external link constraints and chronology', () => {
  assert.equal(validate(profile), profile);
  assert.equal(esc('<b>"a"&'), '&lt;b&gt;&quot;a&quot;&amp;');
  for (const file of [
    'assets/ankara.webp',
    'assets/ankara-small.webp',
    'assets/projects.webp',
    'assets/mark.svg',
  ])
    assert.ok(read(file).length);
  for (const change of [
    (d) => d.chapters.reverse(),
    (d) => d.chapters.push(d.chapters.at(-1)),
    (d) => (d.projects[0].link = 'javascript:alert(1)'),
    (d) => (d.projects[0].image = 'unknown'),
    (d) => (d.profile.email = 'a@b'),
    (d) => (d.profile.github = 'http://example.org'),
    (d) => (d.profile.linkedin = 'https://user:pass@example.org'),
    (d) => (d.skills = []),
  ]) {
    const demo = structuredClone(profile);
    change(demo);
    assert.throws(() => validate(demo));
  }
});
test('Preview origins cannot publish', () => {
  assert.equal(production(url), true);
  for (const other of [
    'https://localhost/Kisisel-Profil/admin/',
    'https://mebalci.github.io/admin/',
    'http://mebalci.github.io/Kisisel-Profil/admin/',
  ])
    assert.equal(production(new URL(other)), false);
});
test('Updates use the original SHA and refuse concurrent changes without writing', async (t) => {
  const old = globalThis.fetch;
  const frame = {};
  globalThis.location = url;
  globalThis.window = { top: frame, self: frame };
  t.after(() => {
    globalThis.fetch = old;
    delete globalThis.window;
    delete globalThis.location;
  });
  const updated = structuredClone(profile);
  updated.profile.name = 'İçerik Sınaması';
  let puts = 0,
    remote = profile,
    result = 200;
  globalThis.fetch = async (path, options) => {
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    if (options.method === 'PUT') {
      puts++;
      const payload = JSON.parse(options.body);
      assert.equal(payload.sha, 'original');
      assert.equal(payload.branch, 'main');
      assert.deepEqual(JSON.parse(Buffer.from(payload.content, 'base64')), updated);
      return Response.json({ commit: { sha: 'revision' } }, { status: result });
    }
    assert.ok(path.endsWith('/contents/profil.json?ref=main'));
    return Response.json({
      sha: 'original',
      content: Buffer.from(JSON.stringify(remote)).toString('base64'),
    });
  };
  const example = ['github', 'pat', 'example'].join('_');
  await assert.rejects(publish('', profile, updated));
  assert.equal(await publish(example, profile, updated), 'revision');
  result = 409;
  await assert.rejects(publish(example, profile, updated), /değişmiş/);
  remote = updated;
  await assert.rejects(publish(example, profile, updated), /değişmiş/);
  assert.equal(puts, 2);
});
test('CV is a readable PDF and supports larger future profiles', () => {
  const fonts = ['400Regular', '700Bold'].map((kind) =>
    read('assets/pdf/Manrope_' + kind + '.ttf').toString('base64'),
  );
  const cv = renderCV(pdf.jsPDF, profile, fonts);
  assert.match(cv.output().slice(0, 8), /^%PDF/);
  assert.ok(cv.getNumberOfPages() >= 1);
  const extra = structuredClone(profile);
  extra.projects = Array.from({ length: 45 }, () => profile.projects[0]);
  assert.ok(renderCV(pdf.jsPDF, extra, fonts).getNumberOfPages() > 2);
});
