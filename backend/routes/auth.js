import express from "express";
import bcrypt from "bcryptjs";
import db from "../db.js";

const router = express.Router();

/* 회원가입 API */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, phone, gender, birth_date, address, job } = req.body;

    // 이메일 중복 체크
    const [exists] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
    if (exists.length > 0) {
      return res.json({ success: false, message: "이미 존재하는 이메일입니다." });
    }

    // 비밀번호 해싱
    const hashedPassword = await bcrypt.hash(password, 10);

    // users 테이블 저장
    const [userResult] = await db.execute(
      `INSERT INTO users 
      (name, email, phone, password, gender, job, birth_date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [name, email, phone, hashedPassword, gender, job, birth_date]
    );

    const userId = userResult.insertId;

    // 주소 저장 (line1만 사용)
    await db.execute(
      "INSERT INTO addresses (user_id, line1, created_at) VALUES (?, ?, NOW())",
      [userId, address]
    );

    return res.json({ success: true });

  } catch (err) {
    console.error("회원가입 오류:", err);
    res.status(500).json({ success: false, message: "회원가입 실패" });
  }
});

/*  로그인 API */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
    if (rows.length === 0) {
      return res.json({ success: false, message: "존재하지 않는 이메일입니다." });
    }

    const user = rows[0];

    // 패스워드 비교
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.json({ success: false, message: "비밀번호가 틀렸습니다." });
    }

    // 로그인 성공 → 프론트로 유저 정보 전달
    return res.json({
      success: true,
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

/*  유저 기본 정보 조회 API */
router.get("/me", async (req, res) => {
  try {
    const userId = req.query.user_id;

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

/* 주소 조회 API (1개만 반환) */
router.get("/address", async (req, res) => {
  try {
    const userId = req.query.user_id;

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

/* 직업 수정 API */
router.post("/update-job", async (req, res) => {
  try {
    const { user_id, job } = req.body;

    await db.execute("UPDATE users SET job = ? WHERE user_id = ?", [job, user_id]);

    return res.json({ success: true });

  } catch (err) {
    console.error("직업 수정 오류:", err);
    return res.json({ success: false });
  }
});

/* 주소 수정 API */
router.post("/update-address", async (req, res) => {
  try {
    const { user_id, line1 } = req.body;

    // UPDATE 시도
    const [result] = await db.execute(
      `UPDATE addresses 
       SET line1 = ?
       WHERE user_id = ?`,
      [line1, user_id]
    );

    // 주소가 없을 경우 INSERT 처리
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
