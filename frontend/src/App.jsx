import { useState, useContext } from "react";
import "./App.css";
import { Routes, Route, Link, useNavigate } from "react-router-dom";

// 페이지 컴포넌트
import Shop from "./pages/shop.jsx";
import New from "./pages/new.jsx";
import Men from "./pages/men.jsx";
import Women from "./pages/women.jsx";
import Chat from "./pages/chat.jsx";
import Login from "./pages/login.jsx";
import Register from "./pages/register.jsx";
import MyPage from "./pages/mypage.jsx";
import Detail from "./pages/detail.jsx";
import Order from "./pages/order.jsx";

// 인증 Context
import AuthProvider, { AuthContext } from "./context/AuthContext.jsx";

// 로컬 모델 이미지 로드
const modelImages = import.meta.glob("./assets/model*.png", {
  eager: true,
  query: "?url",
  import: "default",
});

const modelImg = modelImages["./assets/model2.png"] || null;

export default function App() {
  // 전역 인증 상태 제공
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

// 메인 애플리케이션 컴포넌트
function MainApp() {
  // 랜딩 화면 상태 관리
  const [active, setActive] = useState(
    () => sessionStorage.getItem("landingShown") === "true"
  );

  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  // 로그아웃 및 홈 화면 이동
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div
      className="app-container"
      onClick={() => {
        setActive(true);
        sessionStorage.setItem("landingShown", "true");
      }}
    >
      {/* 랜딩 화면 */}
      <div className={`landing ${active ? "fade-out" : ""}`}>
        <h1>YU STUDIO</h1>
        <p>대학생을 위한 트렌디 쇼핑몰</p>
      </div>

      {/* 메인 화면 */}
      <div className={`main ${active ? "active" : ""}`}>
        <header>
          <h2>
            <Link to="/" className="logo-link">
              YU Mall
            </Link>
          </h2>

          {/* 내비게이션 메뉴 */}
          <nav>
            <Link to="/new">AI</Link>
            <Link to="/men">Men</Link>
            <Link to="/women">Women</Link>
            <Link to="/chat">Chat</Link>

            {/* 로그인 상태에 따른 메뉴 표시 */}
            {user ? (
              <Link to="/mypage">My Page</Link>
            ) : (
              <Link to="/login">Login</Link>
            )}
          </nav>
        </header>

        {/* 페이지별 라우팅 */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/new" element={<New />} />
          <Route path="/men" element={<Men />} />
          <Route path="/women" element={<Women />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/mypage" element={<MyPage />} />
          <Route path="/detail/:id" element={<Detail />} />
          <Route path="/order/:id" element={<Order />} />
        </Routes>

        <footer>© 2025 YU Mall</footer>
      </div>
    </div>
  );
}

// 홈 화면 컴포넌트
function Home() {
  return (
    <section className="hero">
      {/* 메인 소개 문구 */}
      <div className="hero-text">
        <h1>Minimal & Modern Look</h1>
        <p>
          깊이 있는 미니멀 감성, YU Mall의 FW 컬렉션. <br />
          깔끔한 라인과 자연스러운 컬러로 당신의 하루를 완성합니다.
        </p>

        {/* 상품 목록 페이지 이동 */}
        <Link to="/shop">
          <button>Shop Now</button>
        </Link>
      </div>

      {/* 모델 이미지가 존재하는 경우에만 표시 */}
      {modelImg && (
        <div className="hero-image">
          <img src={modelImg} alt="YU Mall 패션 모델" />
        </div>
      )}
    </section>
  );
}