import { useEffect, useState } from "react";      // React 훅 import (상태 관리와 생명주기 제어용)

export default function ProductList() {
  const [products, setProducts] = useState([]);  // 상품 목록 상태 저장 (초기값: 빈 배열)

  // 컴포넌트가 처음 렌더링될 때 한 번만 실행
  useEffect(() => {
    // 백엔드 서버에서 상품 목록 데이터를 가져옴
    fetch("http://localhost:5000/api/products")
      .then((res) => res.json())   // 응답을 JSON 형식으로 변환
      .then(setProducts);          // 가져온 데이터를 products 상태에 저장
  }, []);  // [] → 의존성 배열이 비어 있으므로 첫 렌더링 시 한 번만 실행됨

  return (
    <div className="p-6">
      
      {/* 페이지 제목 */}
      <h1 className="text-2xl font-bold mb-4">상품 목록</h1>

      {/* 상품 리스트 렌더링 */}
      <ul>
        {products.map((p) => (
          <li key={p.product_id}>
            {p.title} — ₩{p.base_price}
          </li>
        ))}
      </ul>
    </div>
  );
}
