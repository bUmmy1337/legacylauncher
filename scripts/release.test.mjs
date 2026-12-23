import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRelease, verifyJar } from './release.mjs';

const manifest = {
  brand: 'legacy',
  launcher: {
    version: '1.200.11+legacy',
    description: { ru_RU: '– Первый пункт<br/> – <b>Второй</b> пункт<br/>' },
  },
  launcher_beta: { version: '1.201.0+legacy-beta' },
  bootstrap_java: { version: '1.41.0+legacy', checksum: 'a'.repeat(64) },
};

test('uses the stable launcher version and plain text release notes', () => {
  const release = parseRelease(manifest);
  assert.equal(release.version, '1.200.11');
  assert.deepEqual(release.notes, { ru: ['Первый пункт', 'Второй пункт'], en: [] });
});

test('rejects malformed, foreign and beta metadata', () => {
  for (const override of [
    { brand: 'other' }, { launcher: null }, { launcher: manifest.launcher_beta },
    { launcher: { version: '1.3.4-rc' } }, { bootstrap_java: { checksum: '../file' } },
  ]) {
    assert.throws(() => parseRelease({ ...manifest, ...override }));
  }
});

test('mismatched JAR content prevents deployment', () => {
  const checksum = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
  verifyJar(Buffer.from('abc'), checksum);
  assert.throws(() => verifyJar(Buffer.from('xyz'), checksum));
});
