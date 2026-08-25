// 【前日17:00 JST（水・金）】チーム向けアラート
// 「▍クリエイティブチーム定例」スレッドに、次回定例の告知＋アジェンダURL＋事前準備を投稿する。
// あわせて、その時点までの個人DM返信を持ち込みアジェンダとして同期する。
import { CONFIG, formatJa, log, nextMeetingDate, requireEnv, resolveBaseDate, ymd } from "../lib/util.mjs";
import { ensureMeetingPage, syncPersonalAgenda, teamAlertText } from "../lib/meeting.mjs";
import * as slack from "../lib/slack.mjs";

requireEnv("NOTION_TOKEN", "SLACK_BOT_TOKEN");

const base = resolveBaseDate();
const target = nextMeetingDate(base);
log(`チームアラート対象の定例: ${ymd(target)}`);

const page = await ensureMeetingPage(target);
if (page.created) log(`アジェンダページを新規作成しました: ${page.url}`);

// 冪等性: 同じ開催日の告知をスレッドに投稿済みならスキップ
let alreadyPosted = false;
try {
  const bot = await slack.botUserId();
  const thread = await slack.replies(CONFIG.slack.alertChannelId, CONFIG.slack.alertThreadTs);
  alreadyPosted = thread.some(
    (m) => m.user === bot && (m.text || "").includes(`次の定例は${formatJa(target)}`)
  );
} catch (err) {
  log(`スレッドの既読確認に失敗（続行します）: ${err.message}`);
}

if (alreadyPosted) {
  log("この開催日の告知は投稿済みのためスキップします");
} else {
  await slack.postMessage(CONFIG.slack.alertChannelId, teamAlertText(target, page.url), {
    threadTs: CONFIG.slack.alertThreadTs,
  });
  log("チームアラートを投稿しました");
}

await syncPersonalAgenda(target);
