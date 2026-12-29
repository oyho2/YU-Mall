// 장바구니 관리 API 라우터
// JWT 인증을 기반으로 사용자별 장바구니 상품 추가, 조회 및 삭제 처리

import express from "express";
import db from "../db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// 모든 장바구니 API에 JWT 인증 미들웨어 적용
router.use(authMiddleware);

// 장바구니 상품 추가 API
router.post("/add", async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { product_id, quantity } = req.body;

    // 수량이 전달되지 않으면 기본값 1 적용
    const qty = Number(quantity ?? 1);

    // 상품 ID와 수량이 양의 정수인지 검증
    if (
      !Number.isInteger(Number(product_id)) ||
      Number(product_id) <= 0 ||
      !Number.isInteger(qty) ||
      qty <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "상품 또는 수량이 올바르지 않습니다.",
      });
    }

    // 장바구니에 동일한 상품이 등록되어 있는지 확인
    const [exists] = await db.execute(
      "SELECT * FROM cart WHERE user_id=? AND product_id=?",
      [user_id, product_id]
    );

    if (exists.length > 0) {
      // 기존 상품이 존재하면 수량 증가
      await db.execute(
        "UPDATE cart SET quantity = quantity + ? WHERE user_id=? AND product_id=?",
        [qty, user_id, product_id]
      );
    } else {
      // 기존 상품이 없으면 장바구니에 신규 등록
      await db.execute(
        "INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)",
        [user_id, product_id, qty]
      );
    }

    res.json({ success: true });
  } catch (err) {
    console.error("장바구니 추가 오류:", err);
    res.status(500).json({ success: false });
  }
});

// 사용자별 장바구니 목록 조회 API
router.get("/list", async (req, res) => {
  try {
    const user_id = req.user.user_id;

    // cart와 products 테이블을 JOIN하여 상품 상세 정보 조회
    const [rows] = await db.execute(
      `SELECT c.cart_id, c.quantity, p.product_id,
              p.name, p.price, p.image_folder, p.image_filename
       FROM cart c
       JOIN products p ON c.product_id = p.product_id
       WHERE c.user_id = ?`,
      [user_id]
    );

    res.json(rows);
  } catch (err) {
    console.error("장바구니 조회 오류:", err);
    res.status(500).json({ success: false });
  }
});

// 장바구니 상품 삭제 API
router.delete("/remove", async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { cart_id } = req.body;

    // 장바구니 ID가 양의 정수인지 검증
    if (!Number.isInteger(Number(cart_id)) || Number(cart_id) <= 0) {
      return res.status(400).json({ success: false });
    }

    // 사용자 ID를 함께 확인하여 다른 사용자의 장바구니 삭제 방지
    const [result] = await db.execute(
      "DELETE FROM cart WHERE cart_id = ? AND user_id = ?",
      [cart_id, user_id]
    );

    // 삭제된 항목이 없으면 HTTP 404 응답
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("장바구니 삭제 오류:", err);
    res.status(500).json({ success: false });
  }
});

export default router;