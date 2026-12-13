import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { validate, esc } from '../assets/model.js';
import { publish, production } from '../admin/publish.js';
import { renderCV } from '../assets/cv.js';
import { matchScore, weights, variants, resolve, route } from '../assets/demo.js';
import { angleFor } from '../assets/instrument.js';
import { snake } from '../assets/snake.js';
import pdf from '../assets/pdf/jspdf.umd.min.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const profile = JSON.parse(read('profil.json'));
const url = new URL('https://mebalci.github.io/Kisisel-Profil/admin/');
test('Content, local assets, external link constraints and chronology', () => {
  assert.equal(validate(profile), profile);
  assert.equal(esc('<b>"a"&'), '&lt;b&gt;&quot;a&quot;&amp;');
  for (const file of [
    'assets/mb06.webp',
    'assets/base.woff2',
    'assets/local.woff2',
    'assets/hand.woff',
    'assets/grain.svg',
    'assets/caret.svg',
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

test('First release backups can be opened without obsolete demo types', () => {
  const old = structuredClone(profile);
  delete old.profile.lead;
  for (const project of old.projects) project.image = 'shared';
  const migrated = validate(old);
  assert.match(migrated.profile.lead, /Bilgisayar Mühendisi/);
  assert.equal(migrated.projects.find((p) => p.title === 'Kayıp Eşya Platformu')?.image, 'lost');
  assert.equal(migrated.projects.find((p) => p.title === 'GEZENTİ')?.image, 'map');
  assert.equal(migrated.projects.find((p) => p.title === 'ÖzkanWood')?.image, 'code');
});
test('Same city is required and losing a colour match can drop a listing below 0.90', () => {
  const keys = Object.keys(weights);
  assert.equal(matchScore(false, keys, 1), null);
  assert.equal(matchScore(true, keys, 1), 1);
  assert.equal(matchScore(true, keys, 0.82), 0.946);
  assert.equal(
    matchScore(
      true,
      keys.filter((k) => k !== 'renk'),
      0.82,
    ),
    0.896,
  );
  assert.equal(matchScore(true, [], 0.5), 0.15);
});
test('The XML picker skips ambiguous and conflicting identifiers', () => {
  assert.equal(resolve(variants, { producer_code: '6030' }), 'ambiguous_match');
  assert.equal(resolve(variants, { producer_code: '????' }), 'not_found');
  assert.equal(resolve(variants, { barcode: '111', code: 'K-02' }), 'conflicting_identifiers');
  assert.equal(resolve(variants, { barcode: '111', code: 'K-01' }), variants[0]);
  assert.equal(resolve(variants, { source_id: '202' }), variants[1]);
  assert.equal(resolve(variants, { barcode: '222', code: 'missing' }), variants[1]);
});
test('The map follows the order of selected stops and handles clearing them', () => {
  assert.deepEqual(route([]), { names: [], path: '' });
  assert.deepEqual(route([2, 0, 3]).names, ['Kuğulu Park', 'Anıtkabir', 'Ankara Kalesi']);
  assert.equal(route([0, 1]).path, '64,102 183,155');
});
test('The dial moves through a fixed arc for different timeline lengths', () => {
  for (const end of [1, 5, 15]) {
    assert.equal(angleFor(0, end), -137.5);
    assert.equal(angleFor(end, end), 137.5);
    for (let n = 1; n <= end; n++) assert.ok(angleFor(n, end) > angleFor(n - 1, end));
  }
});
test('Snake resists reverse movement, pauses in the background and stops at the edge', () => {
  const ctx = { clearRect() {}, fillRect() {}, strokeRect() {}, fillText() {} };
  const game = snake(ctx);
  game.turn('ArrowLeft');
  assert.equal(game.running, false);
  game.turn('ArrowRight');
  assert.equal(game.running, true);
  game.pause(true);
  game.pause(true);
  assert.equal(game.running, false);
  game.turn('ArrowUp');
  for (let step = 1; step <= 8; step++) game.paint(step * 250);
  assert.equal(game.finished, true);
});
