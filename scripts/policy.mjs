import {parse} from 'yaml';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import MarkdownIt from 'markdown-it';
export const categories = JSON.parse(readFileSync(new URL('../data/categories.json',import.meta.url)));
export const md = new MarkdownIt({html:false});
export function walk(root) {
  const result = [];
  for (const entry of readdirSync(root,{withFileTypes:true})) {
    const p = join(root,entry.name).replaceAll('\\','/');
    if (entry.isSymbolicLink()) throw Error('禁止符號連結 '+p);
    if (entry.isDirectory()) result.push(...walk(p));
    else result.push(p);
  }
  return result;
}
export function posts() {
  return walk('content').filter(f=>{
    if(f==='content/posts/.gitkeep' && !readFileSync(f).length) return false;
    if(!/^content\/posts\/[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(f)) throw Error('非公開文章路徑 '+f);
    return true;
  });
}
export function fields(raw) {
  const parts = raw.replaceAll('\r\n','\n').match(/^---\n([\s\S]+?)\n---\n([\s\S]+)$/);
  if (!parts) throw Error('缺少 YAML front matter 或內文');
  return {meta:parse(parts[1],{maxAliasCount:0}), body:parts[2]};
}
const sections = {
  technical:['整體架構','核心觀念','運作原理','實際指令','驗證方法','常見錯誤','延伸觀念'],
  research:['核心論點','事實與數據','正面與反面證據','因果關係','成立條件','失效條件','個人觀點','原始資料來源'],
  essay:[]
};
const validDate = s => typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export function validate(raw) {
  const {meta:m,body} = fields(raw);
  if (m.draft!==false || m.visibility!=='public') throw Error('只接受明確標示 public 且 draft 為 false 的文章');
  const allowed = ['title','description','date','lastmod','draft','visibility','featured','categories','tags','format','cover'];
  if (Object.keys(m).some(k=>!allowed.includes(k))) throw Error('含未允許的欄位');
  if (m.featured !== undefined && typeof m.featured!=='boolean') throw Error('featured 須為布林值');
  if (!validDate(m.date) || !validDate(m.lastmod) || m.date>m.lastmod || m.lastmod>new Date().toISOString().slice(0,10)) throw Error('日期格式或順序錯誤，日期依 UTC');
  if (!Array.isArray(m.categories) || m.categories.length!==1 || !categories.some(c=>c.id===m.categories[0])) throw Error('分類錯誤');
  if (!['chip',...categories.map(c=>c.cover)].includes(m.cover)) throw Error('無效的封面');
  if (![m.title,m.description,body].every(t=>typeof t==='string' && /[\u3400-\u9fff]/u.test(t)) ||
      !Array.isArray(m.tags) || !m.tags.length || m.tags.some(t=>typeof t!=='string'||!t.trim()||/[#/?\\]/.test(t))) throw Error('請檢查標題、說明、內文與標籤');
  if (!Object.hasOwn(sections,m.format)) throw Error('未知文章類型');
  const tokens = md.parse(body,{});
  const heads=tokens.flatMap((t,i)=>t.type==='heading_open' && t.tag==='h2' ? [tokens[i+1].content] : []);
  for (const name of sections[m.format]) if (!heads.includes(name)) throw Error('缺少段落 '+name);
  if (m.format==='technical' && !tokens.some(t=>t.type==='fence' && t.info!=='mermaid')) throw Error('缺少指令區塊');
  if (m.format==='research' && !/\]\(https:\/\/[^)]+\)/.test(body.split('## 原始資料來源').at(-1))) throw Error('缺少原始來源連結');
  if (/(投資|職涯|人生|持倉|個人資產|理財|薪資|LocalOnly|\b(?:investment|career|portfolio)\b)/iu.test(raw)) throw Error('非公開主題');
  if (/\[\[|obsidian:\/\/|file:\/\/|\.obsidian|personal-knowledge-wiki|待填|TODO|待查證|私人筆記|未審閱|未核准|草稿專用/i.test(raw)) throw Error('出現私人連結或未完成標記');
  if (/{{[<%]/.test(body.replace(/{{< diagram "[a-z0-9-]+" "[^"\n]+" >}}/g,''))) throw Error('未核准的 Hugo shortcode');
  return m;
}
export const sensitive = text => /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-(?:proj-)?)[a-z0-9_-]{18,}|AKIA[A-Z0-9]{16}|(?:api[_ -]?key|password|access[_-]?token|client[_-]?secret|密碼|帳號|資產淨值|持倉金額)\s*[:=：]\s*["']?[^\s"']{3,}|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:^|\D)09\d{2}[- ]?\d{3}[- ]?\d{3}(?!\d)|(?:^|\D)\d{4}[- ]\d{4}[- ]\d{4}[- ]\d{4}(?!\d)/im.test(text);
