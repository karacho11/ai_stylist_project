import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./Onboarding.css";

const API_BASE = import.meta.env.VITE_API_URL || "";

export default function Onboarding({ onComplete }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationHistory, setConversationHistory] = useState([]);
  const messagesEndRef = useRef(null);

  // 첫 메시지 로드
  useEffect(() => {
    const fetchFirstMessage = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/onboard/first`);
        setMessages([
          {
            role: "ai",
            content: res.data.message,
            timestamp: new Date(),
          },
        ]);
      } catch (e) {
        setMessages([
          {
            role: "ai",
            content:
              "안녕하세요! 저는 AI 스타일링 비서예요 👋\n\n무신사 상품 링크를 보내주시면 \"이 옷이 내 체형에 실제로 어떻게 보일지\" 솔직하게 분석해드릴게요.\n\n먼저 몇 가지 여쭤볼게요. 키와 평소에 입으시는 사이즈를 알 수 있을까요? (예: 163cm, 상의 M, 하의 27)",
            timestamp: new Date(),
          },
        ]);
      }
    };
    fetchFirstMessage();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput("");

    const newMessages = [
      ...messages,
      { role: "user", content: userMsg, timestamp: new Date() },
    ];
    setMessages(newMessages);

    const newHistory = [
      ...conversationHistory,
      { role: "user", content: userMsg },
    ];

    setIsLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/api/onboard/chat`, {
        message: userMsg,
        conversationHistory: newHistory,
      });

      const aiResponse = res.data.response;
      setMessages([
        ...newMessages,
        { role: "ai", content: aiResponse, timestamp: new Date() },
      ]);

      setConversationHistory([
        ...newHistory,
        { role: "assistant", content: aiResponse },
      ]);

      // 온보딩 완료
      if (res.data.isComplete && res.data.profile) {
        setTimeout(() => {
          onComplete(res.data.profile);
        }, 1500);
      }
    } catch (e) {
      setMessages([
        ...newMessages,
        {
          role: "ai",
          content: "죄송해요, 잠시 오류가 발생했어요. 다시 시도해주세요.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="onboarding">
      <div className="onboarding-intro">
        <div className="intro-badge">체형 프로필 설정</div>
        <h1>나에게 맞는 옷 찾기,<br />이제 AI가 도와드릴게요</h1>
        <p>잠깐의 대화로 체형 프로필을 완성하면<br />무신사 상품을 내 체형 기준으로 분석해드려요</p>
      </div>

      <div className="onboarding-chat">
        <div className="messages-area">
          {messages.map((msg, i) => (
            <div key={i} className={`message message-${msg.role}`}>
              {msg.role === "ai" && (
                <div className="ai-avatar">✦</div>
              )}
              <div className="bubble">
                {msg.content.split("\n").map((line, j) => (
                  <React.Fragment key={j}>
                    {line}
                    {j < msg.content.split("\n").length - 1 && <br />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="message message-ai">
              <div className="ai-avatar">✦</div>
              <div className="bubble loading-bubble">
                <span></span><span></span><span></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-area">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="답변을 입력해주세요..."
            rows={2}
            disabled={isLoading}
          />
          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
