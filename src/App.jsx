import { useState, useEffect, useCallback } from "react";

// ── Data ──
const SPONSORS = [
  {
    id: 1,
    company: "CloudSync Technologies",
    logo: "CS",
    person: "田中 恵理",
    role: "セールスマネージャー",
    photo: null,
    color: "#2563eb",
    solution: "クラウド移行・マルチクラウド運用の自動化プラットフォーム",
    tags: ["DX推進", "クラウド移行", "コスト最適化"],
    capacity: 8,
    currentLoad: 3,
    availableSlots: ["10:30〜11:00", "13:00〜13:30", "14:30〜15:00"],
  },
  {
    id: 2,
    company: "TalentBridge",
    logo: "TB",
    person: "佐藤 健一",
    role: "事業開発部長",
    photo: null,
    color: "#059669",
    solution: "エンジニア採用特化型AIマッチングプラットフォーム",
    tags: ["人材確保", "採用効率化", "エンジニア採用"],
    capacity: 6,
    currentLoad: 1,
    availableSlots: ["11:00〜11:30", "13:30〜14:00", "15:00〜15:30"],
  },
  {
    id: 3,
    company: "DataPulse Analytics",
    logo: "DP",
    person: "鈴木 美咲",
    role: "カスタマーサクセス責任者",
    photo: null,
    color: "#d97706",
    solution: "リアルタイムBI・データ統合ダッシュボード",
    tags: ["データ活用", "DX推進", "意思決定高速化"],
    capacity: 5,
    currentLoad: 4,
    availableSlots: ["14:00〜14:30"],
  },
  {
    id: 4,
    company: "SecureNest",
    logo: "SN",
    person: "山田 翔太",
    role: "ソリューションアーキテクト",
    photo: null,
    color: "#7c3aed",
    solution: "ゼロトラストセキュリティ導入支援",
    tags: ["セキュリティ強化", "コンプライアンス", "リスク管理"],
    capacity: 7,
    currentLoad: 2,
    availableSlots: ["10:30〜11:00", "11:30〜12:00", "14:00〜14:30"],
  },
];

const QUESTIONS = [
  {
    id: 1,
    text: "今、最も解決したい課題は？",
    options: [
      { label: "DX推進・クラウド移行", tags: ["DX推進", "クラウド移行"] },
      { label: "人材確保・採用の効率化", tags: ["人材確保", "採用効率化", "エンジニア採用"] },
      { label: "データ活用・意思決定の高速化", tags: ["データ活用", "意思決定高速化"] },
      { label: "セキュリティ・コンプライアンス強化", tags: ["セキュリティ強化", "コンプライアンス", "リスク管理"] },
    ],
  },
  {
    id: 2,
    text: "その課題を、いつまでに解決したいですか？",
    options: [
      { label: "今すぐ（1ヶ月以内）", weight: 1.5 },
      { label: "3ヶ月以内", weight: 1.2 },
      { label: "半年以内", weight: 1.0 },
      { label: "情報収集段階", weight: 0.7 },
    ],
  },
  {
    id: 3,
    text: "現在の検討段階を教えてください",
    options: [
      { label: "すでにツール/サービスを比較中", weight: 1.4 },
      { label: "課題は明確、解決策を探し始めた", weight: 1.1 },
      { label: "課題は感じているが、まだ整理できていない", weight: 0.9 },
      { label: "上司/チームに提案するための情報収集", weight: 0.8 },
    ],
  },
  {
    id: 4,
    text: "あなたの担当領域は？",
    options: [
      { label: "経営企画・事業戦略", role: "executive" },
      { label: "情報システム・IT部門", role: "it" },
      { label: "人事・HR", role: "hr" },
      { label: "営業・マーケティング", role: "sales" },
    ],
  },
  {
    id: 5,
    text: "本日、話せる時間帯はいつですか？",
    options: [
      { label: "午前（10:30〜12:00）", slot: "morning" },
      { label: "午後前半（13:00〜14:30）", slot: "early_afternoon" },
      { label: "午後後半（14:30〜16:00）", slot: "late_afternoon" },
      { label: "いつでもOK", slot: "anytime" },
    ],
  },
];

