import { useState } from "react";
import "../App.css";

export default function Register() {
  // 회원가입 입력 정보 상태 관리
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    gender: "",
    job: "",
    birth_date: "",
    address: "",
  });

  // 오류 메시지 상태 관리
  const [error, setError] = useState("");

  // 입력 필드 변경 처리
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 회원가입 요청 처리
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      // 백엔드 회원가입 API 요청
      const res = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      // 회원가입 결과 처리
      if (data.success) {
        alert("회원가입 성공!");
        window.location.href = "/login";
      } else {
        setError(data.message || "회원가입 실패");
      }
    } catch (err) {
      console.error(err);
      setError("서버 오류");
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <h2>회원가입</h2>

        {/* 회원가입 입력 폼 */}
        <form onSubmit={handleSubmit}>
          {/* 이름 */}
          <input
            name="name"
            type="text"
            placeholder="이름"
            onChange={handleChange}
            required
          />

          {/* 이메일 */}
          <input
            name="email"
            type="email"
            placeholder="이메일"
            onChange={handleChange}
            required
          />

          {/* 비밀번호 */}
          <input
            name="password"
            type="password"
            placeholder="비밀번호"
            onChange={handleChange}
            required
          />

          {/* 전화번호 */}
          <input
            name="phone"
            type="tel"
            placeholder="전화번호 (010-0000-0000)"
            pattern="010-[0-9]{4}-[0-9]{4}"
            onChange={handleChange}
            required
          />

          {/* 성별 */}
          <select name="gender" onChange={handleChange} required>
            <option value="">성별 선택</option>
            <option value="M">남성</option>
            <option value="F">여성</option>
            <option value="U">기타</option>
          </select>

          {/* 직업 */}
          <select name="job" onChange={handleChange} required>
            <option value="">직업 선택</option>
            <option value="STUDENT">학생</option>
            <option value="OFFICE">회사원 / 직장인</option>
            <option value="PARTTIME">알바 / 파트타임</option>
            <option value="UNEMPLOYED">취업 준비생</option>
            <option value="OTHER">기타 / 프리랜서 / 서비스직</option>
          </select>

          {/* 생년월일 */}
          <input
            name="birth_date"
            type="date"
            onChange={handleChange}
            required
          />

          {/* 주소 */}
          <input
            name="address"
            type="text"
            placeholder="주소"
            onChange={handleChange}
            required
          />

          <button type="submit">회원가입</button>
        </form>

        {/* 회원가입 오류 메시지 출력 */}
        {error && <p className="error-text">{error}</p>}
      </div>
    </div>
  );
}