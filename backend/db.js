// MySQL 데이터베이스 연결 설정
// 환경변수를 기반으로 커넥션 풀을 생성하고 초기 연결 상태 확인

import "dotenv/config";
import mysql from "mysql2/promise";

// 필수 환경변수 설정 여부 확인
if (process.env.MYSQL_PASSWORD === undefined) {
  throw new Error("MYSQL_PASSWORD 환경변수가 설정되지 않았습니다.");
}

// 커넥션 풀을 생성하여 데이터베이스 연결 재사용
const db = mysql.createPool({
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DB || "shop_ai_demo",
  charset: "utf8mb4",
});

// 서버 시작 시 데이터베이스 연결 상태 확인
db.getConnection()
  .then((connection) => {
    console.log("MySQL 연결 성공");

    // 테스트에 사용한 커넥션을 풀에 반환
    connection.release();
  })
  .catch((err) => {
    console.error("MySQL 연결 실패:", err.message);
  });

export default db;