import db from "../db.js";

// 상품 전체 조회 + 필터링 기능
export const getAllProducts = async (req, res) => {
  try {
    const { gender = "ALL", category = "ALL" } = req.query;

    let sql = "SELECT * FROM products WHERE 1=1";
    const params = [];

    // 1. 성별 필터 적용
    if (gender !== "ALL") {
      sql += " AND target_gender = ?";
      params.push(gender);
    }

    // 2. 카테고리 필터 적용
    if (category !== "ALL") {
      sql += " AND category_id = ?";
      params.push(category);
    }

    // 3. 이미지 없는 상품 제외
    sql += " AND image_url IS NOT NULL AND image_url != '' ";

    // 4. 최신순 정렬
    sql += " ORDER BY product_id DESC";

    const [rows] = await db.execute(sql, params);

    res.json(rows);
  } catch (err) {
    console.error("상품 목록 조회 오류:", err);
    res.status(500).json({ message: "상품 목록 조회 실패" });
  }
};

// 특정 상품 상세 조회 함수
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.execute(
      "SELECT * FROM products WHERE product_id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "상품을 찾을 수 없습니다." });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error("상품 조회 오류:", err);
    res.status(500).json({ message: "상품 조회 실패" });
  }
};