const MOCK_MATCHES = [
  {
    attendeeName: "高橋 直樹",
    attendeeCompany: "株式会社ネクストギア",
    attendeeRole: "情報システム部 部長",
    challenge: "DX推進・クラウド移行",
    urgency: "3ヶ月以内",
    stage: "すでにツール/サービスを比較中",
    timeSlot: "13:00〜13:30",
    status: "pending",
    requestedAt: "10:42",
    matchReason: "クラウド移行の比較検討中。3ヶ月以内の導入希望。",
  },
  {
    attendeeName: "中村 絵美",
    attendeeCompany: "グローバルメディア株式会社",
    attendeeRole: "CTO",
    challenge: "データ活用・意思決定の高速化",
    urgency: "今すぐ（1ヶ月以内）",
    stage: "課題は明確、解決策を探し始めた",
    timeSlot: "10:30〜11:00",
    status: "accepted",
    requestedAt: "10:15",
    matchReason: "データ統合に課題。即導入意向あり。",
  },
  {
    attendeeName: "小林 拓也",
    attendeeCompany: "フューチャーリンク株式会社",
    attendeeRole: "人事部 マネージャー",
    challenge: "人材確保・採用の効率化",
    urgency: "半年以内",
    stage: "上司/チームに提案するための情報収集",
    timeSlot: "14:30〜15:00",
    status: "pending",
    requestedAt: "11:03",
    matchReason: "エンジニア採用に課題。情報収集段階。",
  },
  {
    attendeeName: "渡辺 さくら",
    attendeeCompany: "Astra Holdings",
    attendeeRole: "経営企画室",
    challenge: "セキュリティ・コンプライアンス強化",
    urgency: "3ヶ月以内",
    stage: "すでにツール/サービスを比較中",
    timeSlot: "11:30〜12:00",
    status: "completed",
    requestedAt: "09:55",
    matchReason: "ゼロトラスト導入を比較中。予算確保済み。",
    result: "next_proposal",
  },
  {
    attendeeName: "伊藤 慎",
    attendeeCompany: "株式会社クロスフィールド",
    attendeeRole: "営業部長",
    challenge: "DX推進・クラウド移行",
    urgency: "情報収集段階",
    stage: "課題は感じているが、まだ整理できていない",
    timeSlot: "午後前半",
    status: "declined",
    requestedAt: "10:50",
    matchReason: "DXに関心あるが検討初期。",
  },
];

// ── Styles ──
const palette = {
  bg: "#0a0a0f",
  surface: "#13131a",
  surfaceHover: "#1a1a24",
  border: "#1e1e2a",
  borderLight: "#2a2a3a",
  text: "#e8e8ef",
  textSub: "#8888a0",
  textMuted: "#55556a",
  accent: "#6366f1",
  accentSoft: "rgba(99,102,241,0.12)",
  green: "#10b981",
  greenSoft: "rgba(16,185,129,0.12)",
  amber: "#f59e0b",
  amberSoft: "rgba(245,158,11,0.12)",
  red: "#ef4444",
  redSoft: "rgba(239,68,68,0.12)",
  blue: "#3b82f6",
  blueSoft: "rgba(59,130,246,0.12)",
};

// ── Components ──

function Badge({ children, color = palette.accent, bg = palette.accentSoft }) {
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: 11,
        fontWeight: 600,
        color,
        background: bg,
        padding: "3px 10px",
        borderRadius: 20,
        letterSpacing: "0.02em",
      }}
    >
      {children}
    </span>
  );
}

function StatusBadge({ status }) {
  const map = {
    pending: { label: "対応待ち", color: palette.amber, bg: palette.amberSoft },
    accepted: { label: "承認済み", color: palette.green, bg: palette.greenSoft },
    completed: { label: "商談完了", color: palette.blue, bg: palette.blueSoft },
    declined: { label: "辞退", color: palette.textMuted, bg: "rgba(85,85,106,0.12)" },
  };
  const s = map[status] || map.pending;
  return <Badge color={s.color} bg={s.bg}>{s.label}</Badge>;
}

function ResultBadge({ result }) {
  const map = {
    next_proposal: { label: "次回提案", color: palette.green, bg: palette.greenSoft },
    low_prospect: { label: "見込み薄", color: palette.textMuted, bg: "rgba(85,85,106,0.12)" },
    met: { label: "会えた", color: palette.blue, bg: palette.blueSoft },
  };
  const s = map[result];
  if (!s) return null;
  return <Badge color={s.color} bg={s.bg}>{s.label}</Badge>;
}

