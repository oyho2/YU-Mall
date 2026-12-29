# 표준 라이브러리
import os                       # 환경변수 접근
import json                     # JSON 데이터 처리
import random                   # 추천 점수 무작위 가중치 생성
from datetime import datetime   # 날짜 및 요일 처리

# 외부 라이브러리
import numpy as np              # 임베딩 벡터 및 행렬 연산
import pymysql                  # MySQL 데이터베이스 연동
import requests                 # 외부 날씨 API 호출
from dotenv import load_dotenv  # 환경변수 로드

# FastAPI 관련 모듈
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

# OpenAI 클라이언트 및 API 예외 유형
from openai import (
    OpenAI,
    APIConnectionError,
    APITimeoutError,
    RateLimitError,
    APIError
)

# 요청 모델 정의 및 입력값 검증
from pydantic import BaseModel, Field
# 추천 모드의 허용 문자열 제한
from typing import Literal
from sklearn.metrics.pairwise import cosine_similarity  # 추천 조건과 상품 벡터 간 코사인 유사도 계산
from routes.review_embedding import router as review_embedding_router  # 리뷰 임베딩 생성 및 저장 API 라우터

# 접근 순서를 유지하는 캐시 자료구조
from collections import OrderedDict
# 동시 요청 시 공유 캐시 접근 제어
from threading import Lock

# 환경변수 로드
load_dotenv()

# FastAPI 애플리케이션 초기화
app = FastAPI()

# React 개발 서버에서 FastAPI로 교차 출처 요청 허용
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 리뷰 임베딩 API 라우터 등록
app.include_router(review_embedding_router)

# 환경변수를 기반으로 OpenAI API 클라이언트 초기화
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

# 임베딩 모델 및 상품 캐시 최대 크기 설정
EMBEDDING_MODEL = "text-embedding-3-small"
CACHE_MAX_SIZE = 1000

# 상품 임베딩 캐시 및 동시 접근 보호용 잠금
product_embedding_cache = OrderedDict()
product_cache_lock = Lock()

# OpenAI 임베딩 요청 및 오류 유형별 HTTP 응답 처리
def create_embeddings(texts):
    try:
        return client.embeddings.create(
            model=EMBEDDING_MODEL,
            input=texts,
            timeout=15.0
        )

    except APITimeoutError:
        raise HTTPException(
            status_code=504,
            detail="AI 추천 응답 시간이 초과되었습니다."
        )

    except APIConnectionError:
        raise HTTPException(
            status_code=503,
            detail="AI 서비스에 연결할 수 없습니다."
        )

    except RateLimitError:
        raise HTTPException(
            status_code=503,
            detail="현재 AI 서비스를 이용하기 어렵습니다."
        )

    except APIError:
        raise HTTPException(
            status_code=502,
            detail="AI 추천 처리 중 오류가 발생했습니다."
        )

# 환경변수를 기반으로 MySQL 데이터베이스 연결
def get_conn():
    return pymysql.connect(
        host=os.getenv("MYSQL_HOST", "localhost"),
        user=os.getenv("MYSQL_USER", "root"),
        password=os.environ["MYSQL_PASSWORD"],
        database=os.getenv("MYSQL_DB", "shop_ai_demo"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
    )

# 추천 요청 데이터 모델 및 입력값 검증
class NewRequest(BaseModel):
    user_id: int = Field(..., ge=0)

    mode: Literal[
        "NEW_GENERAL",
        "USER_BASED",
        "WORK",
        "WEATHER_ONLY",
        "DATE",
        "REVIEW"
    ] = "NEW_GENERAL"

    limit: int = Field(default=10, ge=1, le=50)

# 사용자 ID를 기반으로 성별 및 직업 정보 조회
def get_user_profile(uid: int):
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT user_id, gender, job FROM users WHERE user_id=%s",
                (uid,),
            )
            return cur.fetchone()
    finally:
        conn.close()

