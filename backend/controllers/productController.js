// 상품 조회 컨트롤러
// MySQL 데이터베이스에서 상품 목록 및 상세 정보를 조회하고 필터링 처리

import db from "../db.js";

// 상품 목록 조회 및 조건별 필터링
export const getAllProducts = async (req, res) => {
  try {
    const { gender = "ALL", category = "ALL" } = req.query;

    // 동적 SQL 쿼리 및 바인딩 파라미터 초기화
    let sql = "SELECT * FROM products WHERE 1=1";
    const params = [];

    // 성별 필터 적용
    if (gender !== "ALL") {
      sql += " AND target_gender = ?";
      params.push(gender);
    }

    // 카테고리 필터 적용
    if (category !== "ALL") {
      sql += " AND category_id = ?";
      params.push(category);
    }

    // 이미지가 없는 상품 제외
    sql += " AND image_url IS NOT NULL AND image_url != '' ";

    // 상품 ID 기준 내림차순 정렬
    sql += " ORDER BY product_id DESC";

    // 파라미터 바인딩을 통해 SQL Injection 방지
    const [rows] = await db.execute(sql, params);

    // 조회된 상품 목록 반환
    res.json(rows);
  } catch (err) {
    console.error("상품 목록 조회 오류:", err);
    res.status(500).json({ message: "상품 목록 조회 실패" });
  }
};

// 상품 ID를 기반으로 상세 정보 조회
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.execute(
      "SELECT * FROM products WHERE product_id = ?",
      [id]
    );

    // 해당 상품이 존재하지 않으면 HTTP 404 응답
    if (rows.length === 0) {
      return res.status(404).json({ message: "상품을 찾을 수 없습니다." });
    }

    // 상품 상세 정보 반환
    res.json(rows[0]);
  } catch (err) {
    console.error("상품 조회 오류:", err);
    res.status(500).json({ message: "상품 조회 실패" });
  }
};