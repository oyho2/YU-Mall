import express from "express";
import axios from "axios";

const router = express.Router();

const FASTAPI_URL = process.env.FASTAPI_URL || "http://127.0.0.1:8000";

// 자동 추천 (Shop용)
router.get("/auto", async (req, res) => {
  try {
    const response = await axios.get(`${FASTAPI_URL}/recommend/auto`);
    res.json(response.data);
  } catch (err) {
    console.error("추천(auto) API 오류:", err.message);
    res.status(500).json({ error: "AI 자동 추천 실패" });
  }
});

// 검색 기반 추천 (Men/Women용)
router.post("/search", async (req, res) => {
  try {
    const { query, gender } = req.body;

    const response = await axios.post(`${FASTAPI_URL}/recommend/search`, {
      query,
      gender,
    });

    res.json(response.data);
  } catch (err) {
    console.error("추천(search) API 오류:", err.message);
    res.status(500).json({ error: "AI 검색 추천 실패" });
  }
});

export default router;
