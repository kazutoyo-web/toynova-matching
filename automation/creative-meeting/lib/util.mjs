// 共通ユーティリティ: JST日付計算・HTTP・ログ
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CONFIG = JSON.parse(readFileSync(path.join(HERE, "..", "config.json"), "utf8"));

export const DRY_RUN = process.env.DRY_RUN === "1" || process.env.DRY_RUN === "true";

const JST_OFFSET_MS = 9 * 60 * 60 * 1000; // JSTは固定+9:00（DSTなし）

const DOW_JA = ["日", "月", "火", "水", "木", "金", "土"];

/** JSTの「壁時計」をUTCフィールドに持つDateを返す（getUTC*で読むこと） */
export function nowJst() {
  return new Date(Date.now() + JST_OFFSET_MS);
}

/** JSTの日付(y,m,d)から壁時計Dateを作る */
export function jstDate(y, m, d) {
  return new Date(Date.UTC(y, m - 1, d));
}

export function ymd(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

/** 例: 2026-08-27 → "260827" （Notionページタイトルの日付プレフィックス） */
export function yymmdd(d) {
  return ymd(d).slice(2).replaceAll("-", "");
}

/** 例: "8/27(木)" */
export function formatJa(d) {
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${DOW_JA[d.getUTCDay()]})`;
}

export function addDays(d, n) {
  return new Date(d.getTime() + n * 24 * 60 * 60 * 1000);
}

/** MEETING_DATE=YYYY-MM-DD 環境変数を優先し、なければJST今日 */
export function resolveBaseDate() {
  const override = process.env.MEETING_DATE;
  if (override) {
    const m = override.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) throw new Error(`MEETING_DATE の形式が不正です: ${override}（YYYY-MM-DD で指定）`);
    return jstDate(Number(m[1]), Number(m[2]), Number(m[3]));
  }
  const n = nowJst();
  return jstDate(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate());
}

/** baseの翌日以降で最初の開催曜日（月=1/木=4）。skipDatesは飛ばす */
export function nextMeetingDate(base) {
  const days = CONFIG.meeting.days;
  const skip = new Set(CONFIG.meeting.skipDates || []);
  for (let i = 1; i <= 14; i++) {
    const d = addDays(base, i);
    if (days.includes(d.getUTCDay()) && !skip.has(ymd(d))) return d;
  }
  throw new Error("次回開催日が見つかりません（skipDatesを確認してください）");
}

/** baseが開催日ならbase、そうでなければnull */
export function meetingDateIfToday(base) {
  if (!CONFIG.meeting.days.includes(base.getUTCDay())) return null;
  if ((CONFIG.meeting.skipDates || []).includes(ymd(base))) return null;
  return base;
}

export function log(...args) {
  console.log(`[${new Date().toISOString()}]`, ...args);
}

export function requireEnv(...names) {
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length) {
    throw new Error(`環境変数が未設定です: ${missing.join(", ")}（GitHub Secrets を設定してください）`);
  }
}

/** fetch + JSONパース。エラー時は本文を含めてthrow。429/5xxは指数バックオフで再試行 */
export async function httpJson(url, { method = "GET", headers = {}, body, retries = 3 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    const text = await res.text();
    if (res.ok) {
      try {
        return text ? JSON.parse(text) : {};
      } catch {
        return { _raw: text };
      }
    }
    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt < retries) {
      const wait = Math.min(2000 * 2 ** attempt, 15000);
      log(`HTTP ${res.status} → ${wait}ms 待って再試行 (${attempt + 1}/${retries}) ${url}`);
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    throw new Error(`HTTP ${res.status} ${method} ${url}\n${text.slice(0, 2000)}`);
  }
}
