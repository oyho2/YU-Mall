// backend/routes/orderRoutes.js
import express from "express";
import db from "../db.js";

const router = express.Router();

/* 장바구니 전체 주문 + 장바구니 비우기 */
router.post("/new-cart", async (req, res) => {
  try {
    const { user_id, items } = req.body;

    if (!user_id || !items || items.length === 0) {
      return res.status(400).json({ error: "잘못된 요청" });
    }

    // 1) 주문 저장
    for (const item of items) {
      await db.execute(
        `INSERT INTO orders 
         (user_id, product_id, quantity, total_price)
         VALUES (?, ?, ?, ?)`,
        [user_id, item.product_id, item.quantity, item.total_price]
      );
    }

    // 2) 장바구니 비우기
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

/* 개별 상품 주문 */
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

    if (!user_id || !product_id || !quantity || !total_price) {
      return res.status(400).json({ error: "필수 값 누락" });
    }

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

    return res.json({ success: true, order_id: result.insertId });
  } catch (err) {
    console.error("주문 생성 오류:", err);
    res.status(500).json({ error: "Server Error" });
  }
});

/* 주문 목록 조회 */
router.get("/list", async (req, res) => {
  try {
    const { user_id } = req.query;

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
