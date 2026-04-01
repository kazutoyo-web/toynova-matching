import { useState } from "react";

// ── TOYNOVA Brand Tokens ──
const B = {
  black: "#0C0C0C", dark: "#1A1A1A", mid: "#2D2D2D", light: "#404040",
  cyan: "#00D4D4", cyanS: "rgba(0,212,212,0.10)", cyanM: "rgba(0,212,212,0.20)",
  orange: "#FF4D00", orangeS: "rgba(255,77,0,0.10)",
  white: "#F0F0F0", sub: "#A0A0A0", muted: "#666666",
  green: "#00C853", greenS: "rgba(0,200,83,0.12)",
  amber: "#FFB300", amberS: "rgba(255,179,0,0.12)",
  blue: "#2196F3", blueS: "rgba(33,150,243,0.12)",
};
const F = "'Noto Sans JP','Hiragino Kaku Gothic ProN',-apple-system,sans-serif";

function Logo({ size = 120 }) {
  return (
    <svg viewBox="0 0 240 42" width={size} height={size * 0.175} xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="33" fontFamily={F} fontWeight="900" fontSize="36" fill={B.white} letterSpacing="3">TOY</text>
      <g transform="translate(94,0)">
        <text x="0" y="33" fontFamily={F} fontWeight="900" fontSize="36" fill={B.white}>N</text>
        <rect x="9" y="5" width="5.5" height="16" rx="1" fill={B.orange} transform="rotate(-22 12 13)" />
        <rect x="9" y="18" width="5.5" height="16" rx="1" fill={B.cyan} transform="rotate(-22 12 26)" />
      </g>
      <text x="122" y="33" fontFamily={F} fontWeight="900" fontSize="36" fill={B.white} letterSpacing="3">OVA</text>
    </svg>
  );
}

function Slash({ h = 4 }) {
  return (
    <div style={{ width: "100%", height: h, overflow: "hidden" }}>
      <svg width="100%" height={h} preserveAspectRatio="none" viewBox="0 0 400 4">
        <defs>
          <pattern id="sb" width="10" height="4" patternUnits="userSpaceOnUse" patternTransform="skewX(-32)">
            <rect width="5" height="4" fill={B.cyan} /><rect x="5" width="5" height="4" fill={B.orange} />
          </pattern>
        </defs>
        <rect width="400" height="4" fill="url(#sb)" />
      </svg>
    </div>
  );
}

