// Notion APIクライアント（RESTを直接叩く・依存なし）
import { CONFIG, httpJson, log } from "./util.mjs";

const BASE = "https://api.notion.com/v1";
const VERSION = "2022-06-28";

function headers() {
  return {
    Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
    "Notion-Version": VERSION,
    "Content-Type": "application/json",
  };
}

const MAX_RT = 1990; // rich_textの1要素あたり2000文字制限

/** 文字列 → rich_text配列（2000字制限を分割で回避） */
export function rt(text, { bold = false, link = null } = {}) {
  const out = [];
  let s = String(text ?? "");
  if (s === "") return [];
  while (s.length > 0) {
    const chunk = s.slice(0, MAX_RT);
    s = s.slice(MAX_RT);
    const item = { type: "text", text: { content: chunk } };
    if (link) item.text.link = { url: link };
    if (bold) item.annotations = { bold: true };
    out.push(item);
  }
  return out;
}

// --- ブロック生成ヘルパ ---
export const B = {
  h2: (text) => ({ type: "heading_2", heading_2: { rich_text: rt(text) } }),
  h3: (text) => ({ type: "heading_3", heading_3: { rich_text: rt(text) } }),
  para: (richText) => ({ type: "paragraph", paragraph: { rich_text: Array.isArray(richText) ? richText : rt(richText) } }),
  bullet: (richText, children) => {
    const b = { type: "bulleted_list_item", bulleted_list_item: { rich_text: Array.isArray(richText) ? richText : rt(richText) } };
    if (children?.length) b.bulleted_list_item.children = children;
    return b;
  },
  todo: (richText, checked = false) => ({ type: "to_do", to_do: { rich_text: Array.isArray(richText) ? richText : rt(richText), checked } }),
  divider: () => ({ type: "divider", divider: {} }),
  callout: (richText, emoji = "🤖") => ({
    type: "callout",
    callout: { rich_text: Array.isArray(richText) ? richText : rt(richText), icon: { type: "emoji", emoji }, color: "gray_background" },
  }),
};

export function plainText(block) {
  const payload = block[block.type];
  if (!payload?.rich_text) return "";
  return payload.rich_text.map((r) => r.plain_text ?? r.text?.content ?? "").join("");
}

function headingLevel(block) {
  return { heading_1: 1, heading_2: 2, heading_3: 3 }[block.type] ?? null;
}

// --- API薄ラッパ ---

export async function getDatabase(dbId) {
  return httpJson(`${BASE}/databases/${dbId}`, { headers: headers() });
}

let titlePropCache = null;
export async function getTitlePropertyName(dbId) {
  if (titlePropCache) return titlePropCache;
  const db = await getDatabase(dbId);
  const entry = Object.entries(db.properties || {}).find(([, p]) => p.type === "title");
  if (!entry) throw new Error("データベースにtitleプロパティが見つかりません");
  titlePropCache = entry[0];
  return titlePropCache;
}

export async function queryByTitlePrefix(dbId, prefix) {
  const res = await httpJson(`${BASE}/databases/${dbId}/query`, {
    method: "POST",
    headers: headers(),
    body: {
      filter: { property: "title", title: { starts_with: prefix } },
      sorts: [{ timestamp: "created_time", direction: "descending" }],
      page_size: 5,
    },
  });
  return res.results ?? [];
}

export async function queryRecentPages(dbId, pageSize = 10) {
  const res = await httpJson(`${BASE}/databases/${dbId}/query`, {
    method: "POST",
    headers: headers(),
    body: { sorts: [{ timestamp: "created_time", direction: "descending" }], page_size: pageSize },
  });
  return res.results ?? [];
}

export async function getPage(pageId) {
  return httpJson(`${BASE}/pages/${pageId}`, { headers: headers() });
}

export async function listChildren(blockId) {
  const all = [];
  let cursor;
  do {
    const url = new URL(`${BASE}/blocks/${blockId}/children`);
    url.searchParams.set("page_size", "100");
    if (cursor) url.searchParams.set("start_cursor", cursor);
    const res = await httpJson(url.toString(), { headers: headers() });
    all.push(...(res.results ?? []));
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor);
  return all;
}

