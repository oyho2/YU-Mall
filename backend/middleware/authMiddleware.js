// JWT 인증 미들웨어
// 요청 헤더의 토큰을 검증하고 인증된 사용자만 API에 접근하도록 제어

import jwt from "jsonwebtoken";

export default function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  // Authorization 헤더 및 Bearer 인증 형식 확인
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "로그인이 필요합니다.",
    });
  }

  // Bearer 접두사를 제거하여 JWT 토큰 추출
  const token = authHeader.slice(7);

  try {
    // 환경변수의 비밀키와 HS256 알고리즘으로 JWT 서명 및 만료 여부 검증
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    // 검증된 토큰 정보를 요청 객체에 저장
    req.user = decoded;

    // 인증 성공 시 다음 미들웨어 또는 API 처리 함수 실행
    next();
  } catch (err) {
    // 토큰 만료 및 유효하지 않은 토큰에 대한 HTTP 401 응답
    return res.status(401).json({
      success: false,
      message:
        err.name === "TokenExpiredError"
          ? "로그인이 만료되었습니다."
          : "유효하지 않은 인증 토큰입니다.",
    });
  }
}