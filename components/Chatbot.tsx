"use client";

import { storedLang } from "@/lib/i18n/translate";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import "./won.css";

// 원이(SYU ONE 3D 캐릭터) 혼잣말. public/won/won.js 가 읽습니다. 화면 언어에 맞춰 고릅니다.
const WON_LINES_BY_LANG: Record<string, string[]> = {
  ko: [
    "안녕하세요. 원이라고 해요~",
    "변압기 상태·알람, 편하게 물어보세요!",
    "수소·메탄·온도·유면 자료를 찾아 바로 알려 드릴게요.",
    "헤헤, 간지러워요~",
  ],
  en: [
    "Hello, I'm Wonyi!",
    "Ask me anything about transformer status and alarms.",
    "I'll look up hydrogen, methane, temperature and oil level data for you.",
    "Hehe, that tickles!",
  ],
  ja: [
    "こんにちは。ウォニです。",
    "変圧器の状態やアラームについて、気軽に聞いてください。",
    "水素・メタン・温度・油面のデータをすぐにお調べします。",
    "えへへ、くすぐったいです。",
  ],
};
const WON_LINES = WON_LINES_BY_LANG[typeof window === "undefined" ? "ko" : storedLang()] ?? WON_LINES_BY_LANG.ko;

type WonWindow = Window & { WON_LINES?: string[] };
// won.js 가 처음 읽을 때 이미 있어야 하므로 화면을 그리기 전에 넣어 둡니다.
if (typeof window !== "undefined") (window as WonWindow).WON_LINES = WON_LINES;

interface ChatMessage {
  role: "user" | "assistant" | "tool";
  content: string;
}

/** 답변에 섞여 오는 마크다운 기호(**, #, `)를 지워 평문으로 보여 줍니다. */
function plain(t: string): string {
  return t.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#{1,6}\s+/gm, "").replace(/`([^`]+)`/g, "$1");
}

const SUGGESTIONS = [
  "지금 위험·경고 상태인 설비 알려줘",
  "MOD-1 상태 어때?",
  "수소가스 기준 초과한 설비 보여줘",
  "최근 24시간 알람 몇 건이야?",
  "온도 경고 임계치를 70도로 바꿔줘",
];

export default function Chatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;

    const history = [...messages, { role: "user" as const, content: question }];
    setMessages(history);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang: storedLang(),
          messages: history
            .filter((m) => m.role !== "tool")
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: json.error ?? "답변을 가져오지 못했습니다." },
        ]);
        return;
      }

      const added: ChatMessage[] = [];
      if (Array.isArray(json.actions) && json.actions.length) {
        added.push({ role: "tool", content: "관제 자료를 조회했습니다." });
      }
      added.push({ role: "assistant", content: json.reply ?? "(응답 없음)" });
      setMessages((prev) => [...prev, ...added]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "서버에 연결할 수 없습니다." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    (window as WonWindow).WON_LINES = WON_LINES;
  }, []);

  return (
    <div className="chat-page dchat">
      <Script src="/won/won.js?v=20261229" strategy="afterInteractive" />
      <div className="chat-head">
        <h2>원이 · 변압기 관제 도우미</h2>
        <button disabled={!messages.length || busy} onClick={() => setMessages([])}>
          대화 초기화
        </button>
      </div>

      <div className="chat-body" ref={bodyRef} id="messages" role="log" aria-label="대화 내용">
        {messages.length === 0 && (
          <>
            <div className="chat-welcome" id="welcome">
              <img src="/brand/won-3d.svg" alt="원이" width={96} height={96} />
              <p>원이라고 해요. 무엇을 도와드릴까요?</p>
            </div>
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chat-suggest" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`chat-msg ${m.role === "user" ? "user message" : m.role === "tool" ? "tool" : "bot message assistant"}`}
          >
            <div className="chat-bubble">{m.role === "assistant" ? plain(m.content) : m.content}</div>
          </div>
        ))}

        {busy && (
          <div className="chat-msg bot message assistant won-wait">
            <div className="chat-bubble message-text">확인 중</div>
          </div>
        )}
      </div>

      <form
        className="chat-foot"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <input
          placeholder="원이에게 물어보세요"
          aria-label="질문"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy}
        />
        <button className="btn primary" type="submit" disabled={busy || !input.trim()}>
          보내기
        </button>
      </form>
    </div>
  );
}