# 찜 목록에서 선호 태그와 카테고리 추출
def get_wishlist_profile(user_id: int):
    if not user_id:
        return "", []

    conn = get_conn()
    tags = []
    cats = set()

    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT p.tags, p.category_id
                FROM wishlist w
                JOIN products p ON w.product_id = p.product_id
                WHERE w.user_id=%s
            """, (user_id,))

            for r in cur.fetchall():
                cats.add(r["category_id"])
                if r["tags"]:
                    try:
                        tags.extend(json.loads(r["tags"]))
                    except:
                        pass
    finally:
        conn.close()

    return " ".join(tags), list(cats)


# OpenWeather API를 통한 실시간 날씨 정보 조회
def get_current_weather():
    api_key = os.getenv("OPENWEATHER_API_KEY")
    city = os.getenv("OPENWEATHER_CITY", "Daegu")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="날씨 API Key가 설정되지 않았습니다."
        )

    try:
        response = requests.get(
            "https://api.openweathermap.org/data/2.5/weather",
            params={
                "q": city,
                "appid": api_key,
                "units": "metric",
                "lang": "kr"
            },
            timeout=5
        )

        response.raise_for_status()
        data = response.json()

        # 응답에 필수 날씨 필드가 존재하는지 확인
        data["main"]["temp"]
        data["weather"][0]["main"]
        data["weather"][0]["description"]

        return data

    except (requests.RequestException, ValueError,
            KeyError, IndexError, TypeError):
        raise HTTPException(
            status_code=502,
            detail="날씨 정보를 불러오지 못했습니다."
        )

# 기온 및 기상 상태를 의류 추천 키워드로 변환
def weather_to_tags(w):
    temp = w["main"].get("temp", 15)
    cond = w["weather"][0].get("main", "")

    tags = []

    if temp <= 0:
        tags += ["한파", "패딩", "코트", "롱패딩", "방한"]
    elif temp <= 5:
        tags += ["매우추움", "두꺼운옷", "패딩", "후리스"]
    elif temp <= 10:
        tags += ["추움", "니트", "맨투맨", "후드"]
    elif temp <= 15:
        tags += ["선선함", "자켓", "가디건", "바람막이"]
    elif temp <= 20:
        tags += ["일교차", "셔츠", "긴팔"]
    else:
        tags += ["더움", "반팔", "린넨", "얇은옷"]


    if cond == "Rain":
        tags += ["우천","비","방수"]
    if cond == "Snow":
        tags += ["눈","따뜻한","추운"]

    return " ".join(list(set(tags)))

# 날짜 및 요일을 기반으로 상황별 추천 키워드 생성
def date_to_tags():
    today = datetime.now()
    m, d = today.month, today.day
    wd = today.weekday()

    tags = []
    if m == 12 and 8 <= d <= 19:
        tags += ["시험기간 데일리룩","도서관","집앞"]
    if m == 12 and d >= 19:
        tags += ["연말","파티룩"]
    if m == 2 and d == 14:
        tags += ["발렌타인 데이트 룩"]

    if wd in [3,4]:  # 목요일 및 금요일
        tags += ["주말 데이트룩", "결혼식"]
    else:


        tags += ["데이트룩", "결혼식", "포멀", "세미포멀", "깔끔한"]


    return " ".join(list(set(tags)))

# 활성 상품 조회 및 성별·선택적 카테고리 필터 적용
def fetch_products(gender_filter, cat_filter=None, limit=300):
    conn = get_conn()
    rows = []

    try:
        with conn.cursor() as cur:
            params = list(gender_filter)
            gf = ",".join(["%s"] * len(gender_filter))

            cat_sql = ""
            if cat_filter:
                cf = ",".join(["%s"] * len(cat_filter))
                cat_sql = f" AND category_id IN ({cf})"
                params.extend(cat_filter)

            sql = f"""
                SELECT product_id,name,price,tags,
                       target_gender,category_id,
                       image_folder,image_filename
                FROM products
                WHERE status='ACTIVE'
                  AND image_folder IS NOT NULL
                  AND image_filename IS NOT NULL
                  AND target_gender IN ({gf})
                  {cat_sql}
                LIMIT %s
            """

            params.append(limit)
            cur.execute(sql, tuple(params))
            rows = list(cur.fetchall())

            for r in rows:
                try:
                    r["tags_list"] = json.loads(r["tags"]) if r["tags"] else []
                except:
                    r["tags_list"] = []
                r["tags_str"] = " ".join(r["tags_list"])
    finally:
        conn.close()

    return rows

# 상품 텍스트 임베딩 생성 및 LRU 캐시 관리
def get_product_embeddings(products):
    texts = [
        f"{p['name']} {p['tags_str']} {p['target_gender']}"
        for p in products
    ]

    # 공유 캐시 접근 중 다른 요청의 동시 변경 방지
    with product_cache_lock:
        # 동일한 상품 텍스트의 중복 임베딩 요청 방지
        unique_texts = list(dict.fromkeys(texts))

        # 캐시 미등록 텍스트만 추출
        missing = [
            text for text in unique_texts
            if text not in product_embedding_cache
        ]

        cache_hits = len(unique_texts) - len(missing)

        # 캐시에 없는 상품 텍스트의 임베딩 일괄 생성
        if missing:
            response = create_embeddings(missing)

            for item in response.data:
                text = missing[item.index]

                product_embedding_cache[text] = np.array(
                    item.embedding
                )

        # 입력 상품 순서에 맞춰 임베딩 벡터 구성
        vectors = []

        # 캐시 접근 순서를 갱신하여 최근 사용 항목 유지
        for text in texts:
            vectors.append(product_embedding_cache[text])
            product_embedding_cache.move_to_end(text)

        # 최대 캐시 크기 초과 시 가장 오래 사용하지 않은 항목 제거
        while len(product_embedding_cache) > CACHE_MAX_SIZE:
            product_embedding_cache.popitem(last=False)

        print(
            f"[Embedding Cache] "
            f"HIT={cache_hits}, "
            f"MISS={len(missing)}, "
            f"TOTAL={len(product_embedding_cache)}"
        )

    return np.array(vectors)

# 임베딩 유사도 기반 상품 필터링 및 추천 순위 결정
def embedding_rank(query, products, threshold, limit, per_cat_limit=None):
    if not products:
        return []

    # 추천 조건을 임베딩 벡터로 변환
    query_embedding = create_embeddings([query])

    qv = np.array(
        query_embedding.data[0].embedding
    ).reshape(1, -1)

    # 캐시를 활용하여 상품 임베딩 벡터 조회
    p_vecs = get_product_embeddings(products)

    # 추천 조건과 상품 벡터 간 코사인 유사도 계산
    sim = cosine_similarity(qv, p_vecs)[0]

    # 유사도 임계값 적용 및 추천 순위에 소량의 무작위 값 반영
    ranked = []
    for idx, item in enumerate(products):
        s = float(sim[idx])
        if s >= threshold:
            noise = random.uniform(0, 0.03)
            ranked.append((s + noise, item))

    # 임계값을 충족하는 상품이 없으면 유사도 상위 상품으로 대체
    if not ranked:
        ranked = [
            (float(sim[idx]), products[idx])
            for idx in range(len(products))
        ]
        ranked.sort(key=lambda x: x[0], reverse=True)
    else:
        ranked.sort(key=lambda x: x[0], reverse=True)

    # 카테고리별 상한 및 전체 추천 수량 적용
    final = []
    cat_count = {}

    for score, item in ranked:
        cid = item["category_id"]

        if per_cat_limit:
            if cat_count.get(cid, 0) >= per_cat_limit:
                continue

        final.append(item)
        cat_count[cid] = cat_count.get(cid, 0) + 1

        if len(final) >= limit:
            break

    return final

# 1. 찜 목록 기반 개인화 추천
def recommend_user_based(user_id, gender_filter, limit):
    wishlist_tags, wishlist_cats = get_wishlist_profile(user_id)

    # 찜 태그가 없으면 기본 데일리룩 키워드 사용
    if not wishlist_tags:
        query = "캐주얼 데일리룩 심플"
        products = fetch_products(gender_filter)
        return embedding_rank(query, products, 0.40, limit)

    # 찜 목록에서 추출한 태그를 추천 조건으로 사용
    query = wishlist_tags

    products = fetch_products(
        gender_filter,
        cat_filter=wishlist_cats,  # 찜 목록에 포함된 카테고리로 조회 범위 제한
        limit = 300
    )

    # 찜 카테고리 수에 따라 카테고리별 추천 상한 설정
    if len(wishlist_cats) == 1:
        per_cat_limit = limit
    else:
        per_cat_limit = max(2, limit // len(wishlist_cats) + 1)

    return embedding_rank(
        query=query,
        products=products,
        threshold = 0.35,
        limit=limit,
        per_cat_limit=per_cat_limit
    )

# 2. 직업 기반 추천
def recommend_work(user, gender_filter, limit):

    # 직업 정보가 없으면 기본 직업 코드 사용

    job = (user.get("job") or "OTHER") if user else "OTHER"

    # 직업 코드별 의류 추천 키워드 정의
    JOB_QUERIES = {
        "STUDENT": "학생 데일리룩 편한 옷 심플 캐주얼 캠퍼스룩",
        "OFFICE": "직장인 오피스룩 포멀 단정 깔끔 세련된 출근룩",
        "PARTTIME": "알바생 활동성 좋은 편한 옷 데일리 캐주얼",
        "UNEMPLOYED": "데일리룩 편한 옷 캐주얼 기본템",
        "OTHER": "트렌디한 데일리룩 캐주얼 심플한 스타일"
    }

    # 사용자 직업에 대응하는 추천 키워드 선택
    query = JOB_QUERIES.get(job, JOB_QUERIES["OTHER"])

    # 성별 조건에 맞는 상품 조회
    products = fetch_products(gender_filter)

    # 임베딩 유사도 기반 상품 추천
    return embedding_rank(query, products, 0.40, limit)


# 3. 실시간 날씨 기반 추천
def recommend_weather(gender_filter, limit):
    w = get_current_weather()
    query = weather_to_tags(w)

    products = fetch_products(gender_filter)
    return embedding_rank(query, products, 0.35, limit)

# 4. 날짜 및 상황 기반 추천
def recommend_date(gender_filter, limit):
    query = date_to_tags()

    products = fetch_products(gender_filter)
    return embedding_rank(query, products, 0.40, limit)

# 5. 전체 최신 리뷰 기반 추천
def recommend_review_based(user_id, gender_filter, limit):
    # 임베딩이 저장된 전체 최신 리뷰 최대 20개 조회
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT embedding
            FROM reviews
            WHERE embedding IS NOT NULL
            ORDER BY review_id DESC
            LIMIT 20
        """)
        rv = cur.fetchall()
    finally:
        conn.close()

    if not rv:
        return []

    rv_vecs = []
    for r in rv:
        try:
            rv_vecs.append(json.loads(r["embedding"]))
        except:
            pass

    if not rv_vecs:
        return []

    # 리뷰 임베딩의 평균 벡터 계산
    rv_vec_mean = np.mean(rv_vecs, axis=0)

    # 사용자 성별 조건에 맞는 상품 조회
    products = fetch_products(gender_filter)
    if not products:
        return []

    # 캐시를 활용하여 상품 임베딩 벡터 조회
    p_vecs = get_product_embeddings(products)

    # 평균 리뷰 벡터를 유사도 계산용 2차원 배열로 변환
    qv = rv_vec_mean.reshape(1, -1)

    # 평균 리뷰 벡터와 상품 벡터 간 코사인 유사도 계산
    sim = cosine_similarity(qv, p_vecs)[0]

    ranked = sorted(
        [(float(sim[i]), products[i]) for i in range(len(products))],
        key=lambda x: x[0],
        reverse=True
    )

    final = []
    TH = 0.05  # 리뷰 기반 추천 유사도 임계값

    # 성별 조건 및 유사도 임계값을 충족하는 상품 우선 선택
    for score, item in ranked:
        if item["target_gender"] not in gender_filter:
            continue  # 성별 조건에 맞지 않는 상품 제외
        if score < TH:
            continue
        final.append(item)
        if len(final) >= limit:
            return final

    # 추천 수량이 부족하면 성별 조건을 충족하는 상위 상품으로 보완
    for score, item in ranked:
        if item["target_gender"] not in gender_filter:
            continue
        if item in final:
            continue
        final.append(item)
        if len(final) >= limit:
            break

    return final

