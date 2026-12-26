import express from "express";
import db from "../db.js";
import axios from "axios";

const router = express.Router();

/* 기존 상품 조회 API */
router.get("/", async (req, res) => {
  try {
    const { category_id, gender, search } = req.query;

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

    // 검색어 필터
    if (search) {
      query += " AND title LIKE ?";
      params.push(`%${search}%`);
    }

    const [rows] = await db.execute(query, params);
    res.json(rows);
  } catch (err) {
    console.error("상품 조회 오류:", err);
    res.status(500).json({ error: "Server Error" });
  }
});

/* 추가된 부분: Shop Now 전용 AI 추천 API */
router.get("/recommend/shopnow", async (req, res) => {
  try {
    const { temp, weather, gender } = req.query;

    const ai_response = await axios.get(
      "http://localhost:8000/api/recommend/shopnow",
      {
        params: {
          temp,
          weather,
          gender: gender || "U",
        },
      }
    );

    return res.json({
      success: true,
      items: ai_response.data,
    });
  } catch (err) {
    console.error("ShopNow AI 추천 오류:", err);
    return res.json({ success: false, items: [] });
  }
});

export default router;

// 단일 상품 상세 조회 (Detail 페이지)
router.get("/:id", async (req, res) => {
  try {
    const id = req.params.id;

    const [rows] = await db.execute(
      "SELECT * FROM products WHERE product_id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "상품 없음" });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error("상품 상세 조회 오류:", err);
    res.status(500).json({ error: "Server Error" });
  }
});
