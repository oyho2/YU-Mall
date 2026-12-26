import { useState, useContext } from "react";                        // React 상태 관리, AuthContext 사용
import "./App.css";                                                  // 전체 스타일 담당
import { Routes, Route, Link, useNavigate } from "react-router-dom"; // 라우팅

// 페이지 컴포넌트 import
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

// 인증 Context 불러오기
import AuthProvider, { AuthContext } from "./context/AuthContext.jsx";

// 로컬 모델 이미지가 존재하는 경우에만 불러오기
const modelImages = import.meta.glob("./assets/model*.png", {
  eager: true,
  query: "?url",
  import: "default",
});

const modelImg = modelImages["./assets/model2.png"] || null;

export default function App() {
  // 전체 앱을 AuthProvider로 감싸서 로그인 상태를 전역에서 사용
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

function MainApp() {
  const [active, setActive] = useState(false);           // 랜딩 화면 제어용 상태
  const { user, logout } = useContext(AuthContext);      // 로그인 정보와 로그아웃 함수
  const navigate = useNavigate();                        // 페이지 이동용 훅

  const handleLogout = () => {
    logout();                                            // 로그아웃 처리
    navigate("/");                                       // 홈으로 이동
  };

  return (
    <div className="app-container" onClick={() => setActive(true)}>
      {/* 첫 화면 랜딩 페이지 */}
      <div className={`landing ${active ? "fade-out" : ""}`}>
        <h1>YU STUDIO</h1>
        <p>대학생을 위한 트렌디 쇼핑몰</p>
      </div>

      {/* 메인 UI */}
      <div className={`main ${active ? "active" : ""}`}>
        <header>
          <h2>
            <Link to="/" className="logo-link">YU Mall</Link>
          </h2>

          {/* 네비게이션 메뉴 */}
          <nav>
            <Link to="/new">AI</Link>
            <Link to="/men">Men</Link>
            <Link to="/women">Women</Link>
            <Link to="/chat">Chat</Link>

            {/* 로그인 상태에 따라 버튼 변경 */}
            {user ? (
              <Link to="/mypage">My Page</Link>
            ) : (
              <Link to="/login">Login</Link>
            )}
          </nav>
        </header>

        {/* 페이지 라우팅 */}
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
      {/* 왼쪽 텍스트 영역 */}
      <div className="hero-text">
        <h1>Minimal & Modern Look</h1>
        <p>
          깊이 있는 미니멀 감성, YU Mall의 FW 컬렉션. <br />
          깔끔한 라인과 자연스러운 컬러로 당신의 하루를 완성합니다.
        </p>

        {/* Shop Now 페이지로 이동 */}
        <Link to="/shop">
          <button>Shop Now</button>
        </Link>
      </div>

      {/* 로컬 모델 이미지가 존재하는 경우에만 표시 */}
      {modelImg && (
        <div className="hero-image">
          <img src={modelImg} alt="YU Mall 패션 모델" />
        </div>
      )}
    </section>
  );
}