# 추천 모드별 처리 API
@app.post("/api/recommend/new-ai")
def recommend_new_ai(req: NewRequest):

    user = get_user_profile(req.user_id)

    # 사용자 성별 정보에 따른 상품 조회 범위 설정
    gender_filter = ["M","F","W"]
    if user:
        g = (user.get("gender") or "").upper()
        if g == "M":
            gender_filter = ["M"]
        elif g in ["F","W"]:
            gender_filter = ["F","W"]

    # 요청 모드에 대응하는 추천 함수 호출
    if req.mode == "USER_BASED":  # 찜 기반 추천
        return recommend_user_based(req.user_id, gender_filter, req.limit)
    elif req.mode == "WORK":  # 직업 기반 추천
        return recommend_work(user, gender_filter, req.limit)
    elif req.mode == "WEATHER_ONLY":  # 날씨 기반 추천
        return recommend_weather(gender_filter, req.limit)
    elif req.mode == "DATE":  # 상황 기반 추천
        return recommend_date(gender_filter, req.limit)
    elif req.mode == "REVIEW":  # 리뷰 기반 추천
        return recommend_review_based(req.user_id, gender_filter, req.limit)

    else:
        # 기본 모드에서는 트렌드 관련 고정 키워드로 추천
        query = "트렌드 패션 신상 깔끔 인기 코디"
        products = fetch_products(gender_filter)
        return embedding_rank(query, products, 0.35, req.limit)

# 입력받은 기온·기상 상태 기반 상품 추천 API
@app.get("/api/recommend/shopnow")
def recommend_shopnow(
    temp: float = Query(default=15, ge=-100, le=70),
    weather: str = "Clear",
    gender: str = "M",
    limit: int = Query(default=10, ge=1, le=50)
):
    gender = gender.upper()

    if gender == "M":
        gender_filter = ["M"]
    elif gender in ["F", "W"]:
        gender_filter = ["F", "W"]
    else:
        gender_filter = ["M", "F", "W"]

    weather_data = {
        "main": {"temp": temp},
        "weather": [{"main": weather}]
    }

    query = weather_to_tags(weather_data)

    products = fetch_products(gender_filter)

    return embedding_rank(
        query,
        products,
        threshold=0.35,
        limit=limit
    )

# 프론트엔드용 실시간 날씨 조회 API
@app.get("/api/weather/current")
def current_weather():
    data = get_current_weather()

    return {
        "temp": data["main"]["temp"],
        "description": data["weather"][0]["description"],
        "condition": data["weather"][0]["main"]
    }
