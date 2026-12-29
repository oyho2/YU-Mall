// 상품 조회 및 Shop Now AI 추천 API 라우터
// 카테고리, 성별, 검색어 기반 상품 조회, 상품 상세 조회 및 FastAPI 추천 엔진 연동

import express from "express";
import db from "../db.js";
import axios from "axios";

const router = express.Router();

// 환경변수를 기반으로 FastAPI 서버 주소 설정
const FASTAPI_URL =
  process.env.FASTAPI_URL || "http://127.0.0.1:8000";

// 상품 목록 조회 API
router.get("/", async (req, res) => {
  try {
    const { category_id, gender, search } = req.query;

    // 판매 중인 상품을 대상으로 기본 조회 쿼리 구성
    let query = "SELECT * FROM products WHERE status = 'ACTIVE'";
    let params = [];

    // 카테고리 필터
    if (category_id) {
      query += " AND category_id = ?";
      params.push(category_id);
    }

    // 성별 필터
    if (gender) {
      query += " AND target_gender = ?";
      params.push(gender);
    }

    // 상품명 부분 일치 검색
    if (search) {
      query += " AND name LIKE ?";
      params.push(`%${search}%`);
    }

    // 파라미터 바인딩을 통한 SQL Injection 방지
    const [rows] = await db.execute(query, params);

    res.json(rows);
  } catch (err) {
    console.error("상품 조회 오류:", err);
    res.status(500).json({ error: "Server Error" });
  }
});

// Shop Now 전용 AI 상품 추천 API
router.get("/recommend/shopnow", async (req, res) => {
  try {
    const { temp, weather, gender } = req.query;

    const ai_response = await axios.get(
      `${FASTAPI_URL}/api/recommend/shopnow`,
      {
        params: {
          temp,
          weather,
          gender: gender || "U",
        },
        timeout: 45000 // 추천 API 응답 시간 제한 (45초)
      }
    );

    // AI 추천 결과를 클라이언트에 반환
    return res.json({
      success: true,
      items: ai_response.data,
    });
  } catch (err) {
    console.error("ShopNow AI 추천 오류:", err);
    return res.json({ success: false, items: [] });
  }
});

// 단일 상품 상세 조회 API
router.get("/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // 상품 ID를 기준으로 상세 정보 조회
    const [rows] = await db.execute(
      "SELECT * FROM products WHERE product_id = ?",
      [id]
    );

    // 해당 상품이 존재하지 않는 경우 404 응답 반환
    if (rows.length === 0) {
      return res.status(404).json({ error: "상품 없음" });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error("상품 상세 조회 오류:", err);
    res.status(500).json({ error: "Server Error" });
  }
});

export default router;