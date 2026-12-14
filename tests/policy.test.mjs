import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,sensitive} from '../scripts/policy.mjs';
import {reviewed} from '../scripts/approval.mjs';
const post=`---
title: 系統觀察
description: 系統邊界
date: 2025-05-05
lastmod: 2025-05-05
draft: false
visibility: public
categories: [Engineering]
tags: [系統設計]
cover: stack
format: essay
---
## 系統

測試文章
`;
test('single public post',()=>assert.equal(validate(post).cover,'stack'));
for(const [from,to] of [['public','private'],['public','demo'],['false','true'],['Engineering','Other'],['essay','technical'],['essay','research'],['系統觀察','[[internal]]'],['description:','url:'],['系統觀察','待填']]){
  test('reject '+to,()=>assert.throws(()=>validate(post.replace(from,to))));
}
test('synthetic credential',()=>assert(sensitive('sk-'+'x'.repeat(30))));
test('synthetic personal data',()=>assert(sensitive('user'+'@'+'example.org')));
const pr={merged_at:'date',merge_commit_sha:'merge',base:{ref:'main',repo:{full_name:'a/b'}},head:{sha:'topic'},user:{login:'author'}};
const review={user:{type:'User',login:'reader'},author_association:'COLLABORATOR',state:'APPROVED',commit_id:'topic'};
const ok=(rs,ps=['base','topic'])=>reviewed(pr,rs,'merge',ps,'a/b');
test('latest reviewed merge',()=>assert(ok([review])));
test('unreviewed or direct push',()=>assert(!ok([])&&!ok([review],['base'])));
test('stale approval',()=>assert(!ok([{...review,commit_id:'old'}])));
test('dismissed review',()=>assert(!ok([review,{...review,state:'DISMISSED'}])));
test('self or bot approval',()=>assert(!ok([{...review,user:pr.user}])&&!ok([{...review,user:{login:'bot',type:'Bot'}}])));
test('self review as User',()=>assert(!ok([{...review,user:{type:'User',login:'author'}}])));
const ownerComment={user:{type:'User',login:'a'},author_association:'OWNER',body:'核准發布 topic',updated_at:'2025-01-01'};
const solo=c=>reviewed({...pr,merged_at:'2025-01-02'},[],'merge',['base','topic'],'a/b',c);
test('manual owner approval for solo publication',()=>assert(solo([ownerComment])));
test('owner decision revoked or stale',()=>assert(!solo([ownerComment,{...ownerComment,body:'取消發布 topic'}])&&!solo([{...ownerComment,body:'核准發布 old'}])));
test('ignore post-merge and app comments',()=>assert(!solo([{...ownerComment,updated_at:'2025-01-03'}])&&!solo([{...ownerComment,performed_via_github_app:{}}])));
test('local-only subjects are rejected',()=>assert.throws(()=>validate(post+'LocalOnly')));
