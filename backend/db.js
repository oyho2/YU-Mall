import "dotenv/config";
import mysql from "mysql2/promise";

// 필수 환경변수 검사
if (process.env.MYSQL_PASSWORD === undefined) {
  throw new Error("MYSQL_PASSWORD 환경변수가 설정되지 않았습니다.");
}

// MySQL 데이터베이스 연결 풀 생성
const db = mysql.createPool({
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DB || "shop_ai_demo",
  charset: "utf8mb4",
});

// 데이터베이스 연결 테스트
db.getConnection()
  .then((connection) => {
    console.log("MySQL 연결 성공");
    connection.release();
  })
  .catch((err) => {
    console.error("MySQL 연결 실패:", err.message);
  });

export default db;