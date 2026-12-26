import { useEffect, useState, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../App.css";
import { AuthContext } from "../context/AuthContext.jsx";
import { getImageForProduct } from "../utils/imageLoader";

// 진행 중인 AI 추천 요청 관리
const pendingAIRequests = new Map();

function fetchAI(userId, mode) {
  const key = `${userId}:${mode}`;

  // 동일한 요청이 진행 중이면 기존 요청 재사용
  if (pendingAIRequests.has(key)) {
    return pendingAIRequests.get(key);
  }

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
      pendingAIRequests.delete(key);
    });

  pendingAIRequests.set(key, request);

  return request;
}

export default function New() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [recommendAI, setRecommendAI] = useState({
    mypage: [], job: [], weather: [], context: [], review: []
  });
  const [loading, setLoading] = useState(true);

  const user_id = user?.id || 0;
  const user_name = user?.name || "게스트";
  const user_job = user?.job || "학생";

  useEffect(() => {
    let isCurrent = true;

    async function load() {
      setLoading(true);

      try {
        const [p1, p2, p3, p4, p5] = await Promise.all([
          fetchAI(user_id, "USER_BASED"),
          fetchAI(user_id, "WORK"),
          fetchAI(user_id, "WEATHER_ONLY"),
          fetchAI(user_id, "DATE"),
          fetchAI(user_id, "REVIEW"),
        ]);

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

    return () => {
      isCurrent = false;
    };
  }, [user_id]);

  /* 검색 처리 함수*/
  const handleSearch = () => {
    if (search.trim()) alert("검색은 Shop 페이지에서 이용해주세요!");
  };

  const DraggableRow = ({ items }) => {
    const scrollRef = useRef(null);
    const [isDrag, setIsDrag] = useState(false);
    const [startX, setStartX] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);

    const onMouseDown = (e) => {
      setIsDrag(true);
      setStartX(e.pageX - scrollRef.current.offsetLeft);
      setScrollLeft(scrollRef.current.scrollLeft);
    };
    const onMouseLeave = () => setIsDrag(false);
    const onMouseUp = () => setIsDrag(false);

    const onMouseMove = (e) => {
      if (!isDrag) return;
      e.preventDefault();
      const x = e.pageX - scrollRef.current.offsetLeft;
      const walk = (x - startX) * 2;
      scrollRef.current.scrollLeft = scrollLeft - walk;
    };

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
              onClick={() => navigate(`/detail/${item.product_id}`)}  // DETAIL 이동
              style={{ cursor: "pointer" }}
            >

              <div
                className="shop-card-image-wrap"
                style={{ height: "240px", pointerEvents: "none" }}
              >
                <img
                  src={getImageForProduct(item)} alt={item.name}
                />
              </div>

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

  function renderRow(title, desc, items) {
    if (loading)
      return (
        <div className="new-section">
          <h2>{title}</h2>
          <p>AI가 정보를 분석하고 있습니다...</p>
        </div>
      );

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
      <div style={{ textAlign: "center", marginBottom: "50px" }}>
        <h1 className="new-title"> AI가 추천해주는 상품</h1>
        <p className="new-subtitle">
          {user_name}님의 취향과 현재 상황을 분석하였습니다.
        </p>
      </div>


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

      {renderRow(` ${user_name}님 찜 기반 취향 저격`, "찜 기반 같이 있기 좋은 옷들 추천", recommendAI.mypage)}
      {renderRow(`${user_job} 맞춤 룩`, `${user_job} 생활 100% 패턴 반영!!`, recommendAI.job)}
      {renderRow("오늘 날씨 코디", "현재 기온과 날씨를 기반으로 추천해봤습니다!!", recommendAI.weather)}
      {renderRow("데이트 or 결혼식에 가시나요?", "요일 / 이벤트 상황 기반 추천", recommendAI.context)}
      {renderRow("리뷰 기반 추천", "실제 사용자 리뷰 분석 기반 추천", recommendAI.review)}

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