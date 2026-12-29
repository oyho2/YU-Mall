// 상품 리뷰 관리 API 라우터
// 상품별 리뷰 조회 및 신규 리뷰 등록 처리

import express from "express";
import db from "../db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// 상품별 리뷰 조회 API
router.get("/:product_id", async (req, res) => {
  try {
    const { product_id } = req.params;

    // reviews와 users 테이블을 JOIN하여 리뷰 및 작성자 성별 조회
    // 해당 상품의 리뷰를 최신 작성순으로 정렬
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

// 인증된 회원의 신규 상품 리뷰 등록 API
router.post("/add", authMiddleware, async (req, res) => {
  try {
    const { product_id, rating, body } = req.body;

    // JWT 인증을 통해 검증된 회원 ID 추출
    const user_id = req.user.user_id;

    // 리뷰 등록에 필요한 필수 입력값 확인
    if (!user_id || !product_id || rating === undefined || !body) {
      return res.status(400).json({
        error: "필수 값 누락: user_id, product_id, rating, body 확인 필요",
      });
    }

    // 평점이 1~5 사이의 정수인지 검증
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        error: "평점은 1~5 사이의 정수여야 합니다."
      });
    }

    // 인증된 회원의 성별 정보 조회
    const [users] = await db.execute(
      "SELECT gender FROM users WHERE user_id = ?",
      [user_id]
    );

    // 회원 정보 존재 여부 확인
    if (users.length === 0) {
      return res.status(404).json({
        error: "회원 정보를 찾을 수 없습니다."
      });
    }

    const gender = users[0].gender;

    // 회원 ID, 상품 ID, 평점, 리뷰 내용 및 작성자 성별 저장
    const sql = `
      INSERT INTO reviews (user_id, product_id, rating, body, reviewer_gender)
      VALUES (?, ?, ?, ?, ?)
    `;

    // 파라미터 바인딩을 통한 안전한 리뷰 데이터 저장
    const [result] = await db.execute(sql, [
      user_id,
      product_id,
      rating,
      body,
      gender,
    ]);

    // 등록된 리뷰 ID 및 리뷰 정보 반환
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