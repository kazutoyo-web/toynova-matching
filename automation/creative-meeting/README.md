# クリエイティブチーム定例 自動化

月・木 10:00 の定例について、Notionアジェンダ作成 → Slackアラート → Google Meet文字起こしからの議事録生成 → ナレッジ共有を自動化するスクリプト群。

**設計書・セットアップ手順: [`docs/creative-meeting/DESIGN.md`](../../docs/creative-meeting/DESIGN.md)**

## ジョブ一覧

| コマンド | 実行タイミング（JST） | 内容 |
|---|---|---|
| `npm run personal-alert` | 前日12:00（水・金） | 三谷さんへDMリマインド。スレッド返信が持ち込みアジェンダになる |
| `npm run team-alert` | 前日17:00（水・金） | 定例スレッドへ告知＋アジェンダURL＋事前準備依頼 |
| `npm run sync-agenda` | 当日09:00（月・木） | DMスレッド返信をNotionへ最終同期 |
| `npm run post-meeting` | 当日11:30/13:30/15:30 | 文字起こし→議事録生成→Notion→次回ページ→ナレッジ投稿 |
| `npm run inspect` | 手動 | NotionのDB構成・テンプレ構造を確認（セットアップ検証用） |

## ローカルでの動作確認

```bash
cd automation/creative-meeting
npm install

export NOTION_TOKEN=secret_xxx
export SLACK_BOT_TOKEN=xoxb-xxx
export ANTHROPIC_API_KEY=sk-ant-xxx
export GOOGLE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
export GDRIVE_TRANSCRIPT_FOLDER_ID=xxxx

npm run inspect                      # まずNotion構成を確認
DRY_RUN=1 npm run team-alert         # 書き込まずに文面確認
MEETING_DATE=2026-08-27 npm run post-meeting  # 日付を指定して実行
```

環境変数:

- `DRY_RUN=1` … Slack投稿・Notion書き込みをせずログ出力のみ
- `MEETING_DATE=YYYY-MM-DD` … 基準日を上書き（アラート系は「その日から見た次回開催日」、当日系は「その日を開催日」として扱う）
- `CLAUDE_MODEL` … 議事録生成モデルの上書き（既定: config.jsonの `claude-opus-5`）
