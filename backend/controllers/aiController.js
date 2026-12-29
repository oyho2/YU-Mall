// 상품 추천 요청을 처리하는 컨트롤러
// Python 추천 스크립트를 실행하고 추천 결과를 JSON으로 반환

import { spawn } from "child_process";

export const recommendProducts = (req, res) => {
  const { keyword } = req.body;

  // 추천 키워드를 인자로 전달하여 Python 스크립트 실행
  const python = spawn("python", ["./ai/recommender.py", keyword]);

  let dataToSend = "";

  // Python 표준 출력(stdout) 데이터를 UTF-8 문자열로 누적
  python.stdout.on("data", (data) => {
    dataToSend += data.toString("utf-8");
  });

  // Python 표준 오류(stderr) 메시지를 콘솔에 출력
  python.stderr.on("data", (data) => {
    console.error("Python error:", data.toString());
  });

  // Python 프로세스 종료 후 추천 결과 처리
  python.on("close", () => {
    try {
      // 수신한 문자열을 JSON으로 변환하여 클라이언트에 반환
      const result = JSON.parse(dataToSend);
      res.json(result);
    } catch (err) {
      // JSON 변환 실패 시 HTTP 500 오류 응답
      console.error("JSON Parse Error:", err, dataToSend);
      res.status(500).json({ error: "AI 추천 처리 오류" });
    }
  });
};