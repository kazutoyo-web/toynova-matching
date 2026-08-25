// 定例会ドメインロジック: ページ生成・引き継ぎ・持ち込みアジェンダ同期・メッセージ組み立て
import { CONFIG, DRY_RUN, formatJa, log, ymd, yymmdd } from "./util.mjs";
import * as notion from "./notion.mjs";
import * as slack from "./slack.mjs";

const { B } = notion;
const SEC = CONFIG.notion.sections;
const MATCH = CONFIG.notion.sectionMatch;

export function pageTitle(date) {
  return CONFIG.notion.titleTemplate.replaceAll("{yymmdd}", yymmdd(date));
}

/** DM内で「どの開催日の募集スレッドか」を特定するためのマーカー */
export function markerFor(date) {
  return `#mtg-${ymd(date).replaceAll("-", "")}`;
}

export async function findMeetingPage(date) {
  const pages = await notion.queryByTitlePrefix(CONFIG.notion.databaseId, yymmdd(date));
  return pages[0] ?? null;
}

/** targetより前の直近の定例ページを探す（引き継ぎ元） */
async function findPreviousMeetingPage(targetDate) {
  const target = yymmdd(targetDate);
  const pages = await notion.queryRecentPages(CONFIG.notion.databaseId, 20);
  let best = null;
  for (const p of pages) {
    const titleProp = Object.values(p.properties || {}).find((v) => v.type === "title");
    const title = (titleProp?.title ?? []).map((t) => t.plain_text).join("");
    const m = title.match(/^(\d{6})/);
    if (m && m[1] < target && (!best || m[1] > best.prefix)) {
      best = { prefix: m[1], page: p };
    }
  }
  return best?.page ?? null;
}

/** テンプレートのコピーから、自動管理セクションの中身を取り除く（見出しは残す） */
function stripManagedSections(blocks) {
  const managed = Object.values(MATCH);
  const out = [];
  let skipUntilLevel = null;
  for (const b of blocks) {
    const level = { heading_1: 1, heading_2: 2, heading_3: 3 }[b.type] ?? null;
    if (skipUntilLevel !== null) {
      if (level && level <= skipUntilLevel) skipUntilLevel = null;
      else continue;
    }
    out.push(b);
    if (level && managed.some((m) => notion.plainText(b).includes(m))) {
      skipUntilLevel = level;
    }
  }
  return out;
}

/** 前回ページから決定事項・ネクストを読み、引き継ぎセクションのブロックを作る */
async function buildCarryoverBlocks(sourcePageId) {
  const decisions = sourcePageId ? await notion.readSectionTexts(sourcePageId, MATCH.decisions) : [];
  const next = sourcePageId ? await notion.readSectionTexts(sourcePageId, MATCH.next) : [];
  const blocks = [];
  blocks.push(B.h3(SEC.prevDecisions));
  blocks.push(...(decisions.length ? decisions.map((t) => B.bullet(t)) : [B.para("（前回の決定事項はありません）")]));
  blocks.push(B.h3(SEC.prevNext));
  blocks.push(...(next.length ? next.map((t) => B.todo(t.replace(/^☐\s*/, ""))) : [B.para("（前回からのネクストはありません）")]));
  return blocks;
}

function preparationBlocks(date) {
  const items = CONFIG.preparation?.[String(date.getUTCDay())] ?? [];
  return items.map((t) => B.todo(t));
}

/**
 * 開催日のアジェンダページを用意する（冪等）。
 * なければテンプレートを複製 + 決定事項/ネクスト等の定型セクションを追加し、
 * 前回ページから決定事項・ネクストを引き継ぐ。
 * @returns {Promise<{id: string, url: string, created: boolean}>}
 */
