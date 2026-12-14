import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, chmodSync } from 'node:fs';
import { join } from 'node:path';

const version = '0.147.9';
const sums = {
  'linux-amd64': '96d367bc839b170cfc34470e41844594f4b7846a39e87850b2cb1f8c81b0d11b',
  'linux-arm64': 'f95b663657b2710fc6993aa1b31dd80cfeef57e79c37f6997ab9586a2c5e4987',
  'windows-amd64': 'b06286b2dd102a9f2347a7affc72db2234f69008df357c24bb4e722664716c20',
  'windows-arm64': '4dbda827b1ff3b0d615f1d960b33e861c6c440703d23e1b720d28b56069fea80',
  'darwin-universal': 'fce7921e954f385937c25d3f2b63830413dc9d508d731e4243f8a94aed39d25d'
};
const win = process.platform === 'win32';
const os = win ? 'windows' : process.platform;
const arch = os === 'darwin' ? 'universal' : process.arch === 'x64' ? 'amd64' : process.arch;
const target = os + '-' + arch;
if (!sums[target]) throw Error('尚未支援 ' + target);
mkdirSync('.tools', {recursive:true});
const file = `hugo_${version}_${target}.${win ? 'zip' : 'tar.gz'}`;
const archive = join('.tools', file);
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
if (!existsSync(archive) || digest(archive) !== sums[target]) {
  execFileSync(win ? 'curl.exe' : 'curl', ['-fsSL','--retry','3','--max-time','180',
    'https://github.com/gohugoio/hugo/releases/download/v' + version + '/' + file,
    '-o',archive], {stdio:'inherit'});
}
if (digest(archive) !== sums[target]) throw Error('Hugo SHA-256 mismatch');
const bin = win ? 'hugo.exe' : 'hugo';
execFileSync(win ? 'tar.exe' : 'tar',['-xf',archive,'-C','.tools',bin]);
const binary = join('.tools',bin);
if (!win) chmodSync(binary,0o755);
const installed = execFileSync(binary,['version'],{encoding:'utf8'});
if (!installed.startsWith('hugo v' + version + '-')) throw Error('Hugo version mismatch');
console.log(installed.trim());
copyFileSync('node_modules/mermaid/dist/mermaid.min.js','static/js/mermaid.min.js');
writeFileSync('.tools/version',version);
