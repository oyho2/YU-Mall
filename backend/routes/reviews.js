import express from "express";
import connection from "../db.js";

const router = express.Router();

/* 리뷰 등록 API */
router.post("/add", (req, res) => {
  const { user_id, product_id, rating, body, gender } = req.body;

  const sql = `
    INSERT INTO reviews (user_id, product_id, rating, body, reviewer_gender)
    VALUES (?, ?, ?, ?, ?)
  `;

  connection.query(
    sql,
    [user_id, product_id, rating, body, gender],
    (err, results) => {
      if (err) return res.status(500).json({ error: "DB 오류" });

      // 삽입된 리뷰 정보 바로 반환
      res.json({
        review_id: results.insertId,
        user_id,
        product_id,
        rating,
        body,
        reviewer_gender: gender,
        created_at: new Date(),
      });
    }
  );
});

export default router;
