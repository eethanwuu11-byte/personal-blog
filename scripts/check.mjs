import {posts,walk,validate} from './policy.mjs';
import {readFileSync} from 'node:fs';
let featured = 0;
const pages=posts();
for (const file of pages) {
  try {
    const meta=validate(readFileSync(file,'utf8'));
    if(meta.featured) featured++;
  } catch (e) { throw Error(file+' '+e.message); }
}
if (featured>1) throw Error('只允許一篇精選文章');
for (const path of walk('static')) {
  if (!/^static\/(?:(?:art|diagrams)\/[a-z0-9-]+\.(?:svg|png)|css\/site\.css|js\/(?:theme|site|mermaid\.min)\.js)$/.test(path)) throw Error('非允許的公開檔案 '+path);
  if (path.endsWith('.svg') && /<script|<foreignObject|\son[a-z]+=|href\s*=|<!ENTITY/i.test(readFileSync(path,'utf8'))) throw Error('SVG 不允許可執行內容與外部引用');
}
console.log('內容和靜態檔案檢查通過，公開文章 '+pages.length+' 篇');
