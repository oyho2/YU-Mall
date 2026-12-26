import express from "express";
import pool from "../db.js"; // MySQL 연결
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// 내 정보 조회
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [rows] = await pool.query(
      "SELECT user_id, name, email, phone, gender, age_group, birth_date, created_at FROM users WHERE user_id = ?",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "서버 오류" });
  }
});

export default router;
