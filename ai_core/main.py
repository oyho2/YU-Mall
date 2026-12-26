import os                       #운영체제 기능 사용 (환경변수, 경로, 파일)
import json                     # JSON 형식 데이터 처리
import random                   # 랜덤 값 생성 (추천, 샘플링 등에 사용)
from datetime import datetime   # 날짜/ 시간 처리

import numpy as np              # 벡터/행렬 계산(임베딩 연산 등)에서 핵심
import pymysql                  # MySQL DB와 연동
import requests                 # 외부 API 호출(날씨 API 등)

from dotenv import load_dotenv # .env 파일에서 환경변수 불러오기
from fastapi import FastAPI, HTTPException    # API 서버 프레임워크
from fastapi.middleware.cors import CORSMiddleware #CORS 문제 해결 (React <-> FastAPI 통신 가능)
from openai import OpenAI      # GPT 임베딩 생성하는 OpenAI API 클라이언트
from pydantic import BaseModel # 요청/응답 데이터 구조 정의
from sklearn.metrics.pairwise import cosine_similarity # 벡터 간 유사도 계산 (추천 알고리즘 핵심)
from routes.review_embedding import router as review_embedding_router # 리뷰 -> GPT 임베딩 생성/저장/추천 기능 담당하는 라우터 모듈

from collections import OrderedDict
from threading import Lock

# .env 로드
load_dotenv()

# FastAPI 앱(서버) 객체 생성 -> 엔드포인터(라우터) 등록 후 서버 실행
app = FastAPI()

# React(5173) ↔ FastAPI(8000) 통신 시 발생하는 CORS 문제를 해결하는 설정.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 라우터 등록
app.include_router(review_embedding_router)

# OpenAI 클라이언트 초기화
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

# 상품 임베딩 캐시 설정
EMBEDDING_MODEL = "text-embedding-3-small"
CACHE_MAX_SIZE = 1000

product_embedding_cache = OrderedDict()
product_cache_lock = Lock()

