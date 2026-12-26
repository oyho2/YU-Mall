import express from "express";
import db from "../db.js";
const router = express.Router();

/* 리뷰 가져오기 */
router.get("/:product_id", async (req, res) => {
  try {
    const { product_id } = req.params;
    const sql = `
      SELECT r.*, u.gender 
      FROM reviews r
      JOIN users u ON r.user_id = u.user_id
      WHERE r.product_id = ?
      ORDER BY r.created_at DESC
    `;
    const [rows] = await db.execute(sql, [product_id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "리뷰 조회 실패" });
  }
});

/* 리뷰 등록하기 */
router.post("/add", async (req, res) => {
  try {
    const { user_id, product_id, rating, body, gender } = req.body;

    if (!user_id || !product_id || rating === undefined || !body) {
      return res.status(400).json({
        error: "필수 값 누락: user_id, product_id, rating, body 확인 필요",
      });
    }

    const sql = `
      INSERT INTO reviews (user_id, product_id, rating, body, reviewer_gender)
      VALUES (?, ?, ?, ?, ?)
    `;

    const [result] = await db.execute(sql, [
      user_id,
      product_id,
      rating,
      body,
      gender,
    ]);

    res.json({
      success: true,
      review_id: result.insertId,
      user_id,
      product_id,
      rating,
      body,
      reviewer_gender: gender,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "리뷰 등록 실패" });
  }
});

export default router;