import { useLocation, useNavigate } from "react-router-dom";
import { useState, useContext } from "react";
import axios from "axios";
import "../App.css";
import { AuthContext } from "../context/AuthContext.jsx";
import { getImageForProduct } from "../utils/imageLoader";

// 배송 요청사항 기본 선택지
const PRESET_REQUESTS = [
  "문 앞에 놔주세요",
  "벨 누르지 말아주세요",
  "경비실에 맡겨주세요",
  "도착 전에 전화 주세요",
  "직접 입력",
];

export default function Order() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  // 전달된 상품 정보 확인
  if (!state?.product) {
    return (
      <p style={{ textAlign: "center", marginTop: "120px" }}>
        상품 정보 없음
      </p>
    );
  }

  const product = state.product;

  // 주문 정보 및 배송 요청사항 상태 관리
  const [qty, setQty] = useState(1);
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState("카드");
  const [selectedRequest, setSelectedRequest] = useState(
    PRESET_REQUESTS[0]
  );
  const [customRequest, setCustomRequest] = useState("");

  // 상품 수량에 따른 총 결제 금액 계산
  const price = Number(product.price) * qty;

  // 주문 처리
  const handleOrder = async () => {
    // 로그인 여부 및 배송지 확인
    if (!user) return alert("로그인 후 주문하세요!");
    if (!address.trim()) return alert("배송지를 입력하세요.");

    // 최종 배송 요청사항 설정
    const finalRequest =
      selectedRequest === "직접 입력"
        ? customRequest.trim()
        : selectedRequest;

    try {
      // 백엔드 주문 등록 API 요청
      await axios.post("http://localhost:5000/api/orders/new", {
        user_id: user.id,
        product_id: product.product_id,
        quantity: qty,
        total_price: price,
        address,
        payment_method: payment,
        request_message: finalRequest || null,
      });

      // 주문 완료 후 마이페이지 이동
      alert("주문이 완료되었습니다!");
      navigate("/mypage");
    } catch (err) {
      console.error("주문 오류:", err);
      alert("주문 실패");
    }
  };

  return (
    <div className="order-container">
      <h2 className="order-title">주문하기</h2>

      <div className="order-box">
        {/* 상품 이미지 */}
        <div className="order-img-box">
          <img src={getImageForProduct(product)} alt={product.name} />
        </div>

        {/* 상품 및 주문 정보 */}
        <div className="order-info">
          <p className="order-name">{product.name}</p>
          <p className="order-price">
            {Number(product.price).toLocaleString()}원
          </p>

          {/* 주문 수량 조절 */}
          <div className="order-qty-box">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))}>
              -
            </button>
            <span>{qty}</span>
            <button onClick={() => setQty((q) => q + 1)}>+</button>
          </div>

          {/* 배송지 입력 */}
          <div className="order-section">
            <label>배송지</label>
            <input
              type="text"
              placeholder="배송지를 입력하세요"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          {/* 결제 방식 선택 */}
          <div className="order-section">
            <label>결제 방식</label>
            <select
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
            >
              <option value="카드">카드 결제</option>
              <option value="무통장">무통장 입금</option>
              <option value="무통장">휴대폰 결제</option>
              <option value="카카오페이">카카오페이</option>
            </select>
          </div>

          {/* 배송 요청사항 선택 */}
          <div className="order-section">
            <label>배송 요청사항</label>
            <select
              value={selectedRequest}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedRequest(val);
                if (val !== "직접 입력") {
                  setCustomRequest("");
                }
              }}
            >
              {PRESET_REQUESTS.map((req) => (
                <option key={req} value={req}>
                  {req}
                </option>
              ))}
            </select>

            {/* 배송 요청사항 직접 입력 */}
            {selectedRequest === "직접 입력" && (
              <input
                type="text"
                placeholder="예: 문 앞에 놓아 주세요"
                value={customRequest}
                onChange={(e) => setCustomRequest(e.target.value)}
              />
            )}
          </div>

          {/* 총 결제 금액 */}
          <p className="order-total">
            총 결제 금액:{" "}
            <strong>{price.toLocaleString()}원</strong>
          </p>

          {/* 주문 요청 버튼 */}
          <button className="order-btn" onClick={handleOrder}>
            결제하기
          </button>
        </div>
      </div>
    </div>
  );
}