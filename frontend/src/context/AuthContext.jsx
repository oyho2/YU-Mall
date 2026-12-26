// 로그인 상태 전역 관리
import { createContext, useState, useEffect } from "react";

export const AuthContext = createContext();

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  // 새로고침 시 로그인 정보 복원 (새로고침 해도 로그인 유지)
  useEffect(() => {
    try {
      const saved = localStorage.getItem("user");

      // 값이 없거나 "undefined"로 저장된 경우 무시
      if (!saved || saved === "undefined" || saved === "null") return;

      const parsed = JSON.parse(saved);
      setUser(parsed);
    } catch (err) {
      console.error("로그인 정보 파싱 오류:", err);
      localStorage.removeItem("user"); // 에러 난 경우 강제 초기화
    }
  }, []);

  // 로그인
  const login = (userData) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
  };

  // 로그아웃
  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