// ── Data ──
const SP = [
  { id:1, co:"CloudSync Technologies", logo:"CS", person:"田中 恵理", role:"セールスマネージャー", color:B.cyan, sol:"クラウド移行・マルチクラウド運用の自動化プラットフォーム", tags:["DX推進","クラウド移行","コスト最適化"], cap:8, load:3 },
  { id:2, co:"TalentBridge", logo:"TB", person:"佐藤 健一", role:"事業開発部長", color:B.orange, sol:"エンジニア採用特化AIマッチングプラットフォーム", tags:["人材確保","採用効率化","エンジニア採用"], cap:6, load:1 },
  { id:3, co:"DataPulse Analytics", logo:"DP", person:"鈴木 美咲", role:"カスタマーサクセス責任者", color:B.blue, sol:"リアルタイムBI・データ統合ダッシュボード", tags:["データ活用","DX推進","意思決定高速化"], cap:5, load:4 },
  { id:4, co:"SecureNest", logo:"SN", person:"山田 翔太", role:"ソリューションアーキテクト", color:"#9C27B0", sol:"ゼロトラスト・セキュリティ導入支援", tags:["セキュリティ強化","コンプライアンス","リスク管理"], cap:7, load:2 },
];
const QS = [
  { id:1, text:"今もっとも解決したい課題は？", opts:[
    { label:"DX推進・クラウド移行", tags:["DX推進","クラウド移行"] },
    { label:"人材確保・採用の効率化", tags:["人材確保","採用効率化","エンジニア採用"] },
    { label:"データ活用・意思決定の高速化", tags:["データ活用","意思決定高速化"] },
    { label:"セキュリティ・コンプライアンス強化", tags:["セキュリティ強化","コンプライアンス","リスク管理"] },
  ]},
  { id:2, text:"いつまでに解決したいですか？", opts:[
    { label:"今すぐ（1ヶ月以内）", w:1.5 }, { label:"3ヶ月以内", w:1.2 },
    { label:"半年以内", w:1.0 }, { label:"情報収集段階", w:0.7 },
  ]},
  { id:3, text:"現在の検討段階を教えてください", opts:[
    { label:"すでにツール/サービスを比較中", w:1.4 }, { label:"課題は明確、解決策を探し始めた", w:1.1 },
    { label:"課題は感じているがまだ整理できていない", w:0.9 }, { label:"上司/チームに提案するための情報収集", w:0.8 },
  ]},
  { id:4, text:"あなたの担当領域は？", opts:[
    { label:"経営企画・事業戦略" }, { label:"情報システム・IT部門" },
    { label:"人事・HR" }, { label:"営業・マーケティング" },
  ]},
  { id:5, text:"本日お話しやすい時間帯はいつですか？", opts:[
    { label:"午前（10:30〜12:00）" }, { label:"午後前半（13:00〜14:30）" },
    { label:"午後後半（14:30〜16:00）" }, { label:"いつでもOK" },
  ]},
];
const MM = [
  { name:"高橋 直樹", co:"株式会社テクノギア", role:"情報システム部 部長", ch:"DX推進・クラウド移行", urg:"3ヶ月以内", stg:"比較中", slot:"13:00〜13:30", st:"pending", at:"10:42", reason:"クラウド移行の比較検討中。3ヶ月以内の導入希望。" },
  { name:"中村 絵美", co:"グローバルメディア株式会社", role:"CTO", ch:"データ活用", urg:"今すぐ", stg:"解決策を探し始めた", slot:"10:30〜11:00", st:"accepted", at:"10:15", reason:"データ統合に課題。即導入意向あり。" },
  { name:"小林 拓也", co:"フューチャーリンク株式会社", role:"人事部 マネージャー", ch:"人材確保・採用の効率化", urg:"半年以内", stg:"情報収集", slot:"14:30〜15:00", st:"pending", at:"11:03", reason:"エンジニア採用に課題。情報収集段階。" },
  { name:"渡辺 あかね", co:"Astra Holdings", role:"経営企画室", ch:"セキュリティ強化", urg:"3ヶ月以内", stg:"比較中", slot:"11:30〜12:00", st:"completed", at:"09:55", reason:"ゼロトラスト導入を比較中。予算確保済み。", result:"next_proposal" },
  { name:"伊藤 慧", co:"株式会社クロスフィールド", role:"営業部長", ch:"DX推進", urg:"情報収集段階", stg:"整理できていない", slot:"午後前半", st:"declined", at:"10:50", reason:"DXに関心あり。検討初期。" },
];

// ── Components ──
function Bdg({ children, color=B.cyan, bg=B.cyanS }) {
  return <span style={{ display:"inline-block", fontSize:11, fontWeight:600, color, background:bg, padding:"3px 10px", borderRadius:4, letterSpacing:"0.02em" }}>{children}</span>;
}
function StBdg({ st }) {
  const m = { pending:{l:"対応待ち",c:B.amber,b:B.amberS}, accepted:{l:"承認済み",c:B.green,b:B.greenS}, completed:{l:"商談完了",c:B.blue,b:B.blueS}, declined:{l:"辞退",c:B.muted,b:"rgba(102,102,102,0.12)"} };
  const s = m[st]||m.pending; return <Bdg color={s.c} bg={s.b}>{s.l}</Bdg>;
}
function Btn({ children, onClick, v="p", sx={} }) {
  const base = { borderRadius:6, padding:"11px 20px", fontSize:14, fontWeight:700, cursor:"pointer", fontFamily:F, transition:"all 0.15s", border:"none" };
  const vs = { p:{ background:`linear-gradient(135deg,${B.cyan},${B.orange})`, color:B.black, fontWeight:800 }, s:{ background:B.dark, color:B.sub, border:`1px solid ${B.mid}` }, g:{ background:"transparent", color:B.sub, border:`1px solid ${B.mid}` } };
  return <button onClick={onClick} style={{ ...base, ...vs[v], ...sx }}>{children}</button>;
}

