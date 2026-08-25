// Google Drive API（サービスアカウントのJWTで認証・依存なし）
// Meetの文字起こしGoogleドキュメントを検索してテキスト抽出する
import crypto from "node:crypto";
import { CONFIG, httpJson, log } from "./util.mjs";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/drive.readonly";

function b64url(input) {
  return Buffer.from(input).toString("base64url");
}

let tokenCache = null;

export async function getAccessToken() {
  if (tokenCache && tokenCache.exp > Date.now() / 1000 + 60) return tokenCache.token;
  const sa = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 3600;
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud: TOKEN_URL, iat, exp })
  );
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const signature = signer.sign(sa.private_key).toString("base64url");
  const jwt = `${header}.${claims}.${signature}`;

  const res = await httpJson(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=${encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer")}&assertion=${jwt}`,
  });
  tokenCache = { token: res.access_token, exp };
  return tokenCache.token;
}

async function driveGet(path, params = {}) {
  const token = await getAccessToken();
  const url = new URL(`https://www.googleapis.com/drive/v3/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return httpJson(url.toString(), { headers: { Authorization: `Bearer ${token}` } });
}

/**
 * 会議日の開始時刻以降に更新された文字起こしドキュメントを探す。
 * GDRIVE_TRANSCRIPT_FOLDER_ID があればそのフォルダ配下に限定
 * （サービスアカウントに共有されたファイルのみ見える）。
 */
export async function findTranscriptDoc(meetingDate) {
  const [hh, mm] = CONFIG.meeting.time.split(":").map(Number);
  // JST壁時計 → UTC ISO（-9h）
  const startUtc = new Date(meetingDate.getTime() + ((hh - 9) * 60 + mm) * 60 * 1000);
  const conds = [
    "mimeType = 'application/vnd.google-apps.document'",
    "trashed = false",
    `modifiedTime > '${startUtc.toISOString()}'`,
  ];
  const folderId = process.env.GDRIVE_TRANSCRIPT_FOLDER_ID;
  if (folderId) conds.push(`'${folderId}' in parents`);

  const res = await driveGet("files", {
    q: conds.join(" and "),
    orderBy: "modifiedTime desc",
    fields: "files(id,name,modifiedTime,webViewLink,mimeType)",
    pageSize: "25",
    supportsAllDrives: "true",
    includeItemsFromAllDrives: "true",
  });
  const pattern = new RegExp(CONFIG.google.transcriptNamePattern);
  const files = (res.files ?? []).filter((f) => pattern.test(f.name));
  if (!files.length) return null;
  // 「文字起こし/Transcript」をGeminiメモより優先
  const preferred = files.find((f) => /文字起こし|Transcript/i.test(f.name)) ?? files[0];
  log(`文字起こしドキュメント: ${preferred.name} (${preferred.id})`);
  return preferred;
}

export async function exportDocText(fileId) {
  const token = await getAccessToken();
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=text/plain&supportsAllDrives=true`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) {
    throw new Error(`Driveエクスポート失敗 HTTP ${res.status}: ${(await res.text()).slice(0, 500)}`);
  }
  return res.text();
}