# MySQL 데이터베이스 연결
def get_conn():
    return pymysql.connect(
        host=os.getenv("MYSQL_HOST", "localhost"),
        user=os.getenv("MYSQL_USER", "root"),
        password=os.environ["MYSQL_PASSWORD"],
        database=os.getenv("MYSQL_DB", "shop_ai_demo"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
    )

# 요청 Body
class NewRequest(BaseModel):
    user_id: int
    mode: str = "NEW_GENERAL"
    limit: int = 10

# Helper Functions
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

# 찜 기반 태그 + 카테고리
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


# 실시간 날씨 정보 조회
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

        # 필수 날씨 데이터 확인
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

# 날씨 태그 함수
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

# 상황 태그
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

    if wd in [3,4]:  # 목, 금
        tags += ["주말 데이트룩", "결혼식"]
    else:
        # tags += ["데일리 편한룩"]
        # 그냥 데이트 or 결혼식 룩으로 지정
        tags += ["데이트룩", "결혼식", "포멀", "세미포멀", "깔끔한"]


    return " ".join(list(set(tags)))

# 공통 상품 조회 (성별 + 선택적 카테고리 필터)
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
                LIMIT {limit}
            """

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

# 상품 임베딩 조회 및 캐싱
def get_product_embeddings(products):
    texts = [
        f"{p['name']} {p['tags_str']} {p['target_gender']}"
        for p in products
    ]

    with product_cache_lock:
        # 중복 상품 텍스트 제거
        unique_texts = list(dict.fromkeys(texts))

        # 캐시에 없는 상품만 추출
        missing = [
            text for text in unique_texts
            if text not in product_embedding_cache
        ]

        cache_hits = len(unique_texts) - len(missing)

        # 신규 상품 임베딩 생성
        if missing:
            response = client.embeddings.create(
                model=EMBEDDING_MODEL,
                input=missing
            )

            for item in response.data:
                text = missing[item.index]

                product_embedding_cache[text] = np.array(
                    item.embedding
                )

        # 기존 상품 순서대로 벡터 구성
        vectors = []

        for text in texts:
            vectors.append(product_embedding_cache[text])
            product_embedding_cache.move_to_end(text)

        # 최대 저장 개수 초과 시 오래된 캐시 제거
        while len(product_embedding_cache) > CACHE_MAX_SIZE:
            product_embedding_cache.popitem(last=False)

        print(
            f"[Embedding Cache] "
            f"HIT={cache_hits}, "
            f"MISS={len(missing)}, "
            f"TOTAL={len(product_embedding_cache)}"
        )

    return np.array(vectors)

# 공통 임베딩 + 필터링 + 정렬 함수
def embedding_rank(query, products, threshold, limit, per_cat_limit=None):
    if not products:
        return []

    # 추천 조건 임베딩 생성
    query_embedding = client.embeddings.create(
        model=EMBEDDING_MODEL,
        input=[query]
    )

    qv = np.array(
        query_embedding.data[0].embedding
    ).reshape(1, -1)

    # 상품 임베딩 캐시 활용
    p_vecs = get_product_embeddings(products)

    # 코사인 유사도 계산
    sim = cosine_similarity(qv, p_vecs)[0]

    # 1차: threshold 적용
    ranked = []
    for idx, item in enumerate(products):
        s = float(sim[idx])
        if s >= threshold:
            noise = random.uniform(0, 0.03)
            ranked.append((s + noise, item))

    # 2차: threshold로 다 잘려서 아무것도 없으면, 그냥 유사도 상위부터 limit 만큼 사용
    if not ranked:
        ranked = [
            (float(sim[idx]), products[idx])
            for idx in range(len(products))
        ]
        ranked.sort(key=lambda x: x[0], reverse=True)
    else:
        ranked.sort(key=lambda x: x[0], reverse=True)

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

# 1. 찜 기반 추천 함수
def recommend_user_based(user_id, gender_filter, limit):
    wishlist_tags, wishlist_cats = get_wishlist_profile(user_id)

    # 찜이 없으면 fallback
    if not wishlist_tags:
        query = "캐주얼 데일리룩 심플"
        products = fetch_products(gender_filter)
        return embedding_rank(query, products, 0.40, limit)

    # 찜 기반
    query = wishlist_tags

    products = fetch_products(
        gender_filter,
        cat_filter=wishlist_cats,     # 찜 카테고리만
        limit = 300
    )

    # 찜 카테고리가 1개 → 몰빵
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

# 2. 직업 기반 추천 함수
def recommend_work(user, gender_filter, limit):

    # 유저 직업 없으면 "기타"
    # DB에 저장된 직업 코드 조회
    job = (user.get("job") or "OTHER") if user else "OTHER"

    # 직업 코드별 추천 키워드 정의
    JOB_QUERIES = {
        "STUDENT": "학생 데일리룩 편한 옷 심플 캐주얼 캠퍼스룩",
        "OFFICE": "직장인 오피스룩 포멀 단정 깔끔 세련된 출근룩",
        "PARTTIME": "알바생 활동성 좋은 편한 옷 데일리 캐주얼",
        "UNEMPLOYED": "데일리룩 편한 옷 캐주얼 기본템",
        "OTHER": "트렌디한 데일리룩 캐주얼 심플한 스타일"
    }

    # 직업에 해당하는 추천 키워드 선택
    query = JOB_QUERIES.get(job, JOB_QUERIES["OTHER"])

    # 상품 불러오기
    products = fetch_products(gender_filter)

    # GPT 임베딩 기반 추천
    return embedding_rank(query, products, 0.40, limit)


# 3. 날씨 기반 추천 함수
def recommend_weather(gender_filter, limit):
    w = get_current_weather()
    query = weather_to_tags(w)

    products = fetch_products(gender_filter)
    return embedding_rank(query, products, 0.35, limit)

# 4. 상황 기반 추천 함수
def recommend_date(gender_filter, limit):
    query = date_to_tags()

    products = fetch_products(gender_filter)
    return embedding_rank(query, products, 0.40, limit)

# 5. 리뷰 기반 추천 함수
def recommend_review_based(user_id, gender_filter, limit):
    # 1) 최신 리뷰 20개 embedding 불러오기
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

    # 리뷰 임베딩 평균
    rv_vec_mean = np.mean(rv_vecs, axis=0)

    # 2) 상품을 성별 필터로 무조건 제한 
    products = fetch_products(gender_filter)
    if not products:
        return []
    
    # 상품 임베딩 캐시 활용
    p_vecs = get_product_embeddings(products)

    # 리뷰 평균 임베딩
    qv = rv_vec_mean.reshape(1, -1)

    sim = cosine_similarity(qv, p_vecs)[0]

    ranked = sorted(
        [(float(sim[i]), products[i]) for i in range(len(products))],
        key=lambda x: x[0],
        reverse=True
    )

    final = []
    TH = 0.05   # 낮추기

    # 1차: threshold 기준
    for score, item in ranked:
        if item["target_gender"] not in gender_filter:
            continue   # 여자 옷 차단 핵심
        if score < TH:
            continue
        final.append(item)
        if len(final) >= limit:
            return final

    # 2차: 부족하면 gender만 맞는 상품 상위로 채우기
    for score, item in ranked:
        if item["target_gender"] not in gender_filter:
            continue
        if item in final:
            continue
        final.append(item)
        if len(final) >= limit:
            break

    return final

# 최종 라우터
@app.post("/api/recommend/new-ai")
def recommend_new_ai(req: NewRequest):

    user = get_user_profile(req.user_id)

    # 성별 필터
    gender_filter = ["M","F","W"]
    if user:
        g = (user.get("gender") or "").upper()
        if g == "M":
            gender_filter = ["M"]
        elif g in ["F","W"]:
            gender_filter = ["F","W"]

    # 모드별 추천 처리
    if req.mode == "USER_BASED":                                            # 마이페이지
        return recommend_user_based(req.user_id, gender_filter, req.limit)
    elif req.mode == "WORK":                                                # 직업
        return recommend_work(user, gender_filter, req.limit)
    elif req.mode == "WEATHER_ONLY":                                        # 날씨
        return recommend_weather(gender_filter, req.limit)
    elif req.mode == "DATE":                                                # 상황 -> 데이트
        return recommend_date(gender_filter, req.limit)
    elif req.mode == "REVIEW":                                              # 리뷰
        return recommend_review_based(req.user_id, gender_filter, req.limit)

    else:
        # NEW_GENERAL → 적당한 트렌드 기반
        query = "트렌드 패션 신상 깔끔 인기 코디"
        products = fetch_products(gender_filter)
        return embedding_rank(query, products, 0.35, req.limit)

# 날씨 기반 실시간 상품 추천 API
@app.get("/api/recommend/shopnow")
def recommend_shopnow(
    temp: float = 15,
    weather: str = "Clear",
    gender: str = "M",
    limit: int = 10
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