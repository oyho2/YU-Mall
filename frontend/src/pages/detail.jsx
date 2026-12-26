import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import "../App.css";
import { AuthContext } from "../context/AuthContext.jsx";
import { getImageForProduct } from "../utils/imageLoader";

export default function Detail() {
  const { id } = useParams(); 
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);

  // 리뷰 작성용 상태
  const [newRating, setNewRating] = useState("");
  const [newBody, setNewBody] = useState("");

  
  // 상품 / 리뷰 불러오기
  useEffect(() => {
    async function load() {
      try {
        const res = await axios.get(`http://localhost:5000/api/products/${id}`);
        setProduct(res.data);
      } catch (err) {
        console.error(err);
      }

      try {
        const rev = await axios.get(`http://localhost:5000/api/reviews/${id}`);
        setReviews(rev.data);
      } catch (err) {
        console.error(err);
      }
    }
    load();
  }, [id]);

  if (!product) {
    return <div className="detail-loading">상품 정보를 불러오는 중입니다...</div>;
  }

  // 장바구니 추가
  const addToCart = async () => {
    if (!user) return alert("로그인 후 이용해주세요!");

    try {
      await axios.post("http://localhost:5000/api/cart/add", {
        user_id: user.id,
        product_id: product.product_id,
        quantity: 1,
      });
      alert("장바구니에 담겼습니다!");
    } catch (err) {
      console.error(err);
      alert("장바구니 추가 실패");
    }
  };

  // 위시리스트 추가
  const addToWish = async () => {
    if (!user) return alert("로그인 후 이용해주세요!");

    try {
      await axios.post("http://localhost:5000/api/wishlist/add", {
        user_id: user.id,
        product_id: product.product_id,
      });
      alert("찜 목록에 추가되었습니다!");
    } catch (err) {
      console.error(err);
      alert("찜 추가 실패");
    }
  };

  // 주문하기 이동 
  const goOrder = () => {
    navigate(`/order/${product.product_id}`, { state: { product } });
  };

  // 리뷰 등록 
  const submitReview = async () => {
    if (!user) return alert("로그인 후 이용해주세요!");
    if (!newRating || !newBody.trim()) return alert("별점과 리뷰를 입력하세요!");

    try {
      // 1) 리뷰 등록
      const res = await axios.post("http://localhost:5000/api/reviews/add", {
        user_id: user.id,
        product_id: product.product_id,
        rating: newRating,
        body: newBody,
        gender: user.gender,
      });
      
      const created = res.data;

      // 2) 리뷰 화면 즉시 갱신
      setReviews((prev) => [...prev, created]);

      // 3) 입력 초기화
      setNewRating("");
      setNewBody("");

      // 4) 리뷰 등록 성공 알림
      alert("리뷰가 등록되었습니다!");
      
      // 5) FastAPI embedding 생성 요청 (실패해도 무시)
      try {
        await axios.post("http://localhost:8000/api/reviews/embedding", {
          review_id: created.review_id,
          body: created.body,
        });
      } catch (e) {
        console.warn("Embedding 생성 실패 (리뷰는 정상 등록됨)");
      }

    } catch (err) {
      console.error(err);
      alert("리뷰 등록 실패");
    }
  };

  return (
    <div className="detail-container">

      {/* 상품 영역 */}
      <div className="detail-wrapper">

        {/* 이미지 */}
        <div className="detail-image-box">
          <img src={getImageForProduct(product)} alt={product.name} />
        </div>

        {/* 상품 정보 */}
        <div className="detail-info">
          <p className="detail-category">{product.category_name || "CATEGORY"}</p>

          <h2 className="detail-name">{product.name}</h2>

          <p className="detail-price">{Number(product.price).toLocaleString()}원</p>

          <p className="detail-gender">
            {product.target_gender === "M"
              ? "남성용"
              : product.target_gender === "F"
              ? "여성용"
              : "남녀공용"}
          </p>

          <p className="detail-desc">
            {product.description || "이 상품은 기본 설명이 등록되어 있지 않습니다."}
          </p>

          <div className="detail-buttons">
            <button className="btn-cart" onClick={addToCart}>장바구니</button>
            <button className="btn-wish" onClick={addToWish}>찜하기</button>
            <button className="btn-buy" onClick={goOrder}>주문하기</button>
          </div>
        </div>
      </div>

      {/* 리뷰 영역 */}
      <div className="detail-review-section">
        <h3>리뷰 {reviews.length}개</h3>

        {reviews.length === 0 && (
          <p className="review-empty">아직 작성된 리뷰가 없습니다.</p>
        )}

        <ul className="review-list">
          {reviews.map((r) => (
            <li key={r.review_id} className="review-item">
              <div className="review-header">
                <strong>{r.reviewer_gender === "M" ? "남성" : "여성"}</strong>
                <span className="review-rating">⭐ {r.rating}</span>
              </div>
              <p className="review-body">{r.body}</p>
              <span className="review-date">{r.created_at?.slice(0, 10)}</span>
            </li>
          ))}
        </ul>

        {/* 리뷰 작성 */}
        {user && (
          <div className="review-write-box">
            <h3>리뷰 작성하기</h3>

            <select
              value={newRating}
              onChange={(e) => setNewRating(e.target.value)}
              className="review-rating-select"
            >
              <option value="">별점 선택</option>
              <option value="5">⭐ 5점</option>
              <option value="4">⭐ 4점</option>
              <option value="3">⭐ 3점</option>
              <option value="2">⭐ 2점</option>
              <option value="1">⭐ 1점</option>
            </select>

            <textarea
              className="review-textarea"
              placeholder="상품 사용 후기를 작성해주세요"
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
            />

            <button className="btn-review-submit" onClick={submitReview}>
              리뷰 등록
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
