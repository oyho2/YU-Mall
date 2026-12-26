import express from "express";
import db from "../db.js";

const router = express.Router();

// 장바구니 추가
router.post("/add", async (req, res) => {
  try {
    const { user_id, product_id, quantity } = req.body;
    if (!user_id) return res.json({ success: false, message: "로그인 필요" });

    const qty = quantity ? Number(quantity) : 1;
    const [exists] = await db.execute("SELECT * FROM cart WHERE user_id=? AND product_id=?", [user_id, product_id]);

    if (exists.length > 0) {
      await db.execute("UPDATE cart SET quantity = quantity + ? WHERE user_id=? AND product_id=?", [qty, user_id, product_id]);
    } else {
      await db.execute("INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)", [user_id, product_id, qty]);
    }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

// 장바구니 목록
router.get("/list", async (req, res) => {
  try {
    const { user_id } = req.query;
    const [rows] = await db.execute(
      `SELECT c.cart_id, c.quantity, p.product_id, p.name, p.price, p.image_folder, p.image_filename 
       FROM cart c JOIN products p ON c.product_id = p.product_id 
       WHERE c.user_id = ?`, [user_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

// 장바구니 삭제 (DELETE /remove)
router.delete("/remove", async (req, res) => {
  try {
    const { cart_id } = req.body;
    await db.execute("DELETE FROM cart WHERE cart_id = ?", [cart_id]);
    res.json({ success: true });
  } catch (err) {
    console.error("장바구니 삭제 오류:", err);
    res.status(500).json({ success: false });
  }
});

export default router;