// ── Views ──
function VQ({ onDone }) {
  const [step,setStep]=useState(0), [ans,setAns]=useState([]), [sel,setSel]=useState(null), [anim,setAnim]=useState(false);
  const q=QS[step];
  const pick=(i)=>{ setSel(i); setAnim(true); setTimeout(()=>{ const na=[...ans,{qid:q.id,idx:i,opt:q.opts[i]}]; setAns(na); if(step<QS.length-1){setStep(step+1);setSel(null);setAnim(false);}else{onDone(na);} },400); };
  const pct=Math.round(((step+1)/QS.length)*100);
  return (
    <div style={{ maxWidth:460, margin:"0 auto", padding:"24px 16px" }}>
      <div style={{ textAlign:"center", marginBottom:32 }}>
        <div style={{ marginBottom:14 }}><Logo size={140} /></div>
        <Slash h={4} />
        <div style={{ marginTop:18 }}>
          <div style={{ display:"inline-flex", background:B.cyanS, padding:"5px 14px", borderRadius:4, marginBottom:14 }}>
            <span style={{ fontSize:12, fontWeight:700, color:B.cyan, letterSpacing:"0.1em" }}>SPEAKS 2026</span>
          </div>
          <h2 style={{ fontSize:21, fontWeight:800, color:B.white, margin:"0 0 6px", lineHeight:1.4 }}>あなたに最適な商談相手を<br/>見つけます</h2>
          <p style={{ fontSize:13, color:B.sub, margin:0 }}>5つの質問に答えるだけ（約1分）</p>
        </div>
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:28 }}>
        <div style={{ flex:1, height:3, background:B.mid, overflow:"hidden" }}>
          <div style={{ width:`${pct}%`, height:"100%", background:`linear-gradient(90deg,${B.cyan},${B.orange})`, transition:"width 0.5s ease" }} />
        </div>
        <span style={{ fontSize:12, color:B.sub }}>{step+1}/{QS.length}</span>
      </div>
      <div style={{ fontSize:12, color:B.muted, marginBottom:6, fontWeight:700, letterSpacing:"0.05em" }}>Q{step+1}</div>
      <h3 style={{ fontSize:18, fontWeight:700, color:B.white, margin:"0 0 22px", lineHeight:1.5 }}>{q.text}</h3>
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {q.opts.map((o,i)=>{
          const s=sel===i;
          return <button key={i} onClick={()=>!anim&&pick(i)} style={{
            background:s?B.cyanS:B.dark, border:`1.5px solid ${s?B.cyan:B.mid}`,
            borderRadius:8, padding:"15px 18px", textAlign:"left", fontSize:14, fontWeight:600,
            color:s?B.cyan:B.white, cursor:anim?"default":"pointer", fontFamily:F,
            borderLeft:s?`4px solid ${B.cyan}`:`4px solid transparent`, transition:"all 0.2s",
          }}>{o.label}</button>;
        })}
      </div>
    </div>
  );
}

