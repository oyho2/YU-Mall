import { spawn } from "child_process";

export const recommendProducts = (req, res) => {
  const { keyword } = req.body;

  // Python 스크립트 실행
  const python = spawn("python", ["./ai/recommender.py", keyword]);

  let dataToSend = "";

  // stdout으로 들어온 데이터 수신
  python.stdout.on("data", (data) => {
    dataToSend += data.toString("utf-8"); // 한글 깨짐 방지
  });

  python.stderr.on("data", (data) => {
    console.error("Python error:", data.toString());
  });

  python.on("close", () => {
    try {
      const result = JSON.parse(dataToSend);
      res.json(result);
    } catch (err) {
      console.error("JSON Parse Error:", err, dataToSend);
      res.status(500).json({ error: "AI 추천 처리 오류" });
    }
  });
};
