import {parseHTML,DOMParser} from 'linkedom';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {posts,walk,sensitive} from './policy.mjs';
const base = new URL(process.env.SITE_URL || 'https://example.org/personal-blog/');
const read=f=>readFileSync(f,'utf8');
const files=walk('public');
const expected=posts().map(f=>f.slice(8,-3)+'/').sort();
const same=(x,y)=>JSON.stringify(x.slice().sort())===JSON.stringify(y.slice().sort());
for (const file of ['index.html','index.xml','index.json','sitemap.xml','robots.txt','404.html','categories/index.html','tags/index.html','js/mermaid.min.js']) {
  if(!statSync('public/'+file).size) throw Error('空檔案 '+file);
}
const index=JSON.parse(read('public/index.json'));
const local=url=>decodeURIComponent(url.pathname.slice(base.pathname.length));
function resolve(url) {
  if(url.origin!==base.origin || !url.pathname.startsWith(base.pathname)) throw Error('逸出站台路徑 '+url.pathname);
  const rel=local(url);
  if(rel.includes('..') || rel.includes('\\')) throw Error('不合法路徑');
  const file=join('public',rel,rel.endsWith('/')||!rel?'index.html':'');
  if (!existsSync(file)||!statSync(file).isFile()) throw Error('站內連結失效 '+file);
  if (url.hash.length>1 && file.endsWith('.html') && !parseHTML(read(file)).document.getElementById(decodeURIComponent(url.hash.slice(1)))) throw Error('錨點失效 '+url.hash);
  return rel;
}
if(!same(expected,index.map(p=>resolve(new URL(p.url,base))))) throw Error('全文索引不完整');
const xml=(f,q)=>[...new DOMParser().parseFromString(read(f),'text/xml').querySelectorAll(q)].map(el=>resolve(new URL(el.textContent,base)));
if (!same(expected,xml('public/index.xml','item > link'))) throw Error('RSS 清單不符');
const sitemap=xml('public/sitemap.xml','loc');
if (!expected.every(slug=>sitemap.includes(slug))) throw Error('Sitemap 遺漏文章');
let links=0;
for (const file of files) {
  const rel=file.slice(7);
  if (!/^(?:(?:index\.(?:html|json|xml)|sitemap\.xml|robots\.txt|404\.html)|(?:categories|tags|posts)\/(?:[^/]+\/)?index\.html)$/.test(rel) && !existsSync('static/'+rel)) throw Error('未預期的輸出 '+file);
  if (/^posts\//.test(rel) && !expected.includes(rel.replace('index.html',''))) throw Error('未列入公開清單 '+file);
  if (!/\.(html|xml|json)$/.test(file)) continue;
  const content=read(file);
  if (/personal-knowledge-wiki|preview-only|obsidian:\/\/|\.obsidian|未審閱/.test(content) || sensitive(content)) throw Error('可疑輸出 '+file);
  if (!file.endsWith('.html')) continue;
  const {document}=parseHTML(content);
  if(!document.querySelector('title') || !document.querySelector('link[rel=canonical]') || !document.querySelector('meta[name=description]')) throw Error('缺少 SEO '+file);
  const page=new URL(rel.replace(/index\.html$/,''),base);
  for (const el of document.querySelectorAll('[href],[src],meta[property="og:image"]')) {
    const val=el.getAttribute('href')||el.getAttribute('src')||el.getAttribute('content');
    if(!val) throw Error('空連結 '+file);
    const target=new URL(val,page);
    if (target.origin!==base.origin) {
      if (target.protocol!=='https:' || el.localName!=='a') throw Error('非站內資源 '+file);
      continue;
    }
    resolve(target);
    links++;
  }
}
console.log('建置驗證通過，'+expected.length+' 篇文章，'+files.length+' 個檔案，'+links+' 個站內連結與資源');
