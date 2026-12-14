import {execFileSync} from 'node:child_process';
import {readFileSync,lstatSync,existsSync} from 'node:fs';
import {sensitive} from './policy.mjs';
const files = execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
for (const file of files) {
  if (!existsSync(file)) continue;
  if (lstatSync(file).isSymbolicLink() || /(^|\/)(\.env|\.obsidian|private|drafts|node_modules|\.tools|public|preview-only)(\.|\/|$)|\.(pem|p12|key|zip|pdf|docx|xlsx)$/i.test(file)) throw Error('禁止提交 '+file);
  if (file.endsWith('.png')) {
    const buf=readFileSync(file);
    if(buf.subarray(1,4).toString()!=='PNG' || /(?:tEXt|iTXt|eXIf|zTXt)/.test(buf.toString('latin1'))) throw Error('PNG 格式或中繼資料需檢查 '+file);
    continue;
  }
  const text=readFileSync(file,'utf8');
  if (text.includes('\0') || sensitive(text)) throw Error('疑似敏感資料，請在本機檢查 '+file);
}
console.log('敏感字串與禁止路徑檢查通過');
