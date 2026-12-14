import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
const [mode, ...args] = process.argv.slice(2);
const demo = mode === 'demo';
const dev = mode === 'dev' || demo;
if (!dev && mode !== 'build') throw Error('Unknown mode');
if (demo && process.env.CI) throw Error('禁止在 CI 預覽示範文章');
const exe = resolve('.tools',process.platform === 'win32' ? 'hugo.exe' : 'hugo');
if (!existsSync(exe) || !existsSync('static/js/mermaid.min.js')) throw Error('請先執行 npm run setup');
const flags = dev ? ['server','--bind','127.0.0.1','--port','1313','--disableFastRender','--renderToMemory', ...args] :
  ['--minify','--cleanDestinationDir','--panicOnWarning','--baseURL',process.env.SITE_URL || 'https://example.org/personal-blog/'];
if (demo) {
  if (!existsSync('../preview-only/posts')) throw Error('找不到 ../preview-only，請用 npm run dev');
  flags.push('--contentDir',resolve('../preview-only'), '--environment','demo');
}
const result = spawnSync(exe,flags,{stdio:'inherit'});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
