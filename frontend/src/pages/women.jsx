import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../App.css";
import { getImageForProduct } from "../utils/imageLoader";

// 카테고리 ID 및 이름 매핑
const CATEGORY_MAP = {
  1: "모자",
  2: "상의",
  3: "하의",
  4: "신발",
  5: "가방",
  6: "악세사리",
};

export default function Women() {
  const navigate = useNavigate();

  // 상품 목록, 검색어 및 카테고리 상태 관리
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  // 전체 상품 조회 및 여성 상품 필터링
  useEffect(() => {
    axios
      .get("http://localhost:5000/api/products")
      .then((res) => {
        const list = res.data.filter(
          (p) => p.target_gender === "F" || p.target_gender === "W"
        );
        setProducts(list);
      })
      .catch(console.error);
  }, []);

  // 검색어 및 카테고리 필터링
  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    const name = (p.name || "").toLowerCase();
    const cat = CATEGORY_MAP[p.category_id] || "";

    const matchSearch = name.includes(q) || cat.includes(q);
    const matchCategory =
      category === "all" || Number(category) === Number(p.category_id);

    return matchSearch && matchCategory;
  });

  return (
    <div className="gender-page">
      <div className="gender-label">WOMEN</div>
      <div className="gender-title">여성</div>
      <div className="gender-sub">여성(F/W) 제품만 표시됩니다.</div>

      {/* 상품 검색 영역 */}
      <input
        className="gender-search"
        type="text"
        placeholder="검색어를 입력하세요"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* 카테고리 선택 영역 */}
      <div className="gender-filter-row">
        <div
          className={`gender-chip ${category === "all" ? "active" : ""}`}
          onClick={() => setCategory("all")}
        >
          전체
        </div>

        {Object.entries(CATEGORY_MAP).map(([id, name]) => (
          <div
            key={id}
            className={`gender-chip ${category === id ? "active" : ""}`}
            onClick={() => setCategory(id)}
          >
            {name}
          </div>
        ))}
      </div>

      {/* 필터링된 상품 목록 출력 */}
      <div className="gender-grid">
        {filtered.map((p) => {
          const src = getImageForProduct(p);

          return (
            <div
              key={p.product_id}
              className="gender-card"
              onClick={() => navigate(`/detail/${p.product_id}`)}
              style={{ cursor: "pointer" }}
            >
              <img src={src} alt={p.name} />
              <div className="gender-name">{p.name}</div>
              <div className="gender-meta">
                {CATEGORY_MAP[p.category_id]}
              </div>
              <div className="gender-price">
                {Number(p.price).toLocaleString()}원
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}