function ProgressBar({ current, total }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div
        style={{
          flex: 1,
          height: 4,
          background: palette.border,
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: `linear-gradient(90deg, ${palette.accent}, #818cf8)`,
            borderRadius: 2,
            transition: "width 0.6s cubic-bezier(0.16,1,0.3,1)",
          }}
        />
      </div>
      <span style={{ fontSize: 12, color: palette.textSub, fontVariantNumeric: "tabular-nums" }}>
        {current}/{total}
      </span>
    </div>
  );
}

function SponsorCard({ sponsor, matchReason, onAction, actionLabel, showReason = false }) {
  const [hover, setHover] = useState(false);
  const available = sponsor.capacity - sponsor.currentLoad;
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: hover ? palette.surfaceHover : palette.surface,
        border: `1px solid ${hover ? palette.borderLight : palette.border}`,
        borderRadius: 16,
        padding: 24,
        transition: "all 0.2s",
        cursor: "default",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: `linear-gradient(135deg, ${sponsor.color}22, ${sponsor.color}44)`,
            border: `1px solid ${sponsor.color}33`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            fontWeight: 700,
            color: sponsor.color,
            flexShrink: 0,
          }}
        >
          {sponsor.logo}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: palette.text, marginBottom: 2 }}>
            {sponsor.company}
          </div>
          <div style={{ fontSize: 13, color: palette.textSub, marginBottom: 10 }}>
            {sponsor.person}・{sponsor.role}
          </div>
          <div style={{ fontSize: 13, color: palette.textSub, lineHeight: 1.6, marginBottom: 12 }}>
            {sponsor.solution}
          </div>
          {showReason && matchReason && (
            <div
              style={{
                fontSize: 12,
                color: palette.accent,
                background: palette.accentSoft,
                padding: "8px 12px",
                borderRadius: 8,
                lineHeight: 1.5,
                marginBottom: 12,
              }}
            >
              💡 おすすめ理由：{matchReason}
            </div>
          )}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
            {sponsor.tags.map((t) => (
              <Badge key={t}>{t}</Badge>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div style={{ fontSize: 12, color: palette.textMuted }}>
              対応可能枠：
              <span style={{ color: available > 2 ? palette.green : available > 0 ? palette.amber : palette.red }}>
                残り{available}件
              </span>
            </div>
            {onAction && (
              <button
                onClick={onAction}
                style={{
                  background: `linear-gradient(135deg, ${palette.accent}, #818cf8)`,
                  color: "#fff",
                  border: "none",
                  borderRadius: 10,
                  padding: "10px 22px",
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "transform 0.15s, box-shadow 0.15s",
                  boxShadow: hover ? `0 4px 20px ${palette.accent}44` : "none",
                }}
              >
                {actionLabel || "この人と話したい"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Views ──

function AttendeeQuestions({ onComplete }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [animating, setAnimating] = useState(false);

  const q = QUESTIONS[step];

  const handleSelect = (idx) => {
    setSelected(idx);
    setAnimating(true);
    setTimeout(() => {
      const newAnswers = [...answers, { questionId: q.id, optionIdx: idx, option: q.options[idx] }];
      setAnswers(newAnswers);
      if (step < QUESTIONS.length - 1) {
        setStep(step + 1);
        setSelected(null);
        setAnimating(false);
      } else {
        onComplete(newAnswers);
      }
    }, 400);
  };

  return (
    <div style={{ maxWidth: 460, margin: "0 auto", padding: "24px 16px" }}>
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: palette.accentSoft,
            padding: "6px 16px",
            borderRadius: 20,
            marginBottom: 20,
          }}
        >
          <span style={{ fontSize: 14 }}>🎯</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: palette.accent }}>
            TOYNOVA SPEAKS 2026
          </span>
        </div>
        <h2
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: palette.text,
            margin: "0 0 8px",
            letterSpacing: "-0.02em",
          }}
        >
          あなたに最適な商談相手を見つけます
        </h2>
        <p style={{ fontSize: 14, color: palette.textSub, margin: 0 }}>
          5つの質問に答えるだけ（約1分）
        </p>
      </div>

      <ProgressBar current={step + 1} total={QUESTIONS.length} />

      <div style={{ marginTop: 32 }}>
        <div style={{ fontSize: 13, color: palette.textMuted, marginBottom: 8, fontWeight: 600 }}>
          Q{step + 1} / {QUESTIONS.length}
        </div>
        <h3
          style={{
            fontSize: 19,
            fontWeight: 700,
            color: palette.text,
            margin: "0 0 24px",
            lineHeight: 1.5,
          }}
        >
          {q.text}
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {q.options.map((opt, i) => {
            const isSelected = selected === i;
            return (
              <button
                key={i}
                onClick={() => !animating && handleSelect(i)}
                style={{
                  background: isSelected ? palette.accentSoft : palette.surface,
                  border: `1.5px solid ${isSelected ? palette.accent : palette.border}`,
                  borderRadius: 14,
                  padding: "16px 20px",
                  textAlign: "left",
                  fontSize: 15,
                  fontWeight: 500,
                  color: isSelected ? palette.accent : palette.text,
                  cursor: animating ? "default" : "pointer",
                  transition: "all 0.2s",
                  transform: isSelected ? "scale(0.98)" : "scale(1)",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function AttendeeResults({ answers, onRequest }) {
  const [requested, setRequested] = useState({});
  const [showConfirm, setShowConfirm] = useState(null);

  // Simple matching: pick top 2 sponsors based on Q1 tags
  const q1Tags = answers[0]?.option?.tags || [];
  const scored = SPONSORS.map((s) => {
    let score = 0;
    s.tags.forEach((t) => {
      if (q1Tags.includes(t)) score += 10;
    });
    score *= answers[1]?.option?.weight || 1;
    score *= answers[2]?.option?.weight || 1;
    return { ...s, score };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const matchReasons = {
    1: `「${answers[0]?.option?.label}」の課題に対応するソリューションを提供。${answers[1]?.option?.label}の導入タイムラインにマッチ。`,
    2: `「${answers[0]?.option?.label}」に特化したプラットフォーム。${answers[2]?.option?.label}のフェーズに最適。`,
    3: `「${answers[0]?.option?.label}」を支援するBI基盤。即時導入可能。`,
    4: `「${answers[0]?.option?.label}」に対応するセキュリティソリューション。`,
  };

  const handleRequest = (sponsor, action) => {
    if (action === "talk_now") {
      setShowConfirm(sponsor.id);
    } else {
      setRequested((p) => ({ ...p, [sponsor.id]: action }));
    }
  };

  const confirmRequest = (sponsor) => {
    setRequested((p) => ({ ...p, [sponsor.id]: "talk_now" }));
    setShowConfirm(null);
    if (onRequest) onRequest(sponsor);
  };

  return (
    <div style={{ maxWidth: 460, margin: "0 auto", padding: "24px 16px" }}>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: palette.greenSoft,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
            fontSize: 24,
          }}
        >
          ✅
        </div>
        <h2
          style={{
            fontSize: 20,
            fontWeight: 800,
            color: palette.text,
            margin: "0 0 6px",
          }}
        >
          あなたにおすすめの商談相手
        </h2>
        <p style={{ fontSize: 13, color: palette.textSub, margin: 0 }}>
          回答に基づいて、最適なスポンサー企業をマッチングしました
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {scored.map((sponsor, idx) => (
          <div key={sponsor.id}>
            {showConfirm === sponsor.id ? (
              <div
                style={{
                  background: palette.surface,
                  border: `1px solid ${palette.accent}`,
                  borderRadius: 16,
                  padding: 24,
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 600, color: palette.text, marginBottom: 8 }}>
                  {sponsor.person}さんに商談リクエストを送りますか？
                </div>
                <div style={{ fontSize: 13, color: palette.textSub, marginBottom: 20 }}>
                  あなたの課題情報が担当者に共有されます
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                  <button
                    onClick={() => setShowConfirm(null)}
                    style={{
                      background: palette.surface,
                      border: `1px solid ${palette.border}`,
                      borderRadius: 10,
                      padding: "10px 20px",
                      color: palette.textSub,
                      fontSize: 14,
                      cursor: "pointer",
                    }}
                  >
                    戻る
                  </button>
                  <button
                    onClick={() => confirmRequest(sponsor)}
                    style={{
                      background: `linear-gradient(135deg, ${palette.accent}, #818cf8)`,
                      border: "none",
                      borderRadius: 10,
                      padding: "10px 24px",
                      color: "#fff",
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    リクエストを送る
                  </button>
                </div>
              </div>
            ) : requested[sponsor.id] ? (
              <div
                style={{
                  background: palette.surface,
                  border: `1px solid ${palette.border}`,
                  borderRadius: 16,
                  padding: 24,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      background: palette.greenSoft,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 20,
                    }}
                  >
                    {requested[sponsor.id] === "talk_now" ? "🤝" : requested[sponsor.id] === "later" ? "🕐" : "📄"}
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: palette.text }}>
                      {sponsor.company}
                    </div>
                    <div style={{ fontSize: 13, color: palette.green, fontWeight: 600 }}>
                      {requested[sponsor.id] === "talk_now"
                        ? "リクエスト送信済み！担当者に通知しました"
                        : requested[sponsor.id] === "later"
                        ? "あとで話すリストに追加しました"
                        : "資料をお送りします"}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <SponsorCard
                  sponsor={sponsor}
                  matchReason={matchReasons[sponsor.id]}
                  showReason={true}
                />
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    marginTop: 10,
                    padding: "0 4px",
                  }}
                >
                  <button
                    onClick={() => handleRequest(sponsor, "talk_now")}
                    style={{
                      flex: 2,
                      background: `linear-gradient(135deg, ${palette.accent}, #818cf8)`,
                      border: "none",
                      borderRadius: 12,
                      padding: "13px 0",
                      color: "#fff",
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    🤝 今すぐ話したい
                  </button>
                  <button
                    onClick={() => handleRequest(sponsor, "later")}
                    style={{
                      flex: 1,
                      background: palette.surface,
                      border: `1px solid ${palette.border}`,
                      borderRadius: 12,
                      padding: "13px 0",
                      color: palette.textSub,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    🕐 あとで
                  </button>
                  <button
                    onClick={() => handleRequest(sponsor, "docs")}
                    style={{
                      flex: 1,
                      background: palette.surface,
                      border: `1px solid ${palette.border}`,
                      borderRadius: 12,
                      padding: "13px 0",
                      color: palette.textSub,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    📄 資料だけ
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function SponsorNotification() {
  const [activeMatch, setActiveMatch] = useState(0);
  const incoming = MOCK_MATCHES.filter((m) => m.status === "pending");
  const accepted = MOCK_MATCHES.filter((m) => m.status === "accepted");
  const completed = MOCK_MATCHES.filter((m) => m.status === "completed");

  const sponsor = SPONSORS[0]; // CloudSync perspective

  return (
    <div style={{ maxWidth: 460, margin: "0 auto", padding: "24px 16px" }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: `linear-gradient(135deg, ${sponsor.color}22, ${sponsor.color}44)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 15,
              fontWeight: 700,
              color: sponsor.color,
            }}
          >
            {sponsor.logo}
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: palette.text }}>
              {sponsor.company}
            </div>
            <div style={{ fontSize: 13, color: palette.textSub }}>スポンサー管理画面</div>
          </div>
        </div>

        {/* Stats */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 10,
            marginBottom: 24,
          }}
        >
          {[
            { label: "対応待ち", value: incoming.length, color: palette.amber },
            { label: "本日商談", value: accepted.length + completed.length, color: palette.green },
            { label: "残り枠", value: sponsor.capacity - sponsor.currentLoad, color: palette.accent },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                background: palette.surface,
                border: `1px solid ${palette.border}`,
                borderRadius: 12,
                padding: "14px 16px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 24, fontWeight: 800, color: s.color, fontVariantNumeric: "tabular-nums" }}>
                {s.value}
              </div>
              <div style={{ fontSize: 11, color: palette.textMuted, fontWeight: 600, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Incoming */}
      <div style={{ marginBottom: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: palette.amber, marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: palette.amber, display: "inline-block" }} />
          新着リクエスト
        </div>
        {incoming.map((m, i) => (
          <div
            key={i}
            style={{
              background: palette.surface,
              border: `1px solid ${palette.border}`,
              borderRadius: 14,
              padding: 18,
              marginBottom: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: palette.text }}>{m.attendeeName}</div>
                <div style={{ fontSize: 12, color: palette.textSub }}>{m.attendeeCompany}・{m.attendeeRole}</div>
              </div>
              <div style={{ fontSize: 11, color: palette.textMuted }}>{m.requestedAt}</div>
            </div>
            <div
              style={{
                fontSize: 12,
                color: palette.accent,
                background: palette.accentSoft,
                padding: "8px 12px",
                borderRadius: 8,
                marginBottom: 12,
                lineHeight: 1.5,
              }}
            >
              {m.matchReason}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              <Badge>{m.challenge}</Badge>
              <Badge color={palette.amber} bg={palette.amberSoft}>{m.urgency}</Badge>
              <Badge color={palette.textSub} bg="rgba(136,136,160,0.1)">{m.timeSlot}</Badge>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                style={{
                  flex: 1,
                  background: `linear-gradient(135deg, ${palette.green}, #34d399)`,
                  border: "none",
                  borderRadius: 10,
                  padding: "10px 0",
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✓ 承認
              </button>
              <button
                style={{
                  flex: 1,
                  background: palette.surface,
                  border: `1px solid ${palette.border}`,
                  borderRadius: 10,
                  padding: "10px 0",
                  color: palette.textSub,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                🕐 後で対応
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminDashboard() {
  const [filter, setFilter] = useState("all");

  const statusFilters = [
    { key: "all", label: "すべて" },
    { key: "pending", label: "対応待ち" },
    { key: "accepted", label: "承認済み" },
    { key: "completed", label: "商談完了" },
    { key: "declined", label: "辞退" },
  ];

  const filtered = filter === "all" ? MOCK_MATCHES : MOCK_MATCHES.filter((m) => m.status === filter);

  const stats = {
    total: MOCK_MATCHES.length,
    pending: MOCK_MATCHES.filter((m) => m.status === "pending").length,
    accepted: MOCK_MATCHES.filter((m) => m.status === "accepted").length,
    completed: MOCK_MATCHES.filter((m) => m.status === "completed").length,
    declined: MOCK_MATCHES.filter((m) => m.status === "declined").length,
  };

  return (
    <div style={{ padding: "24px 16px", maxWidth: 720, margin: "0 auto" }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <span style={{ fontSize: 20 }}>⚙️</span>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: palette.text, margin: 0 }}>
            マッチング管理
          </h2>
        </div>
        <p style={{ fontSize: 13, color: palette.textSub, margin: "4px 0 0" }}>
          TOYNOVA SPEAKS 2026 — リアルタイムマッチング運営画面
        </p>
      </div>

      {/* Summary */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 8,
          marginBottom: 24,
        }}
      >
        {[
          { label: "合計", value: stats.total, color: palette.text },
          { label: "対応待ち", value: stats.pending, color: palette.amber },
          { label: "承認済み", value: stats.accepted, color: palette.green },
          { label: "商談完了", value: stats.completed, color: palette.blue },
          { label: "辞退", value: stats.declined, color: palette.textMuted },
        ].map((s) => (
          <div
            key={s.label}
            style={{
              background: palette.surface,
              border: `1px solid ${palette.border}`,
              borderRadius: 10,
              padding: "12px 8px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 800, color: s.color, fontVariantNumeric: "tabular-nums" }}>
              {s.value}
            </div>
            <div style={{ fontSize: 10, color: palette.textMuted, fontWeight: 600, marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {statusFilters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            style={{
              background: filter === f.key ? palette.accentSoft : "transparent",
              border: `1px solid ${filter === f.key ? palette.accent : palette.border}`,
              borderRadius: 8,
              padding: "7px 14px",
              fontSize: 12,
              fontWeight: 600,
              color: filter === f.key ? palette.accent : palette.textSub,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {filtered.map((m, i) => (
          <div
            key={i}
            style={{
              background: palette.surface,
              border: `1px solid ${palette.border}`,
              borderRadius: 12,
              padding: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: palette.text }}>{m.attendeeName}</span>
                  <StatusBadge status={m.status} />
                  {m.result && <ResultBadge result={m.result} />}
                </div>
                <div style={{ fontSize: 12, color: palette.textSub }}>
                  {m.attendeeCompany}・{m.attendeeRole}
                </div>
              </div>
              <div style={{ fontSize: 11, color: palette.textMuted, textAlign: "right" }}>
                <div>{m.requestedAt}</div>
                <div>{m.timeSlot}</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
              <Badge>{m.challenge}</Badge>
              <Badge color={palette.amber} bg={palette.amberSoft}>{m.urgency}</Badge>
              <Badge color={palette.textSub} bg="rgba(136,136,160,0.1)">{m.stage}</Badge>
            </div>
            <div style={{ fontSize: 12, color: palette.textMuted, lineHeight: 1.5 }}>
              {m.matchReason}
            </div>
            {m.status === "pending" && (
              <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                <button
                  style={{
                    background: palette.greenSoft,
                    border: `1px solid ${palette.green}44`,
                    borderRadius: 8,
                    padding: "6px 16px",
                    fontSize: 12,
                    fontWeight: 600,
                    color: palette.green,
                    cursor: "pointer",
                  }}
                >
                  承認
                </button>
                <button
                  style={{
                    background: "transparent",
                    border: `1px solid ${palette.border}`,
                    borderRadius: 8,
                    padding: "6px 16px",
                    fontSize: 12,
                    fontWeight: 600,
                    color: palette.textSub,
                    cursor: "pointer",
                  }}
                >
                  別スポンサーへ振替
                </button>
                <button
                  style={{
                    background: "transparent",
                    border: `1px solid ${palette.border}`,
                    borderRadius: 8,
                    padding: "6px 16px",
                    fontSize: 12,
                    fontWeight: 600,
                    color: palette.textMuted,
                    cursor: "pointer",
                  }}
                >
                  辞退
                </button>
              </div>
            )}
            {m.status === "completed" && !m.result && (
              <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                {["会えた", "次回提案", "見込み薄"].map((r) => (
                  <button
                    key={r}
                    style={{
                      background: palette.surface,
                      border: `1px solid ${palette.border}`,
                      borderRadius: 8,
                      padding: "6px 14px",
                      fontSize: 12,
                      fontWeight: 600,
                      color: palette.textSub,
                      cursor: "pointer",
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main App ──

export default function App() {
  const [view, setView] = useState("attendee_q");
  const [answers, setAnswers] = useState(null);

  const tabs = [
    { key: "attendee_q", label: "来場者：質問", icon: "📝" },
    { key: "attendee_r", label: "来場者：結果", icon: "🎯" },
    { key: "sponsor", label: "スポンサー", icon: "🏢" },
    { key: "admin", label: "運営管理", icon: "⚙️" },
  ];

  return (
    <div
      style={{
        background: palette.bg,
        minHeight: "100vh",
        fontFamily:
          "'Hiragino Kaku Gothic ProN', 'Noto Sans JP', -apple-system, BlinkMacSystemFont, sans-serif",
        color: palette.text,
      }}
    >
      {/* Tab Navigation */}
      <div
        style={{
          position: "sticky",
          top: 0,
          background: `${palette.bg}ee`,
          backdropFilter: "blur(12px)",
          borderBottom: `1px solid ${palette.border}`,
          zIndex: 100,
          padding: "0 8px",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 0,
            maxWidth: 720,
            margin: "0 auto",
            overflowX: "auto",
          }}
        >
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setView(t.key)}
              style={{
                flex: 1,
                background: "none",
                border: "none",
                borderBottom: `2px solid ${view === t.key ? palette.accent : "transparent"}`,
                padding: "14px 8px",
                fontSize: 12,
                fontWeight: view === t.key ? 700 : 500,
                color: view === t.key ? palette.accent : palette.textMuted,
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.15s",
              }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ paddingBottom: 40 }}>
        {view === "attendee_q" && (
          <AttendeeQuestions
            onComplete={(a) => {
              setAnswers(a);
              setView("attendee_r");
            }}
          />
        )}
        {view === "attendee_r" && (
          <AttendeeResults
            answers={answers || [{ option: QUESTIONS[0].options[0] }, { option: QUESTIONS[1].options[1] }, { option: QUESTIONS[2].options[0] }]}
          />
        )}
        {view === "sponsor" && <SponsorNotification />}
        {view === "admin" && <AdminDashboard />}
      </div>
    </div>
  );
}
