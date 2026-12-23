import { createHash } from 'node:crypto';
import { copyFile, mkdir, writeFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const domains = ['llaun.ch', 'legacylauncher.ru'];

function notes(text) {
  return typeof text === 'string'
    ? text.split(/<br\s*\/?>|\r?\n/i)
        .map(line => line.replace(/<[^>]*>/g, '').trim().replace(/^[–—-]\s*/, ''))
        .filter(Boolean).slice(0, 20)
    : [];
}

export function parseRelease(manifest) {
  // "launcher_beta" and "bootstrap_java" have independent version numbers.
  const { brand, launcher, bootstrap_java: bootstrap } = manifest;
  const stable = /^(\d+\.\d+\.\d+(?:\.\d+)?)(?:\+legacy)?$/.exec(launcher?.version);
  if (brand !== 'legacy' || !stable || !/^[a-f0-9]{64}$/.test(bootstrap?.checksum)) {
    throw new Error('Invalid stable release metadata');
  }

  return {
    version: stable[1],
    notes: {
      ru: notes(launcher.description?.ru_RU),
      en: notes(launcher.description?.en_US),
    },
    bootstrapSha256: bootstrap.checksum,
  };
}

export function verifyJar(bytes, checksum) {
  if (createHash('sha256').update(bytes).digest('hex') !== checksum) {
    throw new Error('LegacyLauncher.jar SHA-256 mismatch');
  }
}

async function fromOfficialHosts(subdomain, path, read) {
  for (const domain of domains) {
    const url = 'https://' + subdomain + '.' + domain + '/legacy/' + path;
    try {
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return await read(response);
    } catch (error) {
      console.warn(url, error.message);
    }
  }
  throw new Error('No valid response from the official ' + subdomain + ' servers');
}

async function sync(build) {
  const release = await fromOfficialHosts('bootstrap', 'bootstrap.json',
    async response => parseRelease(await response.json()));

  if (build) {
    const { bootstrapSha256: sha } = release;
    const jar = await fromOfficialHosts('updates', 'bootstrap/' + sha + '.jar', async response => {
      const bytes = new Uint8Array(await response.arrayBuffer());
      verifyJar(bytes, sha);
      return bytes;
    });
    await mkdir('_site/downloads', { recursive: true });
    await writeFile('_site/downloads/LegacyLauncher.jar', jar);
    release.mirroredJar = true;
    for (const file of ['index.html', 'style.css', 'app.js', 'landscape.js', 'CNAME']) {
      await copyFile(file, '_site/' + file);
    }
    await cp('assets', '_site/assets', { recursive: true });
  }

  // A local script also works when the preview is opened directly via file://.
  const data = JSON.stringify(release, null, 2);
  await writeFile(build ? '_site/release.js' : 'release.js', 'window.legacyRelease = ' + data + ';\n');
  if (build) await writeFile('_site/release.json', data + '\n');
  console.log('Legacy Launcher stable ' + release.version + (build ? ' · JAR verified' : ''));
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  await sync(process.argv.includes('--build'));
}
