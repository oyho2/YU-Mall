// AI 패션 챗봇 API 라우터
// GPT를 활용하여 사용자 의도를 분석하고 FastAPI 추천 엔진 및 날씨 API와 연동
// 추천 결과를 자연어로 변환하여 클라이언트에 반환

import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import authMiddleware from "../middleware/authMiddleware.js";

dotenv.config();

const router = express.Router();

// 환경변수를 기반으로 FastAPI 서버 주소 설정
const FASTAPI_URL =
  process.env.FASTAPI_URL || "http://127.0.0.1:8000";

// FastAPI 상품 추천 API 호출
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
    },
    {
      timeout: 45000 // 추천 API 응답 시간 제한 (45초)
    }
  );

  return res.data;
}

// 리뷰 기반 상품 추천 API 호출
async function callReviewRecommend(user_id, limit = 10) {
  return callNewAIRecommend(user_id, "REVIEW", limit);
}

// FastAPI를 통한 실시간 날씨 정보 조회
async function callCurrentWeather() {
  const res = await axios.get(
    `${FASTAPI_URL}/api/weather/current`,
    { timeout: 8000 }
  );

  return res.data;
}

// 인증된 회원의 AI 챗봇 메인 API
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { message } = req.body;

    // JWT 인증을 통해 검증된 회원 ID 추출
    const user_id = req.user.user_id;

    // 입력 메시지의 자료형 및 빈 문자열 검증
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "메시지를 입력해주세요."
      });
    }

    // 단순 인사는 GPT 호출 없이 직접 응답하여 API 사용량 절감
    const greetingPattern =
      /^(안녕(?:하세요|하십니까)?|반가워요|반갑습니다|하이|hello|hi)[.!?~\s]*$/i;

    if (greetingPattern.test(message.trim())) {
      return res.json({
        reply: "안녕하세요! StyleBot YU입니다. 어떤 스타일이나 상황에 맞는 옷을 찾고 계신가요?"
      });
    }

    // 추천 엔진에서 지원하는 추천 모드 정의
    const modes = [
      "NEW_GENERAL",
      "USER_BASED",
      "WORK",
      "WEATHER_ONLY",
      "DATE",
      "REVIEW"
    ];

    // 사용자 의도 분석을 위한 GPT 시스템 프롬프트
    const systemPrompt = `
너는 YU 패션 Mall의 패션 도우미 StyleBot YU이다.

사용자의 메시지를 분석하여 응답 유형을 선택한다.

REPLY:
일반 대화, 인사, 패션 관련 개념 설명.
reply에 자연스러운 답변을 작성하고 mode는 NONE으로 설정한다.

RECOMMEND:
상품이나 코디 추천 요청.
reply는 빈 문자열로 설정하고 가장 적합한 mode를 선택한다.

WEATHER:
현재 기온, 현재 날씨, 비 또는 눈이 오는지 묻는 요청.
reply는 빈 문자열로 설정하고 mode는 NONE으로 설정한다.
실제 날씨 정보는 서버에서 조회하므로 임의로 생성하지 않는다.

현재 날씨에 맞는 상품이나 코디 추천 요청은
WEATHER가 아닌 RECOMMEND의 WEATHER_ONLY로 처리한다.

미래 날씨 예보 또는 다른 지역의 날씨 요청은
REPLY로 처리하고 조회할 수 없음을 안내한다.
현재 날씨 조회는 쇼핑몰에 설정된 지역을 기준으로 한다.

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

    // 1. GPT 호출을 통한 사용자 의도 및 추천 모드 분석
    const first = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message }
        ],

        // JSON Schema를 사용하여 GPT 응답 구조 및 허용 값 제한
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
                  enum: ["REPLY", "RECOMMEND", "WEATHER"]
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

        // 낮은 temperature를 적용하여 의도 분석의 일관성 확보
        temperature: 0.2
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        },
        timeout: 15000 // 사용자 의도 분석 응답 시간 제한 (15초)
      }
    );

    // GPT 응답 거부 및 응답 데이터 존재 여부 확인
    const output = first.data.choices[0].message;

    if (output.refusal || !output.content) {
      return res.json({
        reply: "죄송합니다. 다른 방식으로 질문해 주세요."
      });
    }

    // JSON 문자열을 객체로 변환하여 응답 유형 확인
    const decision = JSON.parse(output.content);

    // 2. 사용자 의도에 따른 응답 분기

    // 실시간 날씨 조회 요청 처리
    if (decision.action === "WEATHER") {
      try {
        const weather = await callCurrentWeather();

        // 날씨 API 응답의 기온 및 날씨 설명 검증
        if (
          !Number.isFinite(weather?.temp) ||
          typeof weather?.description !== "string"
        ) {
          throw new Error("잘못된 날씨 데이터");
        }

        // 실제 조회된 날씨 정보를 자연어로 반환
        return res.json({
          reply: `현재 설정 지역의 기온은 ${Math.round(weather.temp)}°C이며, 날씨는 ${weather.description}입니다.`
        });
      } catch (err) {
        console.error("[StyleBot] 날씨 조회 실패:", err.message);

        return res.json({
          reply: "현재 날씨 정보를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요."
        });
      }
    }

    // 일반 대화는 GPT 응답을 직접 반환
    if (decision.action === "REPLY") {
      return res.json({ reply: decision.reply });
    }

    // 추천 엔진에서 지원하는 모드인지 검증
    if (!modes.includes(decision.mode)) {
      return res.json({
        reply: "어떤 상황에 맞는 옷을 찾으시나요?"
      });
    }

    // 추천 엔진 호출에 필요한 액션 및 파라미터 구성
    const actionObj = {
      action: "NEW_AI",
      params: {
        mode: decision.mode,
        limit: 10
      }
    };

    console.log("[StyleBot] 추천 모드:", decision.mode);

    // 3. 추천 모드에 따른 FastAPI 추천 엔진 호출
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

    // GPT에 전달할 상품명, 가격, 태그만 추출하여 입력 데이터 축소
    const cleaned = Array.isArray(result)
      ? result.map((item) => ({
        name: item.name,
        price: `${Number(item.price).toLocaleString("ko-KR")}원`,
        tags: item.tags_list || [],
      }))
      : result;

    // 추천 상품 설명 생성을 위한 GPT 시스템 프롬프트
    const secondSystem = `
너는 YU  패션 Mall 추천 AI "Style YU Bot"이다.
간단한 말투, 숫자 순서, - 목록만 사용, 이미지 언급 금지
상품 설명 형식: "상품 이름 가격 추천 이유 설명"
추천은 최대 4개 및 줄맞춤
상품 가격은 전달받은 가격 문자열을 그대로 표시한다.
천 단위 쉼표와 원 단위를 반드시 유지한다.
`;

    // 4. GPT 재호출을 통한 자연어 추천 설명 생성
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

        // 의도 분석보다 높은 temperature를 적용하여 다양한 추천 표현 생성
        temperature: 0.8,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        },
        timeout: 15000 // 추천 설명 생성 응답 시간 제한 (15초)
      }
    );

    // 최종 추천 설명을 클라이언트에 반환
    return res.json({ reply: second.data.choices[0].message.content });
  } catch (err) {
    return res.status(500).json({ error: "AI 응답 실패" });
  }
});

export default router;