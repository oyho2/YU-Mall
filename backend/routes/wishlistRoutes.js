// 상품 찜 목록 관리 API 라우터
// JWT 인증을 기반으로 회원별 상품 찜 추가, 조회 및 삭제 처리

import express from "express";
import db from "../db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// 모든 찜 관리 API에 JWT 인증 적용
router.use(authMiddleware);

// 상품 찜 추가 API
router.post("/add", async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { product_id } = req.body;

    // 상품 ID가 양의 정수로 변환 가능한지 검증
    if (!Number.isInteger(Number(product_id)) || Number(product_id) <= 0) {
      return res.status(400).json({ success: false });
    }

    // 동일 회원의 상품 찜 등록 여부 확인
    const [exists] = await db.execute(
      "SELECT * FROM wishlist WHERE user_id=? AND product_id=?",
      [user_id, product_id]
    );

    // 이미 등록된 상품의 중복 추가 방지
    if (exists.length > 0) {
      return res.json({
        success: true,
        message: "이미 찜함",
      });
    }

    // 회원 ID와 상품 ID를 기반으로 찜 목록에 추가
    await db.execute(
      "INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)",
      [user_id, product_id]
    );

    res.json({ success: true });
  } catch (err) {
    console.error("찜 추가 오류:", err);
    res.status(500).json({ success: false });
  }
});

// 회원별 찜 목록 조회 API
router.get("/list", async (req, res) => {
  try {
    const user_id = req.user.user_id;

    // wishlist와 products 테이블을 JOIN하여 상품 상세 정보 조회
    const [rows] = await db.execute(
      `SELECT w.wish_id, p.product_id, p.name,
              p.price, p.image_folder, p.image_filename
       FROM wishlist w
       JOIN products p ON w.product_id = p.product_id
       WHERE w.user_id = ?`,
      [user_id]
    );

    res.json(rows);
  } catch (err) {
    console.error("찜 조회 오류:", err);
    res.status(500).json({ success: false });
  }
});

// 상품 찜 삭제 API
router.delete("/remove", async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { wish_id, product_id } = req.body;

    // 찜 ID를 기준으로 삭제
    // 회원 ID 조건을 추가하여 다른 회원의 찜 데이터 삭제 방지
    if (Number.isInteger(Number(wish_id)) && Number(wish_id) > 0) {
      await db.execute(
        "DELETE FROM wishlist WHERE wish_id = ? AND user_id = ?",
        [wish_id, user_id]
      );

    // 찜 ID가 유효하지 않은 경우 상품 ID를 기준으로 삭제
    } else if (Number.isInteger(Number(product_id)) && Number(product_id) > 0) {
      await db.execute(
        "DELETE FROM wishlist WHERE user_id = ? AND product_id = ?",
        [user_id, product_id]
      );

    // 유효한 삭제 식별자가 없는 경우 요청 거부
    } else {
      return res.status(400).json({ success: false });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("찜 삭제 오류:", err);
    res.status(500).json({ success: false });
  }
});

export default router;