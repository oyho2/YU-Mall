// 사용자 인증 및 회원 정보 관리 API 라우터
// 회원가입, 로그인, JWT 발급, 회원 정보 및 주소 조회·수정 처리

import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// 회원가입 API
router.post("/register", async (req, res) => {
  let conn;

  try {
    const {
      name,
      email,
      password,
      phone,
      gender,
      birth_date,
      address,
      job
    } = req.body;

    // 트랜잭션 처리를 위한 DB 커넥션 확보
    conn = await db.getConnection();

    // 이메일 중복 여부 확인
    const [exists] = await conn.execute(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    if (exists.length > 0) {
      return res.json({
        success: false,
        message: "이미 존재하는 이메일입니다."
      });
    }

    // bcrypt를 사용하여 비밀번호 해싱
    const hashedPassword = await bcrypt.hash(password, 10);

    // 트랜잭션 시작
    await conn.beginTransaction();

    // 회원 정보 저장
    const [userResult] = await conn.execute(
      `INSERT INTO users 
      (name, email, phone, password, gender, job, birth_date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [name, email, phone, hashedPassword, gender, job, birth_date]
    );

    const userId = userResult.insertId;

    // 회원 주소 정보 저장
    await conn.execute(
      "INSERT INTO addresses (user_id, line1, created_at) VALUES (?, ?, NOW())",
      [userId, address]
    );

    // 모든 데이터 저장 성공 시 트랜잭션 확정
    await conn.commit();

    return res.json({ success: true });
  } catch (err) {
    // 오류 발생 시 트랜잭션 취소
    if (conn) {
      try {
        await conn.rollback();
      } catch (rollbackErr) {
        console.error("롤백 오류:", rollbackErr);
      }
    }

    console.error("회원가입 오류:", err);
    res.status(500).json({ success: false, message: "회원가입 실패" });
  } finally {
    // 사용한 DB 커넥션을 커넥션 풀에 반환
    if (conn) {
      conn.release();
    }
  }
});

// 로그인 API
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 이메일을 기반으로 등록된 회원 정보 조회
    const [rows] = await db.execute(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    if (rows.length === 0) {
      return res.json({
        success: false,
        message: "이메일 또는 비밀번호가 올바르지 않습니다."
      });
    }

    const user = rows[0];

    // 입력한 비밀번호와 저장된 해시값 비교
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.json({
        success: false,
        message: "이메일 또는 비밀번호가 올바르지 않습니다."
      });
    }

    // HS256 알고리즘으로 JWT 발급 (기본 유효기간 24시간)
    const token = jwt.sign(
      { user_id: user.user_id },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: process.env.JWT_EXPIRES_IN || "24h",
      }
    );

    // 인증 토큰 및 회원 정보를 클라이언트에 반환
    return res.json({
      success: true,
      token,
      user: {
        id: user.user_id,
        name: user.name,
        email: user.email,
        gender: user.gender,
        job: user.job,
        membership: user.membership_level,
        points: user.points,
        coupons: user.coupon_count,
      },
    });
  } catch (err) {
    console.error("로그인 오류:", err);
    res.status(500).json({ success: false, message: "서버 오류 발생" });
  }
});

// 인증된 회원의 기본 정보 조회 API
router.get("/me", authMiddleware, async (req, res) => {
  try {
    // JWT 인증 미들웨어에서 전달된 회원 ID 추출
    const userId = req.user.user_id;

    // 비밀번호를 제외한 회원 기본 정보 조회
    const [rows] = await db.execute(
      "SELECT user_id, name, email, phone, gender, job, birth_date FROM users WHERE user_id = ?",
      [userId]
    );

    if (rows.length === 0) return res.json({ success: false });

    return res.json(rows[0]);
  } catch (err) {
    console.error("내 정보 조회 오류:", err);
    res.status(500).json({ success: false });
  }
});

// 인증된 회원의 주소 조회 API
router.get("/address", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.user_id;

    // 회원 ID를 기반으로 등록된 주소 정보 1건 조회
    const [rows] = await db.execute(
      "SELECT line1, city, province, postal_code FROM addresses WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (rows.length === 0) {
      return res.json({ success: false, message: "주소가 없습니다." });
    }

    return res.json({ success: true, address: rows[0] });
  } catch (err) {
    console.error("주소 조회 오류:", err);
    res.status(500).json({ success: false });
  }
});

// 인증된 회원의 직업 정보 수정 API
router.post("/update-job", authMiddleware, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { job } = req.body;

    // 회원 ID를 기준으로 직업 정보 갱신
    await db.execute(
      "UPDATE users SET job = ? WHERE user_id = ?",
      [job, user_id]
    );

    return res.json({ success: true });
  } catch (err) {
    console.error("직업 수정 오류:", err);
    return res.json({ success: false });
  }
});

// 인증된 회원의 주소 수정 API
router.post("/update-address", authMiddleware, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { line1 } = req.body;

    // 기존 주소 정보 갱신
    const [result] = await db.execute(
      `UPDATE addresses 
       SET line1 = ?
       WHERE user_id = ?`,
      [line1, user_id]
    );

    // UPDATE 영향 행 수가 0이면 신규 주소 등록
    if (result.affectedRows === 0) {
      await db.execute(
        `INSERT INTO addresses (user_id, line1, created_at)
         VALUES (?, ?, NOW())`,
        [user_id, line1]
      );
    }

    return res.json({ success: true });
  } catch (err) {
    console.error("주소 수정 오류:", err);
    res.status(500).json({ success: false });
  }
});

export default router;