export async function appendChildren(blockId, blocks, { after } = {}) {
  let lastId = after;
  const created = [];
  for (let i = 0; i < blocks.length; i += 90) {
    const chunk = blocks.slice(i, i + 90);
    const body = { children: chunk };
    if (lastId) body.after = lastId;
    const res = await httpJson(`${BASE}/blocks/${blockId}/children`, {
      method: "PATCH",
      headers: headers(),
      body,
    });
    const results = res.results ?? [];
    created.push(...results);
    if (results.length) lastId = results[results.length - 1].id;
  }
  return created;
}

export async function deleteBlock(blockId) {
  return httpJson(`${BASE}/blocks/${blockId}`, { method: "DELETE", headers: headers() });
}

// --- テンプレートページの複製（対応ブロックのみサニタイズして深さ3まで） ---

const COPYABLE = new Set([
  "paragraph", "heading_1", "heading_2", "heading_3",
  "bulleted_list_item", "numbered_list_item", "to_do", "toggle",
  "quote", "callout", "divider", "code", "table", "table_row", "bookmark",
]);

function sanitizeRichText(arr) {
  return (arr ?? []).flatMap((r) => {
    if (r.type === "text") {
      const item = { type: "text", text: { content: r.text?.content ?? "", link: r.text?.link ?? null } };
      if (r.annotations) item.annotations = { ...r.annotations };
      return [item];
    }
    // mention / equation はプレーンテキスト化
    const t = r.plain_text ?? "";
    return t ? [{ type: "text", text: { content: t } }] : [];
  });
}

export async function copyBlockTree(blockId, depth = 0) {
  const children = await listChildren(blockId);
  const out = [];
  for (const block of children) {
    if (!COPYABLE.has(block.type)) {
      log(`  (コピー対象外のブロックをスキップ: ${block.type})`);
      continue;
    }
    const src = block[block.type] ?? {};
    const payload = {};
    if (src.rich_text) payload.rich_text = sanitizeRichText(src.rich_text);
    if (src.cells) payload.cells = src.cells.map((c) => sanitizeRichText(c));
    for (const key of ["icon", "color", "language", "table_width", "has_column_header", "has_row_header", "url", "is_toggleable"]) {
      if (src[key] !== undefined) payload[key] = src[key];
    }
    if (block.type === "to_do") payload.checked = false; // テンプレのチェックはリセット
    const copied = { type: block.type, [block.type]: payload };
    if (block.has_children) {
      if (depth < 2) {
        const nested = await copyBlockTree(block.id, depth + 1);
        if (nested.length) copied[block.type].children = nested;
      } else {
        log(`  (深さ制限により子ブロックをスキップ: ${block.type})`);
      }
    }
    // tableはchildren(table_row)が必須
    if (block.type === "table" && !copied.table.children?.length) continue;
    out.push(copied);
  }
  return out;
}

// --- セクション操作（見出しテキストの部分一致でセクションを特定） ---

export function findSection(blocks, matchText) {
  for (let i = 0; i < blocks.length; i++) {
    const lv = headingLevel(blocks[i]);
    if (lv && plainText(blocks[i]).includes(matchText)) {
      let end = blocks.length;
      for (let j = i + 1; j < blocks.length; j++) {
        const l2 = headingLevel(blocks[j]);
        if (l2 && l2 <= lv) { end = j; break; }
      }
      return { heading: blocks[i], start: i, end };
    }
  }
  return null;
}

/** セクション内容をプレーンテキスト行として取得（子1階層まで） */
export async function readSectionTexts(pageId, matchText) {
  const blocks = await listChildren(pageId);
  const sec = findSection(blocks, matchText);
  if (!sec) return [];
  const lines = [];
  for (const b of blocks.slice(sec.start + 1, sec.end)) {
    const t = plainText(b).trim();
    if (t) lines.push(t);
    if (b.has_children) {
      for (const child of await listChildren(b.id)) {
        const ct = plainText(child).trim();
        if (ct) lines.push(`  - ${ct}`);
      }
    }
  }
  return lines;
}

