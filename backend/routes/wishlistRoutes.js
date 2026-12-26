import express from "express";
import db from "../db.js";

const router = express.Router();

// 찜 추가
router.post("/add", async (req, res) => {
  try {
    const { user_id, product_id } = req.body;
    if (!user_id) return res.json({ success: false });

    const [exists] = await db.execute("SELECT * FROM wishlist WHERE user_id=? AND product_id=?", [user_id, product_id]);
    if (exists.length > 0) return res.json({ success: true, message: "이미 찜함" });

    await db.execute("INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)", [user_id, product_id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

// 찜 목록
router.get("/list", async (req, res) => {
  try {
    const { user_id } = req.query;
    const [rows] = await db.execute(
      `SELECT w.wish_id, p.product_id, p.name, p.price, p.image_folder, p.image_filename
       FROM wishlist w JOIN products p ON w.product_id = p.product_id
       WHERE w.user_id = ?`, [user_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

//  찜 삭제 (DELETE /remove)
router.delete("/remove", async (req, res) => {
  try {
    const { wish_id, user_id, product_id } = req.body;
    
    if (wish_id) {
      await db.execute("DELETE FROM wishlist WHERE wish_id = ?", [wish_id]);
    } else if (user_id && product_id) {
      await db.execute("DELETE FROM wishlist WHERE user_id = ? AND product_id = ?", [user_id, product_id]);
    }
    res.json({ success: true });
  } catch (err) {
    console.error("찜 삭제 오류:", err);
    res.status(500).json({ success: false });
  }
});

export default router;