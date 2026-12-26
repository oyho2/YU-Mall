import { useState, useEffect, useRef } from "react"; // React의 상태, 부수 효과, DOM 참조를 위한 훅 임포트
import { io } from "socket.io-client";               // Socket.io 클라이언트 라이브러리 임포트
import "../App.css";                                 // 컴포넌트 스타일링을 위한 CSS 파일 임포트

// 서버 연결 설정: localhost:5000 서버와 WebSocket 전송 방식으로 연결 시도
const socket = io("http://localhost:5000", {
                 transports: ["websocket"] }); // full-duplex 웹소켓 연결

export default function ChatUser() {  

  // 1. 상태 관리
  const [nickname, setNickname] = useState(""); // 사용자가 입력할 닉네임을 저장
  const [joined, setJoined] = useState(false);  // 채팅방 입장 여부 (true일 때 채팅 UI 표시)
  const [messages, setMessages] = useState([]); // 채팅 메시지 목록을 저장 [{sender: "me" | "server", text: "..."}]
  const [input, setInput] = useState("");       // 사용자가 입력 중인 메시지
  const [userList, setUserList] = useState([]); // 현재 접속 중인 사용자 목록
  
  // 2. DOM 참조 (Ref)
  const chatEndRef = useRef(null); // 채팅 메시지 목록의 끝을 참조하여 스크롤을 자동 이동시키는 데 사용

  // 3. Socket.io 이벤트 리스너 설정 (컴포넌트 마운트 시 1회 실행)
  useEffect(() => {
    // 연결 성공 시 콘솔에 메시지 출력
    socket.on("connect", () => console.log("서버와 연결됨:", socket.id));
    
    // 'chat_message' 이벤트 수신 시: 서버에서 받은 메시지를 목록에 추가
    socket.on("chat_message", (msg) =>
      // 서버에서 온 메시지는 sender를 "server"로 설정
      setMessages((prev) => [...prev, { sender: "server", text: msg }])
    );
    
    // 'user_list' 이벤트 수신 시: 서버에서 전달된 최신 유저 목록으로 상태 업데이트
    socket.on("user_list", (list) => setUserList(list));

    // 컴포넌트 언마운트 시 이벤트 리스너 정리 (메모리 누수 방지)
    return () => {
      socket.off("chat_message");
      socket.off("user_list");
    };
  }, []);

  // 4. 채팅방 입장 처리 함수
  const joinChat = () => {
    if (!nickname.trim()) return; // 닉네임이 비어있으면 실행 중지
    socket.emit("join_chat", nickname); // 서버에 'join_chat' 이벤트와 함께 닉네임 전송
    setJoined(true); // 입장 성공 상태로 전환하여 채팅 UI 표시
  };

  // 5. 메시지 전송 처리 함수
  const sendMessage = (e) => {
    e.preventDefault(); // 폼 제출 시 페이지 리로드 방지
    if (!input.trim()) return; // 메시지가 비어있으면 전송 중지
    
    socket.emit("chat_message", input); // 서버에 'chat_message' 이벤트와 함께 입력된 메시지 전송
    
    // 자신이 보낸 메시지를 로컬 메시지 목록에 즉시 추가 (sender는 "me")
    setMessages((prev) => [...prev, { sender: "me", text: `${nickname}: ${input}` }]);
    setInput(""); // 입력 필드 초기화
  };

  // 6. 메시지 업데이트 시 스크롤 이동
  useEffect(() => {
    // messages 상태가 변경될 때마다 채팅 목록의 맨 아래로 부드럽게 스크롤
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 7. 닉네임 입력 화면 (입장 전)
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

  // 8. 채팅방 화면 (입장 후)
  return (
    <div className="chat-container">
      <div className="chat-header">
        유저 채팅방 <span className="user-count">현재 접속 중 ({userList.length})</span> {/* 접속자 수 표시 */}
      </div>

      <div className="chat-body">
        {/* 메시지 목록 렌더링 */}
        {messages.map((msg, idx) => (
          <div
            key={idx}
            // sender에 따라 버블 스타일을 다르게 적용 ("me"는 사용자, 나머지는 서버/다른 유저)
            className={`chat-bubble ${msg.sender === "me" ? "user-bubble" : "ai-bubble"}`}
          >
            {msg.text}
          </div>
        ))}
        <div ref={chatEndRef} /> {/* 자동 스크롤을 위한 기준점 */}
      </div>

      {/* 메시지 입력 및 전송 폼 */}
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