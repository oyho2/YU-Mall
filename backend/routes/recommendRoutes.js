// AI 상품 추천 API 라우터
// FastAPI 추천 엔진과 연동하여 자동 추천 및 검색 기반 상품 추천 처리

import express from "express";
import axios from "axios";

const router = express.Router();

// 환경변수를 기반으로 FastAPI 서버 주소 설정
const FASTAPI_URL = process.env.FASTAPI_URL || "http://127.0.0.1:8000";

// 자동 상품 추천 API (Shop 페이지)
router.get("/auto", async (req, res) => {
  try {
    // FastAPI 자동 추천 엔진 호출
    const response = await axios.get(
      `${FASTAPI_URL}/recommend/auto`,
      {
        timeout: 45000 // 자동 추천 API 응답 시간 제한 (45초)
      }
    );

    // 추천 결과를 클라이언트에 반환
    res.json(response.data);
  } catch (err) {
    console.error("추천(auto) API 오류:", err.message);
    res.status(500).json({ error: "AI 자동 추천 실패" });
  }
});

// 검색 기반 상품 추천 API (Men/Women 페이지)
router.post("/search", async (req, res) => {
  try {
    const { query, gender } = req.body;

    // 검색어 및 성별 정보를 FastAPI 추천 엔진에 전달
    const response = await axios.post(
      `${FASTAPI_URL}/recommend/search`,
      {
        query,
        gender,
      },
      {
        timeout: 45000 // 검색 추천 API 응답 시간 제한 (45초)
      }
    );

    // 검색 기반 추천 결과를 클라이언트에 반환
    res.json(response.data);
  } catch (err) {
    console.error("추천(search) API 오류:", err.message);
    res.status(500).json({ error: "AI 검색 추천 실패" });
  }
});

export default router;