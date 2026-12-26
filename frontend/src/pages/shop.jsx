// React 훅(Hooks)
import { useEffect, useState, useMemo, useContext } from "react";
import axios from "axios";
import "../App.css";

// 로그인 정보 Context
import { AuthContext } from "../context/AuthContext.jsx";

// 이미지 로더
import { getImageForProduct } from "../utils/imageLoader";

// 페이지 이동
import { useNavigate } from "react-router-dom";

// 진행 중인 Shop API 요청 관리
const pendingShopRequests = new Map();

function fetchShopOnce(key, url, params = {}) {
  if (pendingShopRequests.has(key)) {
    return pendingShopRequests.get(key);
  }

  const request = axios
    .get(url, { params })
    .then((res) => res.data)
    .finally(() => {
      pendingShopRequests.delete(key);
    });

  pendingShopRequests.set(key, request);

  return request;
}

/* 카테고리 매핑 */
const CATEGORY_MAP = {
  1: "모자",
  2: "상의",
  3: "하의",
  4: "신발",
  5: "가방",
  6: "악세사리",
};

/* 분위기 태그 */
const MOOD_TAGS = ["데이트", "등교", "출근", "운동", "시험기간", "파티", "결혼식"];

/*  ShopNow 페이지 메인 컴포넌트 */
export default function Shop() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  /* 상태 */
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedGender, setSelectedGender] = useState("all");
  const [selectedMood, setSelectedMood] = useState("");

  const [wishlistIds, setWishlistIds] = useState(new Set());

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 12;

  const today = new Date().toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const [weather, setWeather] = useState(null);

  /* FastAPI 서버에서 실시간 날씨 정보 조회 */
  useEffect(() => {
    let isCurrent = true;

    fetchShopOnce(
      "weather",
      "http://localhost:8000/api/weather/current"
    )
      .then((data) => {
        if (isCurrent) {
          setWeather({
            temp: Math.round(data.temp),
            desc: data.description,
            condition: data.condition,
          });
        }
      })
      .catch((err) => {
        console.error("날씨 조회 실패:", err.message);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  /* 전체 상품 불러오기 및 중복 요청 방지 */
  useEffect(() => {
    let isCurrent = true;
    setLoading(true);

    fetchShopOnce(
      "products",
      "http://localhost:5000/api/products"
    )
      .then((data) => {
        if (!isCurrent) return;

        const list = (Array.isArray(data) ? data : []).filter(
          (p) => !p.image_folder?.startsWith("new_products")
        );

        setProducts(list);
      })
      .catch((err) => console.error("상품 오류:", err))
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  /* 찜 목록 불러오기 */
  useEffect(() => {
    if (!user) {
      setWishlistIds(new Set());
      return;
    }

    axios
      .get(`http://localhost:5000/api/wishlist/list?user_id=${user.id}`)
      .then((res) => {
        const ids = new Set(res.data.map((item) => item.product_id));
        setWishlistIds(ids);
      })
      .catch(console.error);
  }, [user]);

  /* 장바구니 추가 */
  const handleAddToCart = async (pid) => {
    if (!user) return alert("로그인이 필요합니다!");

    try {
      await axios.post("http://localhost:5000/api/cart/add", {
        user_id: user.id,
        product_id: pid,
        quantity: 1,
      });
      alert("장바구니에 담았습니다!");
    } catch (err) {
      console.error(err);
      alert("장바구니 담기 실패");
    }
  };

  /* 찜 토글 */
  const handleToggleWishlist = async (pid) => {
    if (!user) return alert("로그인이 필요합니다!");

    try {
      if (wishlistIds.has(pid)) {
        await axios.delete("http://localhost:5000/api/wishlist/remove", {
          data: { user_id: user.id, product_id: pid },
        });

        const next = new Set(wishlistIds);
        next.delete(pid);
        setWishlistIds(next);
      } else {
        await axios.post("http://localhost:5000/api/wishlist/add", {
          user_id: user.id,
          product_id: pid,
        });

        const next = new Set(wishlistIds);
        next.add(pid);
        setWishlistIds(next);
      }
    } catch (err) {
      console.error(err);
    }
  };

  /* 태그 파싱 */
  function parseTags(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;

    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  /* 상품 필터링 */
  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => p.image_folder && p.image_filename);

    if (selectedCategory !== "all") {
      list = list.filter(
        (p) => Number(p.category_id) === Number(selectedCategory)
      );
    }

    if (selectedGender !== "all") {
      list = list.filter((p) => {
        if (selectedGender === "W")
          return p.target_gender === "W" || p.target_gender === "F";
        return p.target_gender === selectedGender;
      });
    }

    if (selectedMood) {
      list = list.filter((p) => parseTags(p.tags).includes(selectedMood));
    }

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();

      list = list.filter((p) => {
        const name = (p.name || "").toLowerCase();
        const cat = CATEGORY_MAP[p.category_id] || "";
        const tags = parseTags(p.tags).join(" ").toLowerCase();

        return name.includes(q) || cat.includes(q) || tags.includes(q);
      });
    }

    return list;
  }, [products, selectedCategory, selectedGender, selectedMood, searchTerm]);

  /* 필터 변경 시 첫 페이지로 초기화 */
  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedCategory,
    selectedGender,
    selectedMood,
    searchTerm
  ]);

  /* 페이지 계산 */
  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  );
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageItems = filteredProducts.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  const changePage = (p) => {
    if (p < 1 || p > totalPages) return;
    setCurrentPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetFilters = () => {
    setSelectedCategory("all");
    setSelectedGender("all");
    setSelectedMood("");
    setSearchTerm("");
    setCurrentPage(1);
  };

  /*   렌더링 */
  return (
    <div className="shop-page-container">
      <div className="shop-header">
        <h2 className="shop-title">Shop Now</h2>
        <p className="shop-subtitle">{today}</p>

        {weather && (
          <div className="shop-weather">
            현재 대구 {weather.temp}°C • {weather.desc}
          </div>
        )}
      </div>

      <div className="shop-layout">
        {/* 왼쪽 필터 */}
        <aside className="shop-filter-panel">
          <div className="filter-section">
            <h3>카테고리</h3>
            <div className="filter-buttons-vertical">
              <button
                className={`filter-btn ${selectedCategory === "all" ? "active" : ""
                  }`}
                onClick={() => setSelectedCategory("all")}
              >
                전체
              </button>

              {Object.entries(CATEGORY_MAP).map(([id, name]) => (
                <button
                  key={id}
                  className={`filter-btn ${selectedCategory === id ? "active" : ""
                    }`}
                  onClick={() => setSelectedCategory(id)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          {/* 성별 */}
          <div className="filter-section">
            <h3>성별</h3>
            <div className="filter-buttons-horizontal">
              <button
                className={`filter-chip ${selectedGender === "all" ? "active" : ""
                  }`}
                onClick={() => setSelectedGender("all")}
              >
                전체
              </button>
              <button
                className={`filter-chip ${selectedGender === "M" ? "active" : ""
                  }`}
                onClick={() => setSelectedGender("M")}
              >
                남자
              </button>
              <button
                className={`filter-chip ${selectedGender === "W" ? "active" : ""
                  }`}
                onClick={() => setSelectedGender("W")}
              >
                여자
              </button>
            </div>
          </div>

          {/* 분위기 */}
          <div className="filter-section">
            <h3>분위기</h3>
            <div className="filter-buttons-wrap">
              {MOOD_TAGS.map((mood) => (
                <button
                  key={mood}
                  className={`filter-chip ${selectedMood === mood ? "active" : ""
                    }`}
                  onClick={() =>
                    setSelectedMood(selectedMood === mood ? "" : mood)
                  }
                >
                  {mood}
                </button>
              ))}
            </div>

            <button className="filter-reset-btn" onClick={resetFilters}>
              필터 초기화
            </button>
          </div>
        </aside>

        {/* 상품 리스트 */}
        <main className="shop-main">
          <div className="shop-search-bar">
            <input
              type="text"
              placeholder="검색어를 입력하세요 (상품명/카테고리/태그)"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          {loading ? (
            <p className="shop-info-text">상품 불러오는 중...</p>
          ) : filteredProducts.length === 0 ? (
            <p className="shop-info-text">조건에 맞는 상품이 없습니다.</p>
          ) : (
            <p className="shop-info-sub">
              총 {filteredProducts.length}개 상품 - {currentPage}/{totalPages}{" "}
              페이지
            </p>
          )}

          {/* 상품 카드 */}
          <div className="shop-grid">
            {pageItems.map((p) => {
              const src = getImageForProduct(p);

              return (
                <div
                  key={p.product_id}
                  className="shop-card"
                  onClick={() => navigate(`/detail/${p.product_id}`)}
                  style={{ cursor: "pointer" }}
                >
                  <div className="shop-card-image-wrap">
                    {src && <img src={src} alt="" />}
                  </div>

                  <div className="shop-card-body">
                    <div className="shop-card-category">
                      {CATEGORY_MAP[p.category_id]} ·{" "}
                      {p.target_gender === "M"
                        ? "MEN"
                        : ["W", "F"].includes(p.target_gender)
                          ? "WOMEN"
                          : ""}
                    </div>

                    <h4 className="shop-card-title">{p.name}</h4>

                    <div className="shop-card-bottom">
                      <span className="shop-card-price">
                        {Number(p.price).toLocaleString()}원
                      </span>

                      <div className="shop-card-buttons">
                        <button
                          className="cart-btn"
                          onClick={(e) => {
                            e.stopPropagation(); // 클릭 이벤트 버블링 방지
                            handleAddToCart(p.product_id);
                          }}
                        >
                          담기
                        </button>

                        <button
                          className={`wish-btn ${wishlistIds.has(p.product_id) ? "active" : ""
                            }`}
                          style={{
                            backgroundColor: wishlistIds.has(p.product_id)
                              ? "#f43f5e"
                              : "#e5e7eb",
                            color: wishlistIds.has(p.product_id)
                              ? "white"
                              : "#374151",
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleWishlist(p.product_id);
                          }}
                        >
                          {wishlistIds.has(p.product_id) ? "♥" : "♡"}
                        </button>
                      </div>
                    </div>

                    <div className="shop-card-tags">
                      {parseTags(p.tags).map((tag) => (
                        <span key={tag} className="shop-tag-chip">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 페이지네이션 */}
          {totalPages > 1 && (
            <div className="shop-pagination">
              <button
                className="page-btn"
                onClick={() => changePage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                이전
              </button>

              <span className="page-info">{currentPage} / {totalPages}</span>

              <button
                className="page-btn"
                onClick={() => changePage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                다음
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
