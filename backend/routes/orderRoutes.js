// 상품 주문 및 주문 내역 관리 API 라우터
// 장바구니 전체 주문, 개별 상품 주문, 회원별 주문 내역 조회 처리

import express from "express";
import db from "../db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// 인증된 회원의 장바구니 전체 주문 API
router.post("/new-cart", authMiddleware, async (req, res) => {
  try {
    // JWT 인증을 통해 검증된 회원 ID 추출
    const user_id = req.user.user_id;
    const { items } = req.body;

    // 필수 주문 정보 검증
    if (!user_id || !items || items.length === 0) {
      return res.status(400).json({ error: "잘못된 요청" });
    }

    // 장바구니 상품별 주문 정보 저장
    for (const item of items) {
      await db.execute(
        `INSERT INTO orders 
         (user_id, product_id, quantity, total_price)
         VALUES (?, ?, ?, ?)`,
        [user_id, item.product_id, item.quantity, item.total_price]
      );
    }

    // 주문 정보 저장 완료 후 회원의 장바구니 비우기
    await db.execute(
      `DELETE FROM cart WHERE user_id = ?`,
      [user_id]
    );

    return res.json({ success: true });
  } catch (err) {
    console.error("장바구니 전체 주문 오류:", err);
    res.status(500).json({ error: "Server Error" });
  }
});

// 개별 상품 주문 API
router.post("/new", async (req, res) => {
  try {
    const {
      user_id,
      product_id,
      quantity,
      total_price,
      address,
      payment_method,
      request_message,
    } = req.body;

    // 필수 주문 정보 검증
    if (!user_id || !product_id || !quantity || !total_price) {
      return res.status(400).json({ error: "필수 값 누락" });
    }

    // 상품 주문 정보 및 배송·결제 관련 정보 저장
    // 선택 입력값이 없는 경우 NULL로 저장
    const [result] = await db.execute(
      `INSERT INTO orders 
       (user_id, product_id, quantity, total_price, address, payment_method, request_message)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        user_id,
        product_id,
        quantity,
        total_price,
        address || null,
        payment_method || null,
        request_message || null,
      ]
    );

    // 주문 성공 여부 및 생성된 주문 ID 반환
    return res.json({ success: true, order_id: result.insertId });
  } catch (err) {
    console.error("주문 생성 오류:", err);
    res.status(500).json({ error: "Server Error" });
  }
});

// 인증된 회원의 주문 내역 조회 API
router.get("/list", authMiddleware, async (req, res) => {
  try {
    const user_id = req.user.user_id;

    // orders와 products 테이블을 JOIN하여 주문 및 상품 정보 조회
    // 인증된 회원의 주문 내역만 최신 주문순으로 정렬
    const [rows] = await db.execute(
      `SELECT o.*, p.name, p.image_folder, p.image_filename
       FROM orders o
       JOIN products p ON o.product_id = p.product_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [user_id]
    );

    return res.json(rows);
  } catch (err) {
    console.error("주문 목록 조회 오류:", err);
    res.status(500).json({ error: "Server Error" });
  }
});

export default router;