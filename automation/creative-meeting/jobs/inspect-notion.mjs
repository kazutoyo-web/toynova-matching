// セットアップ検証用: NotionのDB構成・最近のページ・テンプレート構造をダンプする
// 使い方: NOTION_TOKEN=secret_xxx node jobs/inspect-notion.mjs
import { CONFIG, requireEnv } from "../lib/util.mjs";
import * as notion from "../lib/notion.mjs";

requireEnv("NOTION_TOKEN");

const dbId = CONFIG.notion.databaseId;

console.log("=== データベース ===");
const db = await notion.getDatabase(dbId);
console.log(`タイトル: ${(db.title ?? []).map((t) => t.plain_text).join("")}`);
console.log("プロパティ:");
for (const [name, p] of Object.entries(db.properties ?? {})) {
  console.log(`  - ${name} (${p.type})`);
}

console.log("\n=== 最近のページ（タイトル命名の確認用） ===");
for (const p of await notion.queryRecentPages(dbId, 10)) {
  const titleProp = Object.values(p.properties ?? {}).find((v) => v.type === "title");
  const title = (titleProp?.title ?? []).map((t) => t.plain_text).join("");
  console.log(`  - ${title}  (${p.url})`);
}
console.log(`\n→ config.json の titleTemplate（現在: "${CONFIG.notion.titleTemplate}"）を実際の命名に合わせてください`);

console.log("\n=== テンプレートページの構造 ===");
async function dump(blockId, indent) {
  for (const b of await notion.listChildren(blockId)) {
    const text = notion.plainText(b).slice(0, 60);
    console.log(`${indent}[${b.type}] ${text}`);
    if (b.has_children && indent.length < 6) await dump(b.id, indent + "  ");
  }
}
await dump(CONFIG.notion.templatePageId, "");

console.log("\n=== セクション見出しマッチの確認 ===");
const blocks = await notion.listChildren(CONFIG.notion.templatePageId);
for (const [key, match] of Object.entries(CONFIG.notion.sectionMatch)) {
  const sec = notion.findSection(blocks, match);
  console.log(`  ${key} ("${match}") → ${sec ? `一致: "${notion.plainText(sec.heading)}"` : "テンプレートに無し（ページ作成時に自動追加）"}`);
}
