# AI・制作ツール比較 — 静的サイト MVP

## 必要環境

Node.js 20.19 以上（22 LTS 以降を推奨）、npm。

```bash
npm install
npm run build
npm run preview
```

開発時は `npm run dev`。ブラウザーで表示されたローカルURLを開いてください。
単体・データ整合テストは `npm test`。

## GitHub Pages へのデプロイ

設定済みの公開URL： https://boss-woof.github.io/

対象リポジトリ名は `boss-woof.github.io`。GitHubアカウントまたは組織名が `boss-woof` であることが前提です。リポジトリの Settings → Pages → Build and deployment → Source で **GitHub Actions** を選択し、同梱の `.github/workflows/deploy.yml` を利用してください。main ブランチへの push または手動実行で公開できます。

### 公開リポジトリの場合（推奨）

原本の `tools.json` には公開ページに不要な項目も含まれるため、**公開リポジトリにZIPやソース一式をそのままコミットしないでください。** 公開用の空のリポジトリには、次の2つだけを配置します。

- ビルド済みの `dist/` フォルダ（フォルダごと、隠しファイル `.nojekyll` と `_astro/` を含む）
- `.github/workflows/deploy.yml`

ワークフローはソースがない場合は同梱の公開用成果物を使用し、`dist/` のみを公開します。更新時は手元で再ビルドした `dist/` に差し替えます。

### 非公開リポジトリの場合

GitHub Pages を非公開リポジトリで利用可能なプラン・設定の場合は、ソース一式をリポジトリに配置しても構いません（`node_modules/`、`dist/` はコミット不要）。ワークフローが `npm ci`・テスト・静的ビルドを行い、公開用成果物だけをデプロイします。

参考： [GitHub Pages の公開方法](https://docs.github.com/ja/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) ／ [Astro の GitHub Pages ガイド](https://docs.astro.build/ja/guides/deploy/github/)

他の静的ホスティングへデプロイする場合も公開対象は **dist/** のみです。サーバー処理・データベース・APIキーは不要です。

## データ差し替え

- `src/data/site_config.json`：リーフグリーンのテーマ・公開URL・Xアカウント・編集部名を設定済み。名称、テーマ、メタ情報、PR文言、免責、通貨設定、機能フラグを参照します。メールアドレスは未指定のため null のままです。
- `src/data/tools.json`：受領時の原本をそのまま格納。追加・更新後は再ビルドしてください。詳細URLは `slug` を使用（現行の全11件は id と一致）。
- 公式リンクは承認済みの `affiliate.affiliate_url_placeholder` が空の間、公式サイトへ遷移します。値が入った際に該当箇所の開示を表示します。
- 公開用に必要な項目だけをHTML・ブラウザー用JSONに渡しています。**src/ やZIP自体を公開ホスティングに置かないでください。**
- 価格データは受領時点のものです。公式情報と照合のうえ更新してください。
- ブランドアイコン・OG画像は `brand.logoPath`、`brand.faviconPath`、`meta.ogImagePath` から差し替えできます。SVG版と、ソーシャルサイトで広く表示できるPNG版のOG画像を同梱しています。

## 比較・診断・計算仕様

- 比較は diagnostic_axes に基づき用途、レベル、無料枠、無料商用、日本語UIを組み合わせて絞り込み。null は「未確認」、無料枠そのものがない場合は無料商用を「対象外」と表示します。有料入口料金は diagnostic_axes.entry_paid_price を参照。為替未設定時は通貨別に並べ替えます。
- 診断は用途一致 10 点、レベル一致 3 点（中級者に初心者向け候補を提案する場合 1 点）、無料・有料の希望一致 4 点、日本語UI重視かつ一致 4 点。条件不一致も明記し、同点はデータ掲載順です。
- シミュレーターの月額相当は monthly_price または annual_monthly_price を使用。per_person_per_month のみ人数を乗じ、年間相当は12倍します。年額の丸め、月額上限・長期契約・前払い・税込/税抜の差があるため実際の請求額とは異なります。
- null / custom / one_time は合算しません。無料枠の説明に無料利用があっても、plans に数値プランがない場合は架空の料金を追加せず、詳細ページの記載で案内します。
- 為替未設定の間は各通貨を個別合算し、対象通貨のすべての必要レートが設定されている場合のみ参考円換算を表示します。
- JavaScriptを切っても比較一覧・詳細ページは閲覧できます。
