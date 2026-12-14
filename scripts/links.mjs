import {md,posts,fields} from './policy.mjs';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
const seen=new Set();
async function check(link, depth=0) {
  if (depth>5) throw Error('過多重新導向');
  const url=new URL(link);
  if(url.protocol!=='https:' || url.username || url.password || url.port || isIP(url.hostname) || !url.hostname.includes('.')) throw Error('外部連結限公用 HTTPS');
  const {address}=await lookup(url.hostname,{family:4});
  if (/^(0|10|127|169\.254|172\.(1[6-9]|2\d|3[01])|192\.168|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])|2[2-5]\d)\./.test(address)) throw Error('拒絕非公用位址');
  const data=execFileSync(process.platform==='win32'?'curl.exe':'curl',
    ['-q','-sS','--resolve',url.hostname+':443:'+address,'--retry','1','--max-time','18','-o',process.platform==='win32'?'NUL':'/dev/null','-w','%{http_code} %{redirect_url}',url.href],
    {encoding:'utf8',stdio:['ignore','pipe','ignore']});
  const [status,redirect]=data.trim().split(' ');
  if(+status>=300 && +status<400 && redirect) return check(redirect, depth+1);
  if(+status<200||+status>=300) throw Error('HTTP '+status);
}
for(const file of posts()){
  const tokens=md.parse(fields(readFileSync(file,'utf8')).body,{});
  for(const node of tokens.flatMap(t=>t.children||[])){
    const href=node.attrGet('href')||node.attrGet('src');
    if(!href || seen.has(href)) continue;
    if(!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) continue;
    try { await check(href); }
    catch { throw Error(file+' 外部連結檢查失敗，請在本機核對來源與可用性'); }
    seen.add(href);
  }
}
console.log('已檢查外部來源 '+seen.size+' 個，站內連結於建置後檢查');