function VR({ answers }) {
  const [req,setReq]=useState({}), [cfm,setCfm]=useState(null);
  const t=answers[0]?.opt?.tags||[];
  const scored=SP.map(s=>{let sc=0;s.tags.forEach(x=>{if(t.includes(x))sc+=10});sc*=(answers[1]?.opt?.w||1);sc*=(answers[2]?.opt?.w||1);return{...s,sc}}).sort((a,b)=>b.sc-a.sc).slice(0,2);
  const reasons={1:`「${answers[0]?.opt?.label}」の課題に対応。${answers[1]?.opt?.label}のタイムラインにぴったり。`,2:`「${answers[0]?.opt?.label}」に特化。${answers[2]?.opt?.label}のフェーズに最適。`,3:`「${answers[0]?.opt?.label}」を支援するBI基盤。`,4:`「${answers[0]?.opt?.label}」に対応するセキュリティソリューション。`};
  return (
    <div style={{ maxWidth:460, margin:"0 auto", padding:"24px 16px" }}>
      <div style={{ textAlign:"center", marginBottom:24 }}>
        <div style={{ width:50,height:50,borderRadius:6,background:`linear-gradient(135deg,${B.cyanS},${B.orangeS})`,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px",fontSize:22 }}>✦</div>
        <h2 style={{ fontSize:19,fontWeight:800,color:B.white,margin:"0 0 4px" }}>あなたにぴったりの商談相手</h2>
        <p style={{ fontSize:13,color:B.sub,margin:"0 0 12px" }}>回答に基づいてマッチングしました</p>
        <Slash h={3} />
      </div>
      <div style={{ display:"flex",flexDirection:"column",gap:16 }}>
        {scored.map(sp=>(
          <div key={sp.id}>
            {cfm===sp.id?(
              <div style={{ background:B.dark,border:`1px solid ${B.cyan}`,borderRadius:10,padding:24,textAlign:"center" }}>
                <div style={{ fontSize:15,fontWeight:600,color:B.white,marginBottom:8 }}>{sp.person}さんにリクエストを送りますか？</div>
                <div style={{ fontSize:13,color:B.sub,marginBottom:20 }}>あなたの課題情報が担当者に共有されます</div>
                <div style={{ display:"flex",gap:10,justifyContent:"center" }}>
                  <Btn v="g" onClick={()=>setCfm(null)}>戻る</Btn>
                  <Btn onClick={()=>{setReq(p=>({...p,[sp.id]:"talk_now"}));setCfm(null)}}>リクエストを送る</Btn>
                </div>
              </div>
            ):req[sp.id]?(
              <div style={{ background:B.dark,border:`1px solid ${B.mid}`,borderRadius:10,padding:20 }}>
                <div style={{ display:"flex",alignItems:"center",gap:12 }}>
                  <div style={{ width:44,height:44,borderRadius:6,background:req[sp.id]==="talk_now"?B.greenS:B.cyanS,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18 }}>
                    {req[sp.id]==="talk_now"?"🤝":req[sp.id]==="later"?"🕐":"📄"}
                  </div>
                  <div>
                    <div style={{ fontSize:14,fontWeight:700,color:B.white }}>{sp.co}</div>
                    <div style={{ fontSize:12,color:B.green,fontWeight:600 }}>
                      {req[sp.id]==="talk_now"?"リクエスト送信済み！":req[sp.id]==="later"?"あとでリストに追加":"資料をお送りします"}
                    </div>
                  </div>
                </div>
              </div>
            ):(
              <div>
                <div style={{ background:B.dark,border:`1px solid ${B.mid}`,borderRadius:10,padding:20,borderTop:`3px solid ${sp.color}` }}>
                  <div style={{ display:"flex",alignItems:"flex-start",gap:14 }}>
                    <div style={{ width:44,height:44,borderRadius:6,background:`${sp.color}18`,border:`1px solid ${sp.color}33`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:800,color:sp.color,flexShrink:0 }}>{sp.logo}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:16,fontWeight:800,color:B.white,marginBottom:2 }}>{sp.co}</div>
                      <div style={{ fontSize:12,color:B.sub,marginBottom:10 }}>{sp.person}・{sp.role}</div>
                      <div style={{ fontSize:13,color:B.sub,lineHeight:1.6,marginBottom:10 }}>{sp.sol}</div>
                      <div style={{ fontSize:12,color:B.cyan,background:B.cyanS,padding:"8px 12px",borderRadius:6,marginBottom:10,lineHeight:1.5,borderLeft:`3px solid ${B.cyan}` }}>
                        おすすめ理由：{reasons[sp.id]}
                      </div>
                      <div style={{ display:"flex",gap:6,flexWrap:"wrap" }}>{sp.tags.map(t=><Bdg key={t}>{t}</Bdg>)}</div>
                    </div>
                  </div>
                </div>
                <div style={{ display:"flex",gap:8,marginTop:8 }}>
                  <Btn onClick={()=>setCfm(sp.id)} sx={{ flex:2 }}>🤝 今すぐ話したい</Btn>
                  <Btn v="s" onClick={()=>setReq(p=>({...p,[sp.id]:"later"}))} sx={{ flex:1 }}>🕐 あとで</Btn>
                  <Btn v="s" onClick={()=>setReq(p=>({...p,[sp.id]:"docs"}))} sx={{ flex:1 }}>📄 資料</Btn>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function VSp() {
  const sp=SP[0], inc=MM.filter(m=>m.st==="pending"), acc=MM.filter(m=>m.st==="accepted"), comp=MM.filter(m=>m.st==="completed");
  return (
    <div style={{ maxWidth:460,margin:"0 auto",padding:"24px 16px" }}>
      <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:16 }}>
        <div style={{ width:42,height:42,borderRadius:6,background:`${sp.color}18`,border:`1px solid ${sp.color}33`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:800,color:sp.color }}>{sp.logo}</div>
        <div><div style={{ fontSize:16,fontWeight:800,color:B.white }}>{sp.co}</div><div style={{ fontSize:12,color:B.sub }}>スポンサー管理画面</div></div>
      </div>
      <Slash h={3} />
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,margin:"16px 0 20px" }}>
        {[{l:"対応待ち",v:inc.length,c:B.amber},{l:"本日商談",v:acc.length+comp.length,c:B.green},{l:"残り枠",v:sp.cap-sp.load,c:B.cyan}].map(s=>(
          <div key={s.l} style={{ background:B.dark,border:`1px solid ${B.mid}`,borderRadius:8,padding:"14px 12px",textAlign:"center" }}>
            <div style={{ fontSize:26,fontWeight:900,color:s.c,fontVariantNumeric:"tabular-nums" }}>{s.v}</div>
            <div style={{ fontSize:10,color:B.muted,fontWeight:700,marginTop:2,letterSpacing:"0.05em" }}>{s.l}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize:12,fontWeight:700,color:B.orange,marginBottom:12,display:"flex",alignItems:"center",gap:6 }}>
        <span style={{ width:8,height:8,borderRadius:"50%",background:B.orange,display:"inline-block" }} /> 新着リクエスト
      </div>
      {inc.map((m,i)=>(
        <div key={i} style={{ background:B.dark,border:`1px solid ${B.mid}`,borderRadius:10,padding:18,marginBottom:10,borderLeft:`3px solid ${B.orange}` }}>
          <div style={{ display:"flex",justifyContent:"space-between",marginBottom:10 }}>
            <div><div style={{ fontSize:15,fontWeight:700,color:B.white }}>{m.name}</div><div style={{ fontSize:12,color:B.sub }}>{m.co}・{m.role}</div></div>
            <div style={{ fontSize:11,color:B.muted }}>{m.at}</div>
          </div>
          <div style={{ fontSize:12,color:B.cyan,background:B.cyanS,padding:"8px 12px",borderRadius:6,marginBottom:12,lineHeight:1.5 }}>{m.reason}</div>
          <div style={{ display:"flex",gap:6,flexWrap:"wrap",marginBottom:12 }}>
            <Bdg>{m.ch}</Bdg><Bdg color={B.amber} bg={B.amberS}>{m.urg}</Bdg><Bdg color={B.sub} bg="rgba(160,160,160,0.1)">{m.slot}</Bdg>
          </div>
          <div style={{ display:"flex",gap:8 }}>
            <Btn onClick={()=>{}} sx={{ flex:1,background:B.green,color:B.black }}>✓ 承認</Btn>
            <Btn v="g" onClick={()=>{}} sx={{ flex:1 }}>🕐 後で対応</Btn>
          </div>
        </div>
      ))}
    </div>
  );
}

function VA() {
  const [fil,setFil]=useState("all");
  const fs=[{k:"all",l:"すべて"},{k:"pending",l:"対応待ち"},{k:"accepted",l:"承認済み"},{k:"completed",l:"商談完了"},{k:"declined",l:"辞退"}];
  const fd=fil==="all"?MM:MM.filter(m=>m.st===fil);
  const ct={total:MM.length,pending:MM.filter(m=>m.st==="pending").length,accepted:MM.filter(m=>m.st==="accepted").length,completed:MM.filter(m=>m.st==="completed").length,declined:MM.filter(m=>m.st==="declined").length};
  return (
    <div style={{ padding:"24px 16px",maxWidth:720,margin:"0 auto" }}>
      <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4 }}>
        <Logo size={100} />
        <span style={{ fontSize:11,color:B.muted,fontWeight:600,letterSpacing:"0.05em" }}>ADMIN</span>
      </div>
      <Slash h={3} />
      <h2 style={{ fontSize:18,fontWeight:800,color:B.white,margin:"16px 0 4px" }}>マッチング管理</h2>
      <p style={{ fontSize:12,color:B.sub,margin:"0 0 20px" }}>SPEAKS 2026 — リアルタイムマッチング運営画面</p>
      <div style={{ display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8,marginBottom:20 }}>
        {[{l:"合計",v:ct.total,c:B.white},{l:"対応待ち",v:ct.pending,c:B.amber},{l:"承認済み",v:ct.accepted,c:B.green},{l:"商談完了",v:ct.completed,c:B.blue},{l:"辞退",v:ct.declined,c:B.muted}].map(s=>(
          <div key={s.l} style={{ background:B.dark,border:`1px solid ${B.mid}`,borderRadius:6,padding:"12px 6px",textAlign:"center" }}>
            <div style={{ fontSize:22,fontWeight:900,color:s.c,fontVariantNumeric:"tabular-nums" }}>{s.v}</div>
            <div style={{ fontSize:9,color:B.muted,fontWeight:700,marginTop:2,letterSpacing:"0.05em" }}>{s.l}</div>
          </div>
        ))}
      </div>
      <div style={{ display:"flex",gap:6,marginBottom:16,flexWrap:"wrap" }}>
        {fs.map(f=>(
          <button key={f.k} onClick={()=>setFil(f.k)} style={{
            background:fil===f.k?B.cyanS:"transparent",border:`1px solid ${fil===f.k?B.cyan:B.mid}`,
            borderRadius:4,padding:"6px 14px",fontSize:12,fontWeight:600,
            color:fil===f.k?B.cyan:B.sub,cursor:"pointer",fontFamily:F,
          }}>{f.l}</button>
        ))}
      </div>
      <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
        {fd.map((m,i)=>(
          <div key={i} style={{
            background:B.dark,border:`1px solid ${B.mid}`,borderRadius:8,padding:16,
            borderLeft:`3px solid ${m.st==="pending"?B.orange:m.st==="accepted"?B.green:m.st==="completed"?B.blue:B.muted}`,
          }}>
            <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
              <div>
                <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:4 }}>
                  <span style={{ fontSize:14,fontWeight:700,color:B.white }}>{m.name}</span>
                  <StBdg st={m.st} />
                  {m.result&&<Bdg color={B.green} bg={B.greenS}>次回提案</Bdg>}
                </div>
                <div style={{ fontSize:12,color:B.sub }}>{m.co}・{m.role}</div>
              </div>
              <div style={{ fontSize:11,color:B.muted,textAlign:"right" }}><div>{m.at}</div><div>{m.slot}</div></div>
            </div>
            <div style={{ display:"flex",gap:6,flexWrap:"wrap",marginBottom:8 }}>
              <Bdg>{m.ch}</Bdg><Bdg color={B.amber} bg={B.amberS}>{m.urg}</Bdg><Bdg color={B.sub} bg="rgba(160,160,160,0.1)">{m.stg}</Bdg>
            </div>
            <div style={{ fontSize:12,color:B.muted,lineHeight:1.5 }}>{m.reason}</div>
            {m.st==="pending"&&(
              <div style={{ display:"flex",gap:6,marginTop:10 }}>
                <button style={{ background:B.greenS,border:`1px solid ${B.green}44`,borderRadius:4,padding:"6px 14px",fontSize:12,fontWeight:600,color:B.green,cursor:"pointer",fontFamily:F }}>承認</button>
                <button style={{ background:"transparent",border:`1px solid ${B.mid}`,borderRadius:4,padding:"6px 14px",fontSize:12,fontWeight:600,color:B.sub,cursor:"pointer",fontFamily:F }}>保留</button>
                <button style={{ background:"transparent",border:`1px solid ${B.mid}`,borderRadius:4,padding:"6px 14px",fontSize:12,fontWeight:600,color:B.muted,cursor:"pointer",fontFamily:F }}>辞退</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main ──
export default function App() {
  const [view,setView]=useState("attendee_q"), [answers,setAnswers]=useState(null);
  const tabs=[{k:"attendee_q",l:"来場者：質問",i:"📋"},{k:"attendee_r",l:"来場者：結果",i:"🎯"},{k:"sponsor",l:"スポンサー",i:"🏢"},{k:"admin",l:"運営管理",i:"⚙️"}];
  return (
    <div style={{ background:B.black,minHeight:"100vh",fontFamily:F,color:B.white }}>
      <div style={{ position:"sticky",top:0,background:`${B.black}f0`,backdropFilter:"blur(12px)",zIndex:100 }}>
        <div style={{ display:"flex",maxWidth:720,margin:"0 auto",overflowX:"auto" }}>
          {tabs.map(t=>(
            <button key={t.k} onClick={()=>setView(t.k)} style={{
              flex:1,background:"none",border:"none",
              borderBottom:view===t.k?`2px solid ${B.cyan}`:`2px solid transparent`,
              padding:"14px 8px",fontSize:12,fontWeight:view===t.k?700:500,
              color:view===t.k?B.cyan:B.muted,cursor:"pointer",whiteSpace:"nowrap",fontFamily:F,
            }}>{t.i} {t.l}</button>
          ))}
        </div>
        <Slash h={2} />
      </div>
      <div style={{ paddingBottom:40 }}>
        {view==="attendee_q"&&<VQ onDone={a=>{setAnswers(a);setView("attendee_r")}} />}
        {view==="attendee_r"&&<VR answers={answers||[{opt:QS[0].opts[0]},{opt:QS[1].opts[1]},{opt:QS[2].opts[0]}]} />}
        {view==="sponsor"&&<VSp />}
        {view==="admin"&&<VA />}
      </div>
      <div style={{ textAlign:"center",padding:"20px 0 30px" }}>
        <Logo size={80} />
        <div style={{ fontSize:10,color:B.muted,marginTop:8,letterSpacing:"0.05em" }}>© TOYNOVA Inc.</div>
      </div>
    </div>
  );
}
