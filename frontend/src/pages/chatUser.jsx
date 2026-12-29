import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import "../App.css";

// Socket.IO를 이용한 WebSocket 서버 연결
const socket = io("http://localhost:5000", {
  transports: ["websocket"],
});

export default function ChatUser() {
  // 채팅 상태 관리
  const [nickname, setNickname] = useState("");
  const [joined, setJoined] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [userList, setUserList] = useState([]);

  // 자동 스크롤을 위한 DOM 참조
  const chatEndRef = useRef(null);

  // Socket.IO 이벤트 리스너 등록
  useEffect(() => {
    // 서버 연결 확인
    socket.on("connect", () => console.log("서버와 연결됨:", socket.id));

    // 수신 메시지 추가
    socket.on("chat_message", (msg) =>
      setMessages((prev) => [...prev, { sender: "server", text: msg }])
    );

    // 접속자 목록 갱신
    socket.on("user_list", (list) => setUserList(list));

    // 컴포넌트 언마운트 시 메시지 및 접속자 이벤트 리스너 정리
    return () => {
      socket.off("chat_message");
      socket.off("user_list");
    };
  }, []);

  // 채팅방 입장 처리
  const joinChat = () => {
    if (!nickname.trim()) return;

    socket.emit("join_chat", nickname);
    setJoined(true);
  };

  // 메시지 전송 처리
  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    socket.emit("chat_message", input);

    // 전송 메시지 추가 및 입력창 초기화
    setMessages((prev) => [
      ...prev,
      { sender: "me", text: `${nickname}: ${input}` },
    ]);
    setInput("");
  };

  // 메시지 갱신 시 채팅창 하단으로 자동 스크롤
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 채팅방 입장 전 닉네임 입력 화면
  if (!joined) {
    return (
      <div className="join-container">
        <h2>닉네임을 입력하세요</h2>
        <div className="join-input-group">
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="예: 홍길동"
            className="nickname-input"
          />
          <button onClick={joinChat} className="join-button">
            입장
          </button>
        </div>
      </div>
    );
  }

  // 채팅방 화면
  return (
    <div className="chat-container">
      {/* 채팅방 제목 및 현재 접속자 수 */}
      <div className="chat-header">
        유저 채팅방 <span className="user-count">현재 접속 중 ({userList.length})</span>
      </div>

      {/* 송수신 메시지 출력 영역 */}
      <div className="chat-body">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`chat-bubble ${msg.sender === "me" ? "user-bubble" : "ai-bubble"}`}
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
          placeholder="메시지를 입력하세요..."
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