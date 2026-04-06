import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import "./Chat.css";

const API_BASE = import.meta.env.VITE_API_URL || "";

// 무신사 URL 감지 정규식
const MUSINSA_URL_REGEX = /https?:\/\/(www\.)?musinsa\.com\/[^\s]+/i;

export default function Chat({ userProfile }) {
  const [messages, setMessages] = useState([
    {
      role: "ai",
      content:
        "체형 프로필이 완성됐어요! 🎉\n\n무신사 상품 링크를 붙여넣어 주세요. 해당 옷이 고객님 체형에 실제로 어떻게 보일지 솔직하게 분석해드릴게요.\n\n예: https://www.musinsa.com/app/goods/12345",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);
  const [conversationHistory, setConversationHistory] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const addMessage = (role, content, extra = {}) => {
    setMessages((prev) => [
      ...prev,
      { role, content, timestamp: new Date(), ...extra },
    ]);
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput("");

    addMessage("user", userMsg);

    const isMusinsaUrl = MUSINSA_URL_REGEX.test(userMsg);

    setIsLoading(true);

    try {
      if (isMusinsaUrl) {
        // 상품 URL 분석 플로우
        addMessage("ai", "상품 정보를 가져오고 있어요... 잠시만요 🔍", {
          isTemp: true,
        });

        const urlMatch = userMsg.match(MUSINSA_URL_REGEX);
        const productUrl = urlMatch[0];

        const newHistory = [
          ...conversationHistory,
          { role: "user", content: `무신사 상품 분석 요청: ${productUrl}` },
        ];

        const res = await axios.post(`${API_BASE}/api/analyze`, {
          url: productUrl,
          userProfile,
          conversationHistory: newHistory,
        });

        // 임시 메시지 제거 후 실제 응답 추가
        setMessages((prev) => {
          const filtered = prev.filter((m) => !m.isTemp);
          return [
            ...filtered,
            {
              role: "ai",
              content: res.data.analysis,
              timestamp: new Date(),
              product: res.data.product,
            },
          ];
        });

        setCurrentProduct(res.data.product);

        const assistantMsg = res.data.analysis;
        setConversationHistory([
          ...newHistory,
          { role: "assistant", content: assistantMsg },
        ]);
      } else {
        // 일반 대화 플로우
        const newHistory = [
          ...conversationHistory,
          { role: "user", content: userMsg },
        ];

        const res = await axios.post(`${API_BASE}/api/analyze/chat`, {
          message: userMsg,
          userProfile,
          conversationHistory: newHistory,
        });

        addMessage("ai", res.data.response);
        setConversationHistory([
          ...newHistory,
          { role: "assistant", content: res.data.response },
        ]);
      }
    } catch (e) {
      setMessages((prev) => prev.filter((m) => !m.isTemp));
      const errorMsg =
        e.response?.data?.error || "잠시 오류가 발생했어요. 다시 시도해주세요.";
      addMessage("ai", `⚠️ ${errorMsg}`);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat">
      {/* 프로필 요약 */}
      {userProfile && (
        <div className="profile-summary">
          <div className="profile-summary-inner">
            <span className="profile-label">내 체형</span>
            <span className="profile-info">
              {[
                userProfile.height && `${userProfile.height}cm`,
                userProfile.size,
                userProfile.bodyShape,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
        </div>
      )}

      <div className="chat-container">
        <div className="messages-area">
          {messages.map((msg, i) => (
            <div key={i} className={`message message-${msg.role}`}>
              {msg.role === "ai" && <div className="ai-avatar">✦</div>}
              <div className="message-content">
                {msg.product && <ProductCard product={msg.product} />}
                <div className={`bubble ${msg.isTemp ? "bubble-temp" : ""}`}>
                  {msg.content.split("\n").map((line, j) => (
                    <React.Fragment key={j}>
                      {line}
                      {j < msg.content.split("\n").length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {isLoading && !messages.some((m) => m.isTemp) && (
            <div className="message message-ai">
              <div className="ai-avatar">✦</div>
              <div className="bubble loading-bubble">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="chat-footer">
          <div className="input-hint">
            무신사 상품 링크를 붙여넣거나 궁금한 점을 물어보세요
          </div>
          <div className="input-row">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="상품 링크 또는 질문을 입력하세요..."
              rows={2}
              disabled={isLoading}
            />
            <button
              className="send-btn"
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
            >
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product }) {
  if (!product) return null;

  return (
    <div className="product-card">
      {product.image && (
        <img
          src={product.image}
          alt={product.name}
          className="product-image"
          onError={(e) => (e.target.style.display = "none")}
        />
      )}
      <div className="product-info">
        {product.brand && (
          <span className="product-brand">{product.brand}</span>
        )}
        <p className="product-name">{product.name}</p>
        {product.price && (
          <span className="product-price">{product.price}</span>
        )}
        {product.tags && product.tags.length > 0 && (
          <div className="product-tags">
            {product.tags.slice(0, 4).map((tag, i) => (
              <span key={i} className="tag">
                {tag}
              </span>
            ))}
          </div>
        )}
        <a
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          className="product-link"
        >
          무신사에서 보기 →
        </a>
      </div>
    </div>
  );
}
