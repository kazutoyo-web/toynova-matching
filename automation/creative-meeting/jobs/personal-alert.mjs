// 【前日12:00 JST（水・金）】三谷さん個人へのDMリマインド
// このDMのスレッドに返信すると、当日アジェンダの「持ち込みアジェンダ」に自動反映される
import { CONFIG, log, nextMeetingDate, requireEnv, resolveBaseDate, ymd } from "../lib/util.mjs";
import { ensureMeetingPage, markerFor, personalAlertText } from "../lib/meeting.mjs";
import * as slack from "../lib/slack.mjs";

requireEnv("NOTION_TOKEN", "SLACK_BOT_TOKEN");

const base = resolveBaseDate();
const target = nextMeetingDate(base);
log(`個人リマインド対象の定例: ${ymd(target)}`);

const page = await ensureMeetingPage(target);
if (page.created) log(`アジェンダページを新規作成しました: ${page.url}`);

const dm = await slack.openDm(CONFIG.slack.personalUserId);
const recent = await slack.history(dm, { limit: 50 });
if (recent.some((m) => (m.text || "").includes(markerFor(target)))) {
  log("この開催日のリマインドDMは送信済みのためスキップします");
  process.exit(0);
}

await slack.postMessage(dm, personalAlertText(target, page.url));
log("個人リマインドDMを送信しました");
