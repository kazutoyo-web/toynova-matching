// 【当日09:00 JST（月・木）】個人DMスレッドの返信を「持ち込みアジェンダ」へ最終同期
import { log, meetingDateIfToday, requireEnv, resolveBaseDate, ymd } from "../lib/util.mjs";
import { syncPersonalAgenda } from "../lib/meeting.mjs";

requireEnv("NOTION_TOKEN", "SLACK_BOT_TOKEN");

const base = resolveBaseDate();
const date = meetingDateIfToday(base);
if (!date) {
  log(`本日(${ymd(base)})は開催日ではないためスキップします`);
  process.exit(0);
}

await syncPersonalAgenda(date);
