// AI 쇼핑 추천 웹 - 백엔드 메인 서버

import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import dotenv from "dotenv";

// 기능별 API 라우터
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/productRoutes.js";
import recommendRoutes from "./routes/recommendRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";

// 2. 환경변수 및 서버 초기화
// .env 파일에 정의된 환경변수 로드
dotenv.config();

// Express 애플리케이션 생성
const app = express();

// REST API와 Socket.IO가 동일한 HTTP 서버를 사용하도록 구성
const server = http.createServer(app);

// 허용할 프론트엔드 주소 설정
// 환경변수가 없으면 로컬 개발 환경 주소 사용
const FRONTEND_URL =
  process.env.FRONTEND_URL || "http://localhost:5173";

// 3. 공통 미들웨어 설정
// 지정된 프론트엔드 출처의 교차 출처 요청 허용
app.use(
  cors({
    origin: FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

// JSON 요청 본문 파싱 및 최대 요청 크기 제한
app.use(express.json({ limit: "1mb" }));

// 4. REST API 라우터 등록
app.use("/api/auth", authRoutes);           // 회원가입 및 로그인
app.use("/api/products", productRoutes);    // 상품 목록 및 상세 조회
app.use("/api/recommend", recommendRoutes); // AI 기반 상품 추천
app.use("/api/cart", cartRoutes);           // 장바구니 관리
app.use("/api/wishlist", wishlistRoutes);   // 찜 목록 관리
app.use("/api/chat", chatRoutes);           // AI 챗봇
app.use("/api/reviews", reviewRoutes);      // 상품 리뷰 관리
app.use("/api/orders", orderRoutes);        // 주문 생성 및 조회

// 5. Socket.IO 실시간 채팅 서버 설정
// 기존 HTTP 서버에 Socket.IO 연결
const io = new Server(server, {
  cors: {
    origin: FRONTEND_URL,
    methods: ["GET", "POST"],
  },
});

// 현재 채팅에 참여 중인 사용자 목록
// 저장 구조: { socket.id: nickname }
// 서버 재시작 시 초기화되는 메모리 기반 데이터
const users = {};

// 6. 실시간 채팅 이벤트 처리
io.on("connection", (socket) => {

  //   채팅방 입장 -> 닉네임을 검증하고 사용자 목록에 등록
  socket.on("join_chat", (nickname) => {
    // 문자열이 아닌 입력값 차단
    if (typeof nickname !== "string") return;

    // 앞뒤 공백 제거
    const name = nickname.trim();

    // 빈 닉네임 및 30자를 초과하는 입력값 차단
    if (!name || name.length > 30) return;

    // 소켓 ID를 기준으로 사용자 등록
    users[socket.id] = name;

    // 모든 연결 사용자에게 최신 사용자 목록 전송
    io.emit("user_list", Object.values(users));
  });

    // 채팅 메시지 전송 -> 메시지를 검증한 후 발신자를 제외한 사용자에게 전달
  socket.on("chat_message", (msg) => {
    // 문자열이 아닌 메시지 차단
    if (typeof msg !== "string") return;

    const message = msg.trim();

    // 빈 메시지 및 500자를 초과하는 입력값 차단
    if (!message || message.length > 500) return;

    // 등록된 닉네임 조회, 미등록 사용자는 익명 처리
    const sender = users[socket.id] || "익명";

    // 발신자를 제외한 연결 사용자에게 메시지 전송
    socket.broadcast.emit(
      "chat_message",
      `${sender}: ${message}`
    );
  });

    //  사용자 연결 종료 -> 접속 목록에서 사용자를 제거하고 최신 목록 전송
  socket.on("disconnect", () => {
    delete users[socket.id];

    io.emit("user_list", Object.values(users));
  });
});

// 7. 존재하지 않는 API 요청 처리
// 등록되지 않은 API 경로에 대해 HTTP 404 응답 반환
app.use("/api", (req, res) => {
  res.status(404).json({
    message: "존재하지 않는 API입니다.",
  });
});

// 8. 공통 오류 처리 미들웨어
// Express 오류 처리 과정으로 전달된 오류를 공통 처리
app.use((err, req, res, next) => {
  // 서버 측 오류 로그 기록
  console.error("[Server Error]", err.message);

  // 이미 응답 헤더가 전송된 경우 기본 오류 처리기로 전달
  if (res.headersSent) {
    return next(err);
  }

  // 오류에 지정된 HTTP 상태 코드 사용
  // 상태 코드가 없는 경우 500으로 처리
  const status = err.status || err.statusCode || 500;

  // 내부 오류의 상세 정보가 클라이언트에 노출되지 않도록 처리
  res.status(status).json({
    message:
      status >= 500
        ? "서버 내부 오류가 발생했습니다."
        : "잘못된 요청입니다.",
  });
});

// 9. HTTP 서버 실행
// 환경변수에 포트가 지정되지 않은 경우 5000번 사용
const PORT = process.env.PORT || 5000;

// HTTP 및 Socket.IO 서버 실행
server.listen(PORT, () => {
  console.log(`server running on port ${PORT}`);
});