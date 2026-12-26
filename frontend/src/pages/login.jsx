import { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import "../App.css";
import { AuthContext } from "../context/AuthContext.jsx";

export default function Login() {
  // 입력된 이메일 / 비밀번호 상태값
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // AuthContext에서 login() 함수 가져오기 (전역 로그인 상태 저장)
  const { login } = useContext(AuthContext);

  // 페이지 이동용 훅
  const navigate = useNavigate();

  // 로그인 처리 함수
  const handleLogin = async (e) => {
    e.preventDefault(); // 기본 form 제출 동작 방지

    try {
      // 백엔드 로그인 API로 요청 보내기
      const res = await axios.post("http://localhost:5000/api/auth/login", {
        email,
        password,
      });

      // 로그인 성공 시
      if (res.data.success) {
        login(res.data.user);  // 전역 로그인 상태 저장 → context에 저장됨
        alert("로그인 성공!");
        navigate("/mypage");  // 마이페이지로 이동
      } 
      // 로그인 실패 시
      else {
        alert(res.data.message || "아이디 또는 비밀번호가 올바르지 않습니다.");
      }
    } catch (err) {
      // 서버 연결 불가 또는 백엔드 오류
      console.error("로그인 요청 실패:", err);
      alert("서버 연결 오류: 백엔드 실행 상태나 URL을 확인하세요.");
    }
  };

  return (
    <div className="login-page">
      <div className="login-box">
        <h2>로그인</h2>

        {/* 로그인 폼 */}
        <form onSubmit={handleLogin}>
          {/* 이메일 입력 */}
          <input
            type="email"
            placeholder="아이디 (이메일)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {/* 비밀번호 입력 */}
          <input
            type="password"
            placeholder="비밀번호"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {/* 로그인 버튼 */}
          <button type="submit" className="login-btn">
            로그인
          </button>
        </form>

        {/* 회원가입 이동 링크 */}
        <div className="register-link">
          <p>아직 회원이 아니신가요?</p>
          <Link to="/register" className="register-btn">
            회원가입
          </Link>
        </div>
      </div>
    </div>
  );
}
