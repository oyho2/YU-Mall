// 로그인 상태 전역 관리
import { createContext, useState, useEffect } from "react";

export const AuthContext = createContext();

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  // 새로고침 시 로그인 정보 복원
  useEffect(() => {
    try {
      const saved = localStorage.getItem("user");
      const token = localStorage.getItem("token");

      // 회원 정보 또는 토큰이 유효하지 않으면 로그인 정보 초기화
      if (
        !saved ||
        saved === "undefined" ||
        saved === "null" ||
        !token ||
        token === "undefined" ||
        token === "null"
      ) {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        return;
      }

      const parsed = JSON.parse(saved);
      setUser(parsed);
    } catch (err) {
      console.error("로그인 정보 파싱 오류:", err);
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    }
  }, []);

  // 로그인 정보 저장 및 상태 갱신
  const login = (userData, token) => {
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("token", token);
    setUser(userData);
  };

  // 로그아웃 및 로그인 정보 삭제
  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  };

  // 로그인 상태 및 인증 함수 전역 제공
  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}