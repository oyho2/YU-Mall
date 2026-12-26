import { useContext, useState, useEffect } from "react";
import axios from "axios";
import { AuthContext } from "../context/AuthContext.jsx";
import { useNavigate, useNavigate as useNav } from "react-router-dom";
import "../App.css";

/* 이미지 경로 생성 헬퍼 */
function getImageForProduct(item) {
  if (!item || !item.image_folder || !item.image_filename)
    return "https://via.placeholder.com/100";
  try {
    return new URL(
      `../assets/products/${item.image_folder}/${item.image_filename}`,
      import.meta.url
    ).href;
  } catch {
    return "https://via.placeholder.com/100";
  }
}

export default function MyPage() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("cart");

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!user) {
    return (
      <div className="mypage-login-required">
        <h2>로그인이 필요합니다.</h2>
        <button onClick={() => navigate("/login")}>로그인하러 가기</button>
      </div>
    );
  }

  return (
    <div className="mypage-container">
      {/* 1. 상단 대시보드 */}
      <div className="mypage-dashboard">
        <div className="user-profile-info">
          <div className="user-avatar">{user.name[0]}</div>
          <div>
            <h2>{user.name}님</h2>
            <button className="logout-link" onClick={handleLogout}>
              로그아웃
            </button>
          </div>
        </div>

        {/* DB 값을 직접 출력 */}
        <div className="user-stats">
          <div className="stat-item">
            <span>회원등급</span>
            <strong>{user.membership || "SILVER"}</strong>
          </div>

          <div className="stat-item">
            <span>포인트</span>
            <strong>{Number(user.points || 0).toLocaleString()} P</strong>
          </div>

          <div className="stat-item">
            <span>쿠폰</span>
            <strong>{user.coupons || 0} 장</strong>
          </div>
        </div>
      </div>

      {/* 2. 탭 메뉴 */}
      <div className="mypage-tabs">
        <button
          className={`mypage-tab ${activeTab === "cart" ? "active" : ""}`}
          onClick={() => setActiveTab("cart")}
        >
          장바구니
        </button>

        <button
          className={`mypage-tab ${activeTab === "wishlist" ? "active" : ""}`}
          onClick={() => setActiveTab("wishlist")}
        >
          찜한 상품
        </button>

        <button
          className={`mypage-tab ${activeTab === "orders" ? "active" : ""}`}
          onClick={() => setActiveTab("orders")}
        >
          주문 내역
        </button>

        <button
          className={`mypage-tab ${activeTab === "profile" ? "active" : ""}`}
          onClick={() => setActiveTab("profile")}
        >
          내 정보 관리
        </button>
      </div>

      {/* 3. 탭별 컨텐츠 */}
      <div className="mypage-content">
        {activeTab === "cart" && <CartSection user={user} />}
        {activeTab === "wishlist" && <WishlistSection user={user} />}
        {activeTab === "orders" && <OrderSection user={user} />}
        {activeTab === "profile" && <ProfileSection user={user} />}
      </div>
    </div>
  );
}