export async function ensureMeetingPage(date, { carrySourcePageId } = {}) {
  const existing = await findMeetingPage(date);
  if (existing) {
    if (carrySourcePageId && !DRY_RUN) {
      const blocks = await buildCarryoverBlocks(carrySourcePageId);
      await notion.replaceSection(existing.id, MATCH.carryover, SEC.carryover, blocks);
    }
    return { id: existing.id, url: existing.url, created: false };
  }

  const title = pageTitle(date);
  if (DRY_RUN) {
    log(`[DRY_RUN] Notionページ作成: ${title}`);
    return { id: "dry-run", url: "https://notion.so/(dry-run)", created: true };
  }

  log(`テンプレート(${CONFIG.notion.templatePageId})を複製してページ作成: ${title}`);
  const template = await notion.copyBlockTree(CONFIG.notion.templatePageId);
  const children = stripManagedSections(template);
  const page = await notion.createPageInDatabase(CONFIG.notion.databaseId, title, ymd(date), children);

  // 定型セクションを整備（テンプレートに同名見出しがあればその場所を使い、なければ末尾に追加）
  const source = carrySourcePageId ?? (await findPreviousMeetingPage(date))?.id ?? null;
  await notion.replaceSection(page.id, MATCH.carryover, SEC.carryover, await buildCarryoverBlocks(source));
  await notion.replaceSection(page.id, MATCH.preparation, SEC.preparation, preparationBlocks(date));
  await notion.replaceSection(page.id, MATCH.personal, SEC.personal, [
    B.para("（前日リマインドのDMスレッドに返信すると、ここに自動で反映されます）"),
  ]);
  await notion.replaceSection(page.id, MATCH.decisions, SEC.decisions, []);
  await notion.replaceSection(page.id, MATCH.next, SEC.next, []);

  return { id: page.id, url: page.url, created: true };
}

/**
 * 個人DMスレッドの返信を「持ち込みアジェンダ」セクションへ同期（冪等・全置換）。
 * @returns {Promise<number>} 反映した件数
 */
export async function syncPersonalAgenda(date) {
  const page = await findMeetingPage(date);
  if (!page) {
    log(`対象ページが見つからないため持ち込みアジェンダ同期をスキップ (${ymd(date)})`);
    return 0;
  }
  const dm = await slack.openDm(CONFIG.slack.personalUserId);
  const { parent, replies } = await slack.collectDmReplies(dm, markerFor(date));
  if (!parent) {
    log("前日リマインドDMが見つからないため同期をスキップ");
    return 0;
  }
  if (!replies.length) {
    log("スレッド返信なし。同期をスキップ");
    return 0;
  }
  const blocks = replies.map((r) => B.bullet(r.text));
  if (DRY_RUN) {
    log(`[DRY_RUN] 持ち込みアジェンダ同期 ${replies.length}件:\n- ${replies.map((r) => r.text).join("\n- ")}`);
    return replies.length;
  }
  await notion.replaceSection(page.id, MATCH.personal, SEC.personal, blocks);
  log(`持ち込みアジェンダを${replies.length}件反映しました`);
  return replies.length;
}

// --- Slackメッセージ組み立て ---

export function meetingLabel(date) {
  return `${formatJa(date)} ${CONFIG.meeting.time}〜 ${CONFIG.meeting.name}`;
}

export function teamAlertText(date, pageUrl) {
  const prep = CONFIG.preparation?.[String(date.getUTCDay())] ?? [];
  const lines = [
    slack.mention(CONFIG.slack.mentionUserIds),
    `次の定例は${formatJa(date)} ${CONFIG.meeting.time}〜です！よろしくお願いします。`,
    "アジェンダの記入をお願いします🙏",
    pageUrl,
  ];
  if (prep.length) {
    lines.push("", "▼ 定例までにお願いしたいこと");
    for (const item of prep) {
      const [first, ...rest] = item.split("\n");
      lines.push(`• ${first}`);
      for (const r of rest) lines.push(`　${r}`);
    }
  }
  return lines.join("\n");
}

export function personalAlertText(date, pageUrl) {
  return [
    `⏰ ${meetingLabel(date)} の事前確認です。`,
    "定例で話したいこと・共有したいことがあれば、このスレッドに返信してください。",
    `返信内容は当日アジェンダの「${SEC.personal}」に自動で反映されます（前日17時と当日朝9時に同期）。`,
    `📄 ${pageUrl}`,
    markerFor(date),
  ].join("\n");
}

export function knowledgePostText(knowledgeBody, pageUrl) {
  return [
    slack.mention(CONFIG.slack.mentionUserIds),
    `今日の${CONFIG.meeting.name}から、活かせそうな学びをまとめます！`,
    "",
    knowledgeBody.trim(),
    "",
    `📄 議事録: ${pageUrl}`,
  ].join("\n");
}
