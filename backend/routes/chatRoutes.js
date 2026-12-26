import express from "express";
import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const router = express.Router();

// FastAPI 서버 주소
const FASTAPI_URL =
  process.env.FASTAPI_URL || "http://127.0.0.1:8000";

// 공통 AI 상품 추천 호출
async function callNewAIRecommend(
  user_id,
  mode = "NEW_GENERAL",
  limit = 10
) {
  const res = await axios.post(
    `${FASTAPI_URL}/api/recommend/new-ai`,
    {
      user_id: Number(user_id ?? 0),
      mode,
      limit,
    }
  );

  return res.data;
}

// 리뷰 기반 추천 호출
async function callReviewRecommend(user_id, limit = 10) {
  return callNewAIRecommend(user_id, "REVIEW", limit);
}

//  Chat AI 처리 메인 엔드포인트 
router.post("/", async (req, res) => {
  try {
    const { message, user_id } = req.body;

    // 입력 메시지 검증
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "메시지를 입력해주세요."
      });
    }

    // 단순 인사 처리
    const greetingPattern =
      /^(안녕(?:하세요|하십니까)?|반가워요|반갑습니다|하이|hello|hi)[.!?~\s]*$/i;

    if (greetingPattern.test(message.trim())) {
      return res.json({
        reply: "안녕하세요! StyleBot YU입니다. 어떤 스타일이나 상황에 맞는 옷을 찾고 계신가요?"
      });
    }

    /* 1) GPT에 보내는 시스템 규칙 (액션 JSON 또는 자연어 응답) */
    // 허용된 추천 모드
    const modes = [
      "NEW_GENERAL",
      "USER_BASED",
      "WORK",
      "WEATHER_ONLY",
      "DATE",
      "REVIEW"
    ];

    // GPT 사용자 의도 분석
    const systemPrompt = `
너는 YU 패션 Mall의 패션 도우미 StyleBot YU이다.

사용자의 메시지를 분석하여 응답 유형을 선택한다.

REPLY:
일반 대화, 인사, 패션 관련 개념 설명.
reply에 자연스러운 답변을 작성하고 mode는 NONE으로 설정한다.

RECOMMEND:
상품이나 코디 추천 요청.
reply는 빈 문자열로 설정하고 가장 적합한 mode를 선택한다.

추천 모드:
- NEW_GENERAL: 일반 상품 추천
- USER_BASED: 찜 기반 추천
- WORK: 직업 및 출근룩 추천
- WEATHER_ONLY: 현재 날씨 기반 추천
- DATE: 데이트 및 결혼식 추천
- REVIEW: 리뷰 기반 추천

현재 날씨 추천은 서버가 직접 날씨를 조회한다.
사용자에게 현재 날씨를 다시 묻지 않는다.
"추천좀요", "추천해줘" 등의 표현도 추천 요청이다.
`;

    const first = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message }
        ],

        // GPT 응답 형식 고정
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "chat_intent",
            strict: true,
            schema: {
              type: "object",
              properties: {
                action: {
                  type: "string",
                  enum: ["REPLY", "RECOMMEND"]
                },
                reply: {
                  type: "string"
                },
                mode: {
                  type: "string",
                  enum: ["NONE", ...modes]
                }
              },
              required: ["action", "reply", "mode"],
              additionalProperties: false
            }
          }
        },

        temperature: 0.2
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        }
      }
    );

    // GPT 응답 확인
    const output = first.data.choices[0].message;

    if (output.refusal || !output.content) {
      return res.json({
        reply: "죄송합니다. 다른 방식으로 질문해 주세요."
      });
    }

    const decision = JSON.parse(output.content);

    // 일반 대화 처리
    if (decision.action === "REPLY") {
      return res.json({ reply: decision.reply });
    }

    // 추천 모드 검증
    if (!modes.includes(decision.mode)) {
      return res.json({
        reply: "어떤 상황에 맞는 옷을 찾으시나요?"
      });
    }

    // 기존 추천 엔진 연결
    const actionObj = {
      action: "NEW_AI",
      params: {
        mode: decision.mode,
        limit: 10
      }
    };

    console.log("[StyleBot] 추천 모드:", decision.mode);

    //  JSON이 아니면 자연어 답변 그대로 반환 
    if (!actionObj || !actionObj.action) {
      return res.json({ reply: firstContent });
    }

    // 3) 추천 요청 실행 
    const action = actionObj.action;
    const params = actionObj.params || {};
    let result = null;

    if (action === "NEW_AI") {
      result = await callNewAIRecommend(
        user_id,
        params.mode || "NEW_GENERAL",
        params.limit || 10
      );
    } else if (action === "REVIEW_BASED") {
      result = await callReviewRecommend(user_id, params.limit || 10);
    }

    // 추천 결과 최소 정보만 추출 
    const cleaned = Array.isArray(result)
      ? result.map((item) => ({
        name: item.name,
        price: `${Number(item.price).toLocaleString("ko-KR")}원`,
        tags: item.tags_list || [],
      }))
      : result;

    //  4) 두 번째 GPT 호출 → 자연스러운 추천 설명 생성
    const secondSystem = `
너는 YU  패션 Mall 추천 AI "Style YU Bot"이다.
간단한 말투, 숫자 순서, - 목록만 사용, 이미지 언급 금지
상품 설명 형식: "상품 이름 가격 추천 이유 설명"
추천은 최대 4개 및 줄맞춤
상품 가격은 전달받은 가격 문자열을 그대로 표시한다.
천 단위 쉼표와 원 단위를 반드시 유지한다.
`;

    const second = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: secondSystem },
          {
            role: "user",
            content: `
사용자 메시지: "${message}"
추천 상품(cleaned):
${JSON.stringify(cleaned, null, 2)}

추천 설명 생성
`,
          },
        ],
        temperature: 0.8,
      },
      {
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      }
    );

    //  최종 답변 반환 
    return res.json({ reply: second.data.choices[0].message.content });

  } catch (err) {
    return res.status(500).json({ error: "AI 응답 실패" });
  }
});

export default router;
