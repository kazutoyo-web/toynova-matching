// 【当日11:30/13:30/15:30 JST（月・木）】MTG後処理
// 1. Google DriveからMeet文字起こしを取得
// 2. Claudeで議事録・決定事項・ネクスト・ナレッジ投稿を生成
// 3. 当日のNotionページへ書き込み
// 4. 次回ページを作成し決定事項・ネクストを引き継ぎ
// 5. ナレッジチャンネルへ投稿
// 文字起こしが未生成なら何もせず終了し、次のcronで再試行される（冪等）
import {
  CONFIG, DRY_RUN, log, meetingDateIfToday, nextMeetingDate, requireEnv, resolveBaseDate, ymd,
} from "../lib/util.mjs";
import * as notion from "../lib/notion.mjs";
import * as slack from "../lib/slack.mjs";
import * as google from "../lib/google.mjs";
import { summarizeMeeting } from "../lib/claude.mjs";
import { ensureMeetingPage, findMeetingPage, knowledgePostText, meetingLabel } from "../lib/meeting.mjs";

requireEnv("NOTION_TOKEN", "SLACK_BOT_TOKEN", "ANTHROPIC_API_KEY", "GOOGLE_SERVICE_ACCOUNT_JSON");

const { B } = notion;
const SEC = CONFIG.notion.sections;
const MATCH = CONFIG.notion.sectionMatch;

const base = resolveBaseDate();
const date = meetingDateIfToday(base);
if (!date) {
  log(`本日(${ymd(base)})は開催日ではないためスキップします`);
  process.exit(0);
}

let page = await findMeetingPage(date);
if (!page) {
  log("当日ページが存在しないため作成します（アラートが動いていなかった可能性）");
  page = await ensureMeetingPage(date);
} else {
  page = { id: page.id, url: page.url };
}

// --- 冪等性チェック ---
const minutesDone = await notion.sectionHasContent(page.id, MATCH.minutes);
let knowledgeDone = false;
try {
  const bot = await slack.botUserId();
  const msgs = await slack.history(CONFIG.slack.knowledgeChannelId, { limit: 30 });
  const todayStart = String(Math.floor((date.getTime() - 9 * 3600 * 1000) / 1000)); // JST 0:00
  knowledgeDone = msgs.some(
    (m) => m.user === bot && m.ts >= todayStart && (m.text || "").includes("活かせそうな学びをまとめます")
  );
} catch (err) {
  log(`ナレッジ投稿の既読確認に失敗（未投稿として続行）: ${err.message}`);
}
if (minutesDone && knowledgeDone) {
  log("議事録・ナレッジ投稿とも完了済みです。処理をスキップします");
  process.exit(0);
}

// --- 文字起こし取得 ---
const doc = await google.findTranscriptDoc(date);
if (!doc) {
  log("文字起こしドキュメントがまだ見つかりません。次回のcronで再試行します");
  process.exit(0);
}
const transcript = (await google.exportDocText(doc.id)).trim();
if (transcript.length < 200) {
  log(`文字起こしが短すぎます(${transcript.length}文字)。生成が完了していない可能性があるため再試行に回します`);
  process.exit(0);
}
log(`文字起こしを取得しました: ${transcript.length}文字`);

// --- 当日アジェンダをコンテキストとして読む ---
let agendaText = "";
try {
  const blocks = await notion.listChildren(page.id);
  agendaText = blocks.map((b) => notion.plainText(b)).filter(Boolean).join("\n").slice(0, 6000);
} catch (err) {
  log(`アジェンダ読み込みに失敗（コンテキストなしで続行）: ${err.message}`);
}

// --- Claudeで生成 ---
log("Claudeで議事録を生成中...");
const result = await summarizeMeeting({ transcript, meetingLabel: meetingLabel(date), agendaText });
log(`生成完了: 決定事項${result.decisions.length}件 / ネクスト${result.next_actions.length}件`);

// --- Notionへ書き込み ---
if (!minutesDone) {
  if (DRY_RUN) {
    log(`[DRY_RUN] Notion書き込み:\n決定事項: ${JSON.stringify(result.decisions, null, 2)}\nネクスト: ${JSON.stringify(result.next_actions, null, 2)}\n議事録:\n${result.summary_md}`);
  } else {
    const decisionsBlocks = result.decisions.length
      ? result.decisions.map((d) => B.bullet(d))
      : [B.para("（今回の決定事項はありません）")];
    await notion.replaceSection(page.id, MATCH.decisions, SEC.decisions, decisionsBlocks);

    const nextBlocks = result.next_actions.length
      ? result.next_actions.map((a) => {
          const meta = [a.owner && `担当: ${a.owner}`, a.due && `期日: ${a.due}`].filter(Boolean).join(" / ");
          return B.todo(meta ? `${a.task}（${meta}）` : a.task);
        })
      : [B.para("（今回のネクストはありません）")];
    await notion.replaceSection(page.id, MATCH.next, SEC.next, nextBlocks);

    const minutesBlocks = [
      ...notion.markdownToBlocks(result.summary_md),
      B.divider(),
      B.para([...notion.rt("🔗 文字起こし: "), ...notion.rt(doc.name, { link: doc.webViewLink })]),
      B.callout(`この議事録はGoogle Meetの文字起こしからClaudeが自動生成しました（${new Date().toISOString().slice(0, 16)}Z）。内容は必要に応じて修正してください。`),
    ];
    await notion.replaceSection(page.id, MATCH.minutes, SEC.minutes, minutesBlocks);
    log("Notionへ議事録・決定事項・ネクストを書き込みました");
  }
} else {
  log("議事録は書き込み済みのためNotion更新をスキップします");
}

// --- 次回ページ作成（決定事項・ネクストを引き継ぎ） ---
const next = nextMeetingDate(date);
const nextPage = await ensureMeetingPage(next, { carrySourcePageId: page.id });
log(`次回(${ymd(next)})ページ: ${nextPage.url}${nextPage.created ? "（新規作成）" : "（既存・引き継ぎ更新）"}`);

// --- ナレッジチャンネルへ投稿 ---
if (!knowledgeDone) {
  await slack.postMessage(CONFIG.slack.knowledgeChannelId, knowledgePostText(result.knowledge_post, page.url));
  log("ナレッジチャンネルへ投稿しました");
} else {
  log("ナレッジ投稿は完了済みのためスキップします");
}

log("MTG後処理が完了しました ✅");
