import { useState, useRef, useEffect, useContext } from "react";
import axios from "axios";
import { AuthContext } from "../context/AuthContext.jsx";

export default function ChatAI() {
  const { user } = useContext(AuthContext); // 로그인 유저 정보
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  const chatEndRef = useRef(null);

  // 사용자 메시지 전송 및 AI 응답 처리
  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    // 사용자 메시지 추가 및 입력창 초기화
    const userMsg = { sender: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    const sendText = input;
    setInput("");

    try {
      // 백엔드 채팅 API 요청
      const res = await axios.post("http://localhost:5000/api/chat", {
        message: sendText,
        user_id: user?.id || null, // 유저 ID 함께 전송
      });

      // AI 응답 메시지 추가
      const aiMsg = { sender: "ai", text: res.data.reply };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.error("AI 통신 오류:", err);
      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: "AI 서버 응답이 없습니다." },
      ]);
    }
  };

  // 메시지 갱신 시 채팅창 하단으로 자동 스크롤
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="chat-container">
      <div className="chat-header">StyleBot YU</div>

      {/* 사용자 및 AI 메시지 출력 영역 */}
      <div className="chat-body">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`chat-bubble ${
              msg.sender === "user" ? "user-bubble" : "ai-bubble"
            }`}
          >
            {msg.text}
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* 메시지 입력 및 전송 영역 */}
      <form className="chat-form" onSubmit={sendMessage}>
        <input
          type="text"
          placeholder={
            user
              ? "오늘 어떤 상황인지 말해주면 코디 추천해줄게요."
              : "로그인하면 더 개인화된 추천이 가능해요."
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="chat-input"
        />
        <button type="submit" className="chat-button">
          전송
        </button>
      </form>
    </div>
  );
}