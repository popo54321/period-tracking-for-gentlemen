// Gathers what goes into the Android app: the files in the offline list of sw.js, which are the whole web app.
//   node android/tools/stage.mjs <folder>          fills the folder and prints "<version> <build number> <app id>"
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = new URL('../..', import.meta.url).pathname;
const read = (name) => readFileSync(join(root, name), 'utf8');

const version = process.env.TEST_VERSION || read('js/edition/edition.js').match(/version: '(\d+\.\d+\.\d+)'/)[1];
const [major, minor, patch] = version.split('.').map(Number);
if (minor > 99 || patch > 99) throw new Error(`${version} has no room in the build number`);
// Phones refuse an update whose build number isn't higher, so it comes from the version and can't be forgotten.
const build = major * 10000 + minor * 100 + patch;
const app = read('android/AndroidManifest.xml').match(/package="([\w.]+)"/)[1];
const shell = Number(read('android/shell-version'));

const folder = process.argv[2];
rmSync(folder, { recursive: true, force: true });
const files = [...read('sw.js').match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']+)'/g)].map(([, name]) => name);
for (const name of files) {
  mkdirSync(dirname(join(folder, name)), { recursive: true });
  cpSync(join(root, name), join(folder, name));
}
if (process.env.TEST_VERSION) {
  const edition = join(folder, 'js/edition/edition.js');
  writeFileSync(edition, readFileSync(edition, 'utf8').replace(/version: '[\d.]+'/, `version: '${version}'`));
}
if (process.env.TEST_BROKEN) writeFileSync(join(folder, 'js/main.js'), "throw new Error('broken on purpose');\n");
writeFileSync(join(folder, 'page.json'), `${JSON.stringify({ app, version, shell })}\n`);
console.log(version, build, app);
