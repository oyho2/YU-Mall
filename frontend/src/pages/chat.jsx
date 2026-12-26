import { useState } from "react";
import ChatAI from "./chatAI.jsx";
import ChatUser from "./chatUser.jsx";

export default function Chat() {
  const [mode, setMode] = useState(null); // 현재 선택된 모드 (ai / user)

  // 초기 화면 (AI / 유저 채팅 선택)
  if (!mode) {
    return (
      <div
        style={{
          height: "80vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <h2
          style={{
            fontSize: "1.6rem",
            fontWeight: "700",
            color: "#111827",
            marginBottom: "40px",
          }}
        >
          AI와 대화하거나 현재 접속 중인 유저들과 채팅할 수 있습니다
        </h2>

        <div style={{ display: "flex", gap: "20px" }}>
          {/* AI 채팅 모드 선택 버튼 */}
          <button
            onClick={() => setMode("ai")}
            style={{
              backgroundColor: "#4f46e5",
              color: "white",
              border: "none",
              borderRadius: "12px",
              padding: "16px 40px",
              fontSize: "1rem",
              fontWeight: "600",
              cursor: "pointer",
              boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
              transition: "background 0.3s",
            }}
            onMouseOver={(e) => (e.target.style.backgroundColor = "#4338ca")}
            onMouseOut={(e) => (e.target.style.backgroundColor = "#4f46e5")}
          >
            AI와 대화하기
          </button>

          {/* 유저 간 채팅 모드 선택 버튼 */}
          <button
            onClick={() => setMode("user")}
            style={{
              backgroundColor: "#4f46e5",
              color: "white",
              border: "none",
              borderRadius: "12px",
              padding: "16px 40px",
              fontSize: "1rem",
              fontWeight: "600",
              cursor: "pointer",
              boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
              transition: "background 0.3s",
            }}
            onMouseOver={(e) => (e.target.style.backgroundColor = "#4338ca")}
            onMouseOut={(e) => (e.target.style.backgroundColor = "#4f46e5")}
          >
            유저들과 채팅하기
          </button>
        </div>
      </div>
    );
  }

  // 모드 선택 후 화면
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "85vh",
        justifyContent: "space-between",
      }}
    >
      {/* 가운데 영역 → 선택된 채팅 컴포넌트 렌더링 */}
      <div
        style={{
          flexGrow: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "20px",
        }}
      >
        {mode === "ai" ? (
          <div style={{ width: "100%", display: "flex", justifyContent: "center" }}>
            <ChatAI /> {/* AI 채팅 컴포넌트 */}
          </div>
        ) : (
          <div style={{ width: "100%", display: "flex", justifyContent: "center" }}>
            <ChatUser /> {/* 유저 간 채팅 컴포넌트 */}
          </div>
        )}
      </div>

      {/* 하단 돌아가기 버튼 */}
      <div style={{ textAlign: "center", marginBottom: "30px" }}>
        <button
          onClick={() => setMode(null)} // 모드 초기화
          style={{
            backgroundColor: "#f3f4f6",
            color: "#374151",
            border: "1px solid #d1d5db",
            borderRadius: "24px",
            padding: "10px 28px",
            fontWeight: "500",
            cursor: "pointer",
            transition: "background 0.3s",
          }}
          onMouseOver={(e) => (e.target.style.backgroundColor = "#e5e7eb")}
          onMouseOut={(e) => (e.target.style.backgroundColor = "#f3f4f6")}
        >
          돌아가기
        </button>
      </div>
    </div>
  );
}