/* 장바구니 섹션 */
function CartSection({ user }) {
  const [cart, setCart] = useState([]);
  const navigate = useNav();

  useEffect(() => {
    axios
      .get(`http://localhost:5000/api/cart/list?user_id=${user.id}`)
      .then((res) => setCart(res.data))
      .catch((err) => console.error(err));
  }, [user.id]);

  const handleRemoveCart = async (cart_id) => {
    if (!window.confirm("삭제하시겠습니까?")) return;

    try {
      await axios.delete("http://localhost:5000/api/cart/remove", {
        data: { cart_id },
      });
      setCart((prev) => prev.filter((item) => item.cart_id !== cart_id));
    } catch (err) {
      alert("삭제 실패");
    }
  };

  // 장바구니 전체 주문
  const handleOrder = async () => {
    if (cart.length === 0) return alert("장바구니가 비었습니다.");
    if (!window.confirm("장바구니 전체 상품을 주문하시겠습니까?")) return;

    try {
      const items = cart.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        total_price: item.quantity * item.price,
      }));

      await axios.post("http://localhost:5000/api/orders/new-cart", {
        user_id: user.id,
        items,
      });

      alert("장바구니 상품 전체 주문 완료!");
      setCart([]);

    } catch (err) {
      console.error(err);
      alert("전체 주문 실패");
    }
  };

  if (cart.length === 0)
    return <div className="empty-state">장바구니가 비었습니다.</div>;

  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <div className="mypage-section">
      <h3 className="section-title">장바구니 ({cart.length})</h3>

      <div className="cart-list">
        {cart.map((item) => (
          <div key={item.cart_id} className="cart-item">
            <img
              src={getImageForProduct(item)}
              alt={item.name}
              className="cart-img"
            />

            <div className="cart-info">
              <h4>{item.name}</h4>
              <p className="cart-price">
                {Number(item.price).toLocaleString()}원
              </p>
              <div>수량: {item.quantity}개</div>
            </div>

            <div className="cart-total">
              {(item.price * item.quantity).toLocaleString()}원
            </div>

            <button
              className="icon-del-btn"
              onClick={() => handleRemoveCart(item.cart_id)}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <div className="summary-row">
          <span>총 상품금액</span>
          <span>{totalPrice.toLocaleString()}원</span>
        </div>

        <div className="summary-row">
          <span>배송비</span>
          <span>0원</span>
        </div>

        <div className="summary-total">
          <span>결제 예정 금액</span>
          <span className="total-price">
            {totalPrice.toLocaleString()}원
          </span>
        </div>

        <button className="checkout-btn" onClick={handleOrder}>
          장바구니 주문하기
        </button>
      </div>
    </div>
  );
}

/* 찜한 상품 섹션 */
function WishlistSection({ user }) {
  const [wishlist, setWishlist] = useState([]);

  useEffect(() => {
    axios
      .get(`http://localhost:5000/api/wishlist/list?user_id=${user.id}`)
      .then((res) => setWishlist(res.data))
      .catch((err) => console.error(err));
  }, [user.id]);

  const handleRemoveWish = async (wish_id) => {
    try {
      await axios.delete("http://localhost:5000/api/wishlist/remove", {
        data: { wish_id },
      });
      setWishlist((prev) => prev.filter((item) => item.wish_id !== wish_id));
    } catch (err) {
      console.error(err);
    }
  };

  if (wishlist.length === 0)
    return <div className="empty-state">찜한 상품이 없습니다.</div>;

  return (
    <div className="mypage-section">
      <h3 className="section-title">찜한 상품 ({wishlist.length})</h3>

      <div className="wish-grid">
        {wishlist.map((item) => (
          <div key={item.wish_id} className="wish-card">
            <div className="wish-img-wrap">
              <img src={getImageForProduct(item)} alt={item.name} />
              <button
                className="wish-del-btn"
                onClick={() => handleRemoveWish(item.wish_id)}
              >
                삭제
              </button>
            </div>

            <div className="wish-text">
              <h4>{item.name}</h4>
              <p>{Number(item.price).toLocaleString()}원</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 주문 내역 섹션 */
function OrderSection({ user }) {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (!user) return;

    axios
      .get(`http://localhost:5000/api/orders/list?user_id=${user.id}`)
      .then((res) => setOrders(res.data))
      .catch((err) => console.error("주문 내역 오류:", err));
  }, [user]);

  return (
    <div className="mypage-section">
      <h3 className="section-title">주문 내역</h3>

      {orders.length === 0 ? (
        <div className="empty-state">아직 주문 내역이 없습니다.</div>
      ) : (
        <div className="order-list">
          {orders.map((o) => (
            <div key={o.order_id} className="order-card">
              <div className="order-card-img">
                <img src={getImageForProduct(o)} alt={o.name} />
              </div>

              <div className="order-card-body">
                <h4 className="order-card-title">{o.name}</h4>

                <div className="order-info-row">
                  <span>총 금액</span>
                  <strong>
                    {Number(o.total_price).toLocaleString()}원
                  </strong>
                </div>

                <div className="order-info-row">
                  <span>결제 방식</span>
                  <strong>{o.payment_method || "—"}</strong>
                </div>

                <div className="order-info-row">
                  <span>배송지</span>
                  <strong>{o.address || "—"}</strong>
                </div>

                <div className="order-info-row">
                  <span>주문일</span>
                  <strong>{o.created_at?.slice(0, 10)}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* 내 정보  */
function ProfileSection({ user }) {
  const [userInfo, setUserInfo] = useState(null);
  const [job, setJob] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    axios
      .get(`http://localhost:5000/api/auth/me?user_id=${user.id}`)
      .then((res) => {
        setUserInfo(res.data);
        setJob(res.data.job || "");
      });

    axios
      .get(`http://localhost:5000/api/auth/address?user_id=${user.id}`)
      .then((res) => {
        if (res.data.success) {
          setAddress(res.data.address.line1 || "");
        }
      });
  }, [user.id]);

  const handleSave = async () => {
    try {
      await axios.post("http://localhost:5000/api/auth/update-job", {
        user_id: user.id,
        job,
      });

      await axios.post("http://localhost:5000/api/auth/update-address", {
        user_id: user.id,
        line1: address,
        city: null,
        province: null,
        postal_code: null,
      });

      alert("수정되었습니다.");
    } catch {
      alert("수정 실패");
    }
  };

  if (!userInfo) return <p>로딩중...</p>;

  return (
    <div className="mypage-section">
      <h3 className="section-title">내 정보 관리</h3>

      <form className="mypage-form">
        <div className="form-group">
          <label>이름</label>
          <input type="text" value={userInfo.name} disabled />
        </div>

        <div className="form-group">
          <label>이메일</label>
          <input type="email" value={userInfo.email} disabled />
        </div>

        <div className="form-group">
          <label>직업 (AI 추천용)</label>
            <select value={job} onChange={(e) => setJob(e.target.value)}>
              <option value="STUDENT">학생</option>
              <option value="OFFICE">회사원 / 직장인</option>
              <option value="PARTTIME">알바 / 파트타임</option>
              <option value="UNEMPLOYED">취업 준비생</option>
              <option value="OTHER">기타 / 프리랜서 / 서비스직</option>
            </select>
        </div>

        <div className="form-group">
          <label>주소</label>
          <input
            type="text"
            placeholder="주소를 입력하세요"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>

        <button type="button" className="save-btn" onClick={handleSave}>
          저장하기
        </button>
      </form>
    </div>
  );
}
