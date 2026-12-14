export function reviewed(pr,reviews,sha,parents,repo,comments=[]) {
  if (!pr || !pr.merged_at || pr.merge_commit_sha!==sha || pr.base.ref!=='main' ||
      pr.base.repo.full_name!==repo || parents.length!==2 || parents[1]!==pr.head.sha) return false;
  const latest=new Map();
  for(const r of reviews) {
    if (r.user?.type!=='User' || r.user.login===pr.user.login ||
      !['OWNER','MEMBER','COLLABORATOR'].includes(r.author_association) ||
      !['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state)) continue;
    latest.set(r.user.login,r);
  }
  const values=[...latest.values()];
  if (values.some(r=>r.state==='CHANGES_REQUESTED')) return false;
  if (values.some(r=>r.state==='APPROVED' && r.commit_id===pr.head.sha)) return true;
  const owner=repo.split('/')[0];
  const decisions=comments.filter(c=>c.user?.type==='User' && c.user.login===owner &&
    c.author_association==='OWNER' && !c.performed_via_github_app &&
    Date.parse(c.updated_at)<=Date.parse(pr.merged_at) &&
    ['核准發布 '+pr.head.sha, '取消發布 '+pr.head.sha].includes(c.body?.trim()));
  return decisions.at(-1)?.body.trim()==='核准發布 '+pr.head.sha;

}
if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const {GITHUB_REPOSITORY:repo,GITHUB_SHA:sha,GITHUB_TOKEN:token,GITHUB_REF:ref}=process.env;
  if(!token || ref!=='refs/heads/main') throw Error('Only main can deploy');
  async function api(path) {
    const res=await fetch('https://api.github.com/repos/'+repo+path,{
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}
    });
    if(!res.ok) throw Error('Review API failed '+res.status);
    return res.json();
  }
  const commit=await api('/commits/'+sha);
  const head=await api('/commits/main');
  if(head.sha!==sha) throw Error('A newer main exists');
  const prs=await api('/commits/'+sha+'/pulls');
  const pr=prs.find(p=>p.merge_commit_sha===sha && p.base.ref==='main');
  if (!pr) throw Error('Missing merged PR');
  const reviews=[];
  for(let page=1;;page++){
    const batch=await api('/pulls/'+pr.number+'/reviews?per_page=100&page='+page);
    reviews.push(...batch);
    if(batch.length<100) break;
  }
  const comments=[];
  if(process.env.ALLOW_OWNER_REVIEW==='true'){
    for(let page=1;;page++){
      const batch=await api('/issues/'+pr.number+'/comments?per_page=100&page='+page);
      comments.push(...batch);
      if(batch.length<100) break;
    }
  }
  if(!reviewed(pr,reviews,sha,commit.parents.map(p=>p.sha),repo,comments)) throw Error('Missing human approval of the exact PR revision');
  console.log('核准紀錄符合要求 PR #'+pr.number);
}
