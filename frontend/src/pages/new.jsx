import { useEffect, useState, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../App.css";
import { AuthContext } from "../context/AuthContext.jsx";
import { getImageForProduct } from "../utils/imageLoader";

// 진행 중인 AI 추천 요청 관리
const pendingAIRequests = new Map();

// 사용자 및 추천 유형별 AI 추천 요청
function fetchAI(userId, mode) {
  const key = `${userId}:${mode}`;

  // 동일한 요청이 진행 중이면 기존 요청 재사용
  if (pendingAIRequests.has(key)) {
    return pendingAIRequests.get(key);
  }

  // FastAPI 서버에 AI 추천 요청
  const request = axios
    .post("http://localhost:8000/api/recommend/new-ai", {
      user_id: Number(userId),
      mode: mode,
      limit: 8,
    })
    .then((res) => {
      return Array.isArray(res.data) ? res.data : [];
    })
    .catch((err) => {
      console.error("AI 추천 실패:", err.message);
      return [];
    })
    .finally(() => {
      // 요청 완료 후 관리 목록에서 제거
      pendingAIRequests.delete(key);
    });

  pendingAIRequests.set(key, request);

  return request;
}

export default function New() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  // 검색 및 AI 추천 상태 관리
  const [search, setSearch] = useState("");
  const [recommendAI, setRecommendAI] = useState({
    mypage: [],
    job: [],
    weather: [],
    context: [],
    review: [],
  });
  const [loading, setLoading] = useState(true);

  // 사용자 정보 및 비로그인 기본값 설정
  const user_id = user?.id || 0;
  const user_name = user?.name || "게스트";
  const user_job = user?.job || "학생";

  // 사용자별 AI 추천 상품 조회
  useEffect(() => {
    let isCurrent = true;

    async function load() {
      setLoading(true);

      try {
        // 5가지 AI 추천 요청 병렬 처리
        const [p1, p2, p3, p4, p5] = await Promise.all([
          fetchAI(user_id, "USER_BASED"),
          fetchAI(user_id, "WORK"),
          fetchAI(user_id, "WEATHER_ONLY"),
          fetchAI(user_id, "DATE"),
          fetchAI(user_id, "REVIEW"),
        ]);

        // 현재 유효한 요청의 추천 결과만 반영
        if (isCurrent) {
          setRecommendAI({
            mypage: p1,
            job: p2,
            weather: p3,
            context: p4,
            review: p5,
          });
        }
      } finally {
        if (isCurrent) {
          setLoading(false);
        }
      }
    }

    load();

    // 이전 요청의 상태 갱신 방지
    return () => {
      isCurrent = false;
    };
  }, [user_id]);

  // 상품 검색 이용 안내
  const handleSearch = () => {
    if (search.trim()) alert("검색은 Shop 페이지에서 이용해주세요!");
  };

  // 가로 스크롤 상품 목록 컴포넌트
  const DraggableRow = ({ items }) => {
    const scrollRef = useRef(null);

    // 드래그 및 스크롤 상태 관리
    const [isDrag, setIsDrag] = useState(false);
    const [startX, setStartX] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);

    // 드래그 시작 위치 저장
    const onMouseDown = (e) => {
      setIsDrag(true);
      setStartX(e.pageX - scrollRef.current.offsetLeft);
      setScrollLeft(scrollRef.current.scrollLeft);
    };

    // 드래그 종료 처리
    const onMouseLeave = () => setIsDrag(false);
    const onMouseUp = () => setIsDrag(false);

    // 마우스 이동에 따른 가로 스크롤 처리
    const onMouseMove = (e) => {
      if (!isDrag) return;
      e.preventDefault();
      const x = e.pageX - scrollRef.current.offsetLeft;
      const walk = (x - startX) * 2;
      scrollRef.current.scrollLeft = scrollLeft - walk;
    };

    // 좌우 버튼을 이용한 가로 스크롤 처리
    const scroll = (direction) => {
      if (scrollRef.current) {
        const current = scrollRef.current;
        const scrollAmount = current.offsetWidth;
        current.scrollBy({
          left: direction === "left" ? -scrollAmount : scrollAmount,
          behavior: "smooth",
        });
      }
    };

    return (
      <div className="scroll-wrapper">
        <button className="scroll-btn left" onClick={() => scroll("left")}>
          ‹
        </button>

        {/* 드래그 가능한 추천 상품 목록 */}
        <div
          className="new-grid"
          ref={scrollRef}
          onMouseDown={onMouseDown}
          onMouseLeave={onMouseLeave}
          onMouseUp={onMouseUp}
          onMouseMove={onMouseMove}
          style={{ cursor: isDrag ? "grabbing" : "grab" }}
        >
          {items.map((item, idx) => (
            <div
              className="new-card"
              key={`${item.product_id}-${idx}`}
              onClick={() => navigate(`/detail/${item.product_id}`)}
              style={{ cursor: "pointer" }}
            >
              {/* 상품 이미지 */}
              <div
                className="shop-card-image-wrap"
                style={{ height: "240px", pointerEvents: "none" }}
              >
                <img
                  src={getImageForProduct(item)}
                  alt={item.name}
                />
              </div>

              {/* 상품 정보 */}
              <div style={{ padding: "14px 10px" }}>
                <p style={{ fontSize: "11px", fontWeight: "700", color: "#999" }}>
                  {item.target_gender === "M"
                    ? "MEN"
                    : ["F", "W"].includes(item.target_gender)
                      ? "WOMEN"
                      : ""}
                </p>

                <p className="new-name">{item.name}</p>
                <p className="new-price">
                  {Number(item.price).toLocaleString()}원
                </p>
              </div>
            </div>
          ))}
        </div>

        <button className="scroll-btn right" onClick={() => scroll("right")}>
          ›
        </button>
      </div>
    );
  };

  // 추천 유형별 상품 목록 렌더링
  function renderRow(title, desc, items) {
    // AI 추천 결과 로딩 화면
    if (loading)
      return (
        <div className="new-section">
          <h2>{title}</h2>
          <p>AI가 정보를 분석하고 있습니다...</p>
        </div>
      );

    // 추천 상품이 없는 경우 해당 영역 미출력
    if (!items || items.length === 0) return null;

    return (
      <div className="new-section">
        <div className="new-section-Rheader">
          <h2>{title}</h2>
          <p className="new-description">{desc}</p>
        </div>
        <DraggableRow items={items} />
      </div>
    );
  }

  return (
    <div className="new-container">
      {/* AI 추천 페이지 제목 */}
      <div style={{ textAlign: "center", marginBottom: "50px" }}>
        <h1 className="new-title"> AI가 추천해주는 상품</h1>
        <p className="new-subtitle">
          {user_name}님의 취향과 현재 상황을 분석하였습니다.
        </p>
      </div>

      {/* 상품 검색 영역 */}
      <div className="new-search-box">
        <input
          type="text"
          placeholder="스타일 검색"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        />
        <button onClick={handleSearch}>검색</button>
      </div>

      {/* 찜, 직업, 날씨, 상황 및 리뷰 기반 AI 추천 영역 */}
      {renderRow(` ${user_name}님 찜 기반 취향 저격`, "찜 기반 같이 있기 좋은 옷들 추천", recommendAI.mypage)}
      {renderRow(`${user_job} 맞춤 룩`, `${user_job} 생활 100% 패턴 반영!!`, recommendAI.job)}
      {renderRow("오늘 날씨 코디", "현재 기온과 날씨를 기반으로 추천해봤습니다!!", recommendAI.weather)}
      {renderRow("데이트 or 결혼식에 가시나요?", "요일 / 이벤트 상황 기반 추천", recommendAI.context)}
      {renderRow("리뷰 기반 추천", "실제 사용자 리뷰 분석 기반 추천", recommendAI.review)}

      {/* 가로 스크롤 이용 안내 */}
      <div
        style={{
          textAlign: "center",
          marginTop: "-10px",
          color: "#bbb",
          fontSize: "0.8rem",
          paddingBottom: "80px",
        }}
      >
        ← 화살표 버튼이나 드래그로 넘겨보세요! →
      </div>
    </div>
  );
}