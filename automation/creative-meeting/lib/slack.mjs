// Slack Web APIクライアント（Bot Token使用）
import { httpJson, log, DRY_RUN } from "./util.mjs";

const BASE = "https://slack.com/api";

async function call(method, params = {}) {
  const res = await httpJson(`${BASE}/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: params,
  });
  if (!res.ok) {
    throw new Error(`Slack API ${method} 失敗: ${res.error}${res.needed ? `（必要スコープ: ${res.needed}）` : ""}`);
  }
  return res;
}

export async function postMessage(channel, text, { threadTs } = {}) {
  if (DRY_RUN) {
    log(`[DRY_RUN] Slack投稿 (channel=${channel}${threadTs ? `, thread=${threadTs}` : ""}):\n${text}`);
    return { ts: "0.0", channel };
  }
  const params = { channel, text, unfurl_links: true };
  if (threadTs) params.thread_ts = threadTs;
  const res = await call("chat.postMessage", params);
  return { ts: res.ts, channel: res.channel };
}

/** ユーザーとのDMチャンネルを開く（既存なら同じIDが返る） */
export async function openDm(userId) {
  const res = await call("conversations.open", { users: userId });
  return res.channel.id;
}

export async function history(channel, { limit = 50, oldest } = {}) {
  const params = { channel, limit };
  if (oldest) params.oldest = oldest;
  const res = await call("conversations.history", params);
  return res.messages ?? [];
}

export async function replies(channel, ts) {
  const res = await call("conversations.replies", { channel, ts, limit: 200 });
  return res.messages ?? [];
}

let botUserIdCache = null;
export async function botUserId() {
  if (!botUserIdCache) {
    const res = await call("auth.test", {});
    botUserIdCache = res.user_id;
  }
  return botUserIdCache;
}

export function mention(userIds) {
  return userIds.map((u) => `<@${u}>`).join(" ");
}

/**
 * DM内の「持ち込みアジェンダ募集」メッセージを日付マーカーで探し、
 * ユーザー本人のスレッド返信を返す
 */
export async function collectDmReplies(dmChannel, marker) {
  const msgs = await history(dmChannel, { limit: 100 });
  const parent = msgs.find((m) => (m.text || "").includes(marker));
  if (!parent) return { parent: null, replies: [] };
  const bot = await botUserId();
  const thread = await replies(dmChannel, parent.ts);
  const userReplies = thread
    .filter((m) => m.ts !== parent.ts && m.user && m.user !== bot && !m.bot_id)
    .map((m) => ({ ts: m.ts, text: (m.text || "").trim() }))
    .filter((m) => m.text);
  return { parent, replies: userReplies };
}
