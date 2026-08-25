// Claude APIで文字起こし → 議事録・決定事項・ネクスト・ナレッジ投稿を生成
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { CONFIG, log } from "./util.mjs";

const client = new Anthropic(); // ANTHROPIC_API_KEY を環境変数から自動取得

const MinutesSchema = z.object({
  summary_md: z
    .string()
    .describe("議事録本文（Markdown）。## 概要 / ## 議題ごとの議論 の構成で、発言者が分かる場合は名前も書く"),
  decisions: z.array(z.string()).describe("会議で確定した決定事項。1項目1文で簡潔に。なければ空配列"),
  next_actions: z
    .array(
      z.object({
        task: z.string().describe("やることを1文で"),
        owner: z.string().nullable().describe("担当者名（不明ならnull）"),
        due: z.string().nullable().describe("期日（例: 8/28、来週月曜。不明ならnull）"),
      })
    )
    .describe("ネクストアクション。なければ空配列"),
  knowledge_post: z
    .string()
    .describe("Slackナレッジチャンネル投稿本文（Slack mrkdwn形式）"),
});

const SYSTEM = `あなたは株式会社NEW PEAKSのクリエイティブチーム定例会議の書記です。
Google Meetの文字起こしテキストから、以下の4つを日本語で作成してください。

# 1. summary_md（議事録）
- Markdown形式。「## 概要」（3〜5行の全体サマリー）→「## 議題ごとの議論」（### 議題名 ごとに議論の要点を箇条書き）の構成。
- 発言者が特定できる場合は「（三谷）」のように名前を添える。
- 文字起こしの誤変換は文脈から自然に補正する。

# 2. decisions（決定事項）
- 会議で「決まったこと」だけを抽出。検討中・保留は含めない。1項目1文。

# 3. next_actions（ネクストアクション）
- 「誰が・何を・いつまでに」が分かる形で抽出。担当・期日が発言から特定できない場合はnull。

# 4. knowledge_post（Slackナレッジ投稿）
定例の学びをチームのナレッジチャンネルに共有する文章。Slack mrkdwn形式（太字は*アスタリスク1個*）で、必ず次の構成に従う:

*■ <今回の学び全体を貫くテーマ（1行）>*

1. *<学びのポイント見出し>*
    ◦ <具体的な説明・背景>
    ◦ <どう活かすか>
2. *<学びのポイント見出し>*
    ◦ ...

■ 共通する考え方
*<チームが持ち帰るべき核心メッセージ（1〜2行・太字）>*
<補足の一言>

- ポイントは2〜4個。案件固有の話は抽象化して「他でも使える学び」に昇華させる。
- 冒頭の挨拶・メンション・リンクは書かない（システムが付与する）。

# 注意
- 文字起こしに含まれない事実を創作しない。不明瞭な箇所は無理に断定しない。
- 雑談・接続トラブル等は議事録に含めない。`;

async function generate(model, userContent) {
  const response = await client.messages.parse({
    model,
    max_tokens: 16000,
    system: SYSTEM,
    messages: [{ role: "user", content: userContent }],
    output_config: { format: zodOutputFormat(MinutesSchema) },
  });
  if (response.stop_reason === "refusal") {
    const d = response.stop_details;
    throw new Error(`Claudeが生成を拒否しました${d?.explanation ? `: ${d.explanation}` : ""}`);
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("出力がmax_tokensに達しました（文字起こしが長すぎる可能性）");
  }
  if (!response.parsed_output) {
    throw new Error("構造化出力のパースに失敗しました");
  }
  return response.parsed_output;
}

/**
 * @param {object} args
 * @param {string} args.transcript 文字起こし全文
 * @param {string} args.meetingLabel 例: "8/27(木) クリエイティブ定例"
 * @param {string} [args.agendaText] 当日のNotionアジェンダ（コンテキストとして渡す）
 */
export async function summarizeMeeting({ transcript, meetingLabel, agendaText }) {
  const max = CONFIG.claude.maxTranscriptChars;
  let body = transcript;
  if (body.length > max) {
    log(`文字起こしが${body.length}文字のため${max}文字に切り詰めます`);
    body = body.slice(0, max) + "\n\n（※以降は文字数制限により省略）";
  }
  const userContent = [
    `会議: ${meetingLabel}`,
    agendaText ? `\n# 当日のアジェンダ（Notionより）\n${agendaText}` : "",
    `\n# 文字起こし全文\n${body}`,
  ].join("\n");

  const model = process.env.CLAUDE_MODEL || CONFIG.claude.model;
  try {
    return await generate(model, userContent);
  } catch (err) {
    const fallback = CONFIG.claude.fallbackModel;
    if (!fallback || fallback === model) throw err;
    log(`${model} での生成に失敗（${err.message}）→ ${fallback} で再試行`);
    return generate(fallback, userContent);
  }
}