/** セクションの中身を丸ごと置き換える（冪等）。見出しがなければ末尾に作成 */
export async function replaceSection(pageId, matchText, headingText, newBlocks) {
  const blocks = await listChildren(pageId);
  const sec = findSection(blocks, matchText);
  if (!sec) {
    await appendChildren(pageId, [B.h2(headingText), ...newBlocks]);
    return { created: true };
  }
  for (const b of blocks.slice(sec.start + 1, sec.end)) {
    await deleteBlock(b.id);
  }
  if (newBlocks.length) {
    await appendChildren(pageId, newBlocks, { after: sec.heading.id });
  }
  return { created: false };
}

/** セクションに内容があるか（冪等性チェック用） */
export async function sectionHasContent(pageId, matchText) {
  const blocks = await listChildren(pageId);
  const sec = findSection(blocks, matchText);
  if (!sec) return false;
  return blocks.slice(sec.start + 1, sec.end).some((b) => plainText(b).trim() !== "" || b.type === "divider");
}

// --- ページ作成 ---

export async function createPageInDatabase(dbId, title, dateIso, children) {
  const titleProp = await getTitlePropertyName(dbId);
  const properties = { [titleProp]: { title: rt(title) } };
  const datePropName = CONFIG.notion.dateProperty;
  if (datePropName) {
    const db = await getDatabase(dbId);
    if (db.properties?.[datePropName]?.type === "date") {
      properties[datePropName] = { date: { start: dateIso } };
    }
  }
  const first = children.slice(0, 90);
  const rest = children.slice(90);
  const page = await httpJson(`${BASE}/pages`, {
    method: "POST",
    headers: headers(),
    body: { parent: { database_id: dbId }, properties, children: first },
  });
  if (rest.length) await appendChildren(page.id, rest);
  return page;
}

// --- Markdown → Notionブロック（議事録書き込み用の簡易変換） ---

function inlineRichText(text) {
  // **bold** と [label](url) のみ対応。それ以外はプレーン
  const out = [];
  let rest = text;
  const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^)]+)\)/;
  while (rest.length) {
    const m = rest.match(pattern);
    if (!m) { out.push(...rt(rest)); break; }
    if (m.index > 0) out.push(...rt(rest.slice(0, m.index)));
    if (m[1] !== undefined) out.push(...rt(m[1], { bold: true }));
    else out.push(...rt(m[2], { link: m[3] }));
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}

export function markdownToBlocks(md) {
  const blocks = [];
  const lines = String(md ?? "").split("\n");
  for (const raw of lines) {
    const line = raw.trimEnd();
    const t = line.trim();
    if (!t) continue;
    if (/^---+$/.test(t)) { blocks.push(B.divider()); continue; }
    let m;
    if ((m = t.match(/^###\s+(.*)/))) { blocks.push(B.h3(m[1])); continue; }
    if ((m = t.match(/^##\s+(.*)/))) { blocks.push(B.h2(m[1])); continue; }
    if ((m = t.match(/^#\s+(.*)/))) { blocks.push(B.h2(m[1])); continue; }
    if ((m = t.match(/^[-*]\s+\[[ x]\]\s+(.*)/))) { blocks.push(B.todo(inlineRichText(m[1]))); continue; }
    if ((m = line.match(/^\s{2,}[-*]\s+(.*)/))) {
      // ネストした箇条書きは直前のリスト項目の子にする
      const prev = blocks[blocks.length - 1];
      if (prev?.type === "bulleted_list_item") {
        prev.bulleted_list_item.children = prev.bulleted_list_item.children ?? [];
        prev.bulleted_list_item.children.push(B.bullet(inlineRichText(m[1])));
        continue;
      }
    }
    if ((m = t.match(/^[-*]\s+(.*)/))) { blocks.push(B.bullet(inlineRichText(m[1]))); continue; }
    if ((m = t.match(/^\d+[.)]\s+(.*)/))) {
      blocks.push({ type: "numbered_list_item", numbered_list_item: { rich_text: inlineRichText(m[1]) } });
      continue;
    }
    if ((m = t.match(/^>\s+(.*)/))) { blocks.push({ type: "quote", quote: { rich_text: inlineRichText(m[1]) } }); continue; }
    blocks.push(B.para(inlineRichText(t)));
  }
  return blocks;
}
