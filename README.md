# 研序 · Hugo 公開部落格

這個 Git 儲存庫可獨立建置。文章、搜尋與 RSS 全部來自 `content/posts/`。正式環境初始為空站。沒有自動抓取私人檔案的程式，AI 草稿不得放入本倉庫的任何分支。

## 安裝與預覽

準備 Git、Node.js 24 LTS、npm、curl 和 tar。Windows 11、macOS、Linux 可用。以下在本儲存庫根目錄執行。

```bash
npm ci --ignore-scripts
npm run setup
npm run dev
```

開啟 <http://localhost:1313/personal-blog/>。Ctrl+C 停止。安裝器核對各平台 Hugo 0.147.9 的 SHA-256。Mermaid 12.4.1 從鎖版套件複製，只有含圖表的頁面會載入。若使用完整入門包，`npm run demo` 可讀取相鄰的示範目錄，只在記憶體預覽。CI 禁止該模式。

## 目錄

```text
content/posts/                  已經過初審，可供所有人閱讀的單篇 Markdown
data/categories.json            分類名稱與預設封面
layouts/                        Hugo 首頁、索引、文章頁、404、全文索引與圖表
static/art/                     黑白插圖和社群分享圖
static/css/  static/js/         響應式樣式、搜尋、夜間模式與 Mermaid
scripts/                        安裝、內容檢查、外部連結、掃描、建置、驗證、審閱
tests/                          內容與部署條件測試
.github/workflows/pages.yml     PR 建置與 main 部署
hugo.toml                       網站名稱、語言、SEO、分類與相關文章
public/                         可重建輸出，不加入 Git
```

## 撰寫文章

用小寫英文字母、數字及連字號命名，如 `content/posts/pod-lifecycle.md`。月日補零，日期使用 UTC。所有分支都能被公開讀取，請先在私人環境完成內容與圖片審查。以下是欄位範例，正文由作者自行核實。

```yaml
---
title: "從請求到回應的三個觀察點"
description: "以一個 Web 請求追蹤系統邊界。"
date: 2026-01-01
lastmod: 2026-01-01
categories: ["Systems Thinking"]
tags: ["系統設計", "觀測"]
cover: orbit
format: essay
featured: false
draft: false
visibility: public
---
```

- 分類可用 `Technology`、`Engineering`、`Systems Thinking`。封面可用 `chip`、`grid`、`stack`、`orbit`。全站最多一篇 `featured: true`，未選時使用最新文章。
- 正文從二級標題開始。`technical`、`research` 使用 AGENTS.md 中列出的二級標題。前者必須附指令區塊，後者須在「原始資料來源」提供 Markdown 格式的 HTTPS 連結。`essay` 適合短文。
- 網站根目錄下的相對連結會因 GitHub Pages 子路徑而變化。文章間可寫 `[另一篇](../other-post/)`。標記語言的程式碼區塊由 Hugo Chroma 處理，`mermaid` 由本機 JavaScript 渲染。
- 架構圖先檢查授權及中繼資料，再把 `name.svg` 和 `name.png` 放到 `static/diagrams/`，正文寫 `{{< diagram "name" "圖說" >}}`。讀者可以下載 PNG。附件須在已審核的網站分支另行提交。
- 首頁可切換網格與清單。按 `/` 開啟全文搜尋，支援中文連續字串、多個空白分隔關鍵字、標籤與英文分類。Esc 關閉。RSS 為站台的 `index.xml`。

## 送審與部署

1. 執行 `npm run ci`，依序執行 Hugo 安裝校驗、Markdown 與文章政策、外部來源、敏感資訊、單元測試、建置及產物檢查。外站封鎖或逾時會停止流程。先處理失效來源，不要略過檢查。
2. 用新的分支送 PR。禁止把憑證加入內容、腳本、日誌或靜態檔，往後新增 API 請使用 GitHub Actions Secrets。此版僅使用工作流程短效權杖。
3. GitHub Pages 的來源選 GitHub Actions。main 啟用保護，要求 PR、Validate 通過、最新基底、禁止強推與刪除。預設要求一位獨立協作者核准最新提交，建立一般 merge commit。首次建立 main 僅建置，不發布。
4. 個人維護者若使用外層設定工具的 `--solo`，可於檢視差異後在 PR 的 Conversation 單獨留言 `核准發布 完整的40位head提交SHA`。請在合併前貼上真正的 SHA。取消時留言 `取消發布 完整的40位head提交SHA`。僅接受儲存庫擁有者對最新提交的決定。此模式的留言檢核在合併後執行，漏寫時不部署，需另開修正 PR。AI 不得代為留言。
5. 選 Create a merge commit。禁止 Squash 與 Rebase。推入 main 後工作流程重新建置，檢查 PR、合併父節點及核准版本，只上傳 `public/`。部署工作只有 Pages 寫入與 OIDC 簽發權限。使用 GitHub 預設專案網址，若使用自訂網域，需一併調整工作流程中的 SITE_URL。
6. 上線後確認 Actions 的 deployment URL、手機、標籤、RSS 與搜尋。要回退請用 Revert PR 經同一流程發布。公開歷史無法保證完全撤回，機密一旦暴露要先撤銷憑證。

```bash
git switch -c article/my-topic
npm run ci
git add content/posts/my-topic.md
git commit -m "Publish reviewed article"
git push -u origin article/my-topic
gh pr create --base main --fill
gh pr view --json headRefOid --jq .headRefOid
```

## 維護與限制

- 更改站名時調整 `hugo.toml`、簡介、社群圖片與品牌標題。新增分類也要檢查稿件篩選規範。
- GitHub Actions 額外使用 Gitleaks 8.28.0 掃描提交歷史。自動檢查無法判斷所有個資、圖片文字、研究品質或真實人類身分。保護帳號，不要讓自動程式持有審閱者的授權。
- `npm run build` 單獨執行只產出本機檔案。完整驗收用 `npm run ci`。手動建置若未設定 SITE_URL，使用測試網域 example.org。

## Release 1.0

首次正式部署公開學習部落格。
