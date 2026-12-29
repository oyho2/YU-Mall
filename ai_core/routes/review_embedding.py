# FastAPI 라우터 및 요청 데이터 검증
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

# MySQL 데이터베이스 연결
import pymysql

# 환경변수 접근 및 JSON 데이터 처리
import os
import json

# OpenAI API 연동
from openai import OpenAI

#  환경변수 로드
from dotenv import load_dotenv

load_dotenv()

# 리뷰 임베딩 API 라우터 초기화
router = APIRouter()

# 환경변수를 기반으로 MySQL 데이터베이스 연결
def get_db():
    return pymysql.connect(
        host=os.getenv("MYSQL_HOST", "localhost"),
        user=os.getenv("MYSQL_USER", "root"),
        password=os.environ["MYSQL_PASSWORD"],
        database=os.getenv("MYSQL_DB", "shop_ai_demo"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=True
    )

# 리뷰 임베딩 생성 요청 모델
class ReviewEmbeddingReq(BaseModel):
    review_id: int
    body: str

# OpenAI Embedding 클라이언트
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

# 리뷰 텍스트를 임베딩 벡터로 변환하는 API
@router.post("/api/reviews/embedding")
def generate_embedding(data: ReviewEmbeddingReq):

    review_id = data.review_id
    body = data.body.strip()

     # 리뷰 내용이 없으면 벡터 차원 유지를 위해 1536차원 영벡터 저장
    if not body:
        zero_vec = [0.0] * 1536
        save_embedding(review_id, zero_vec)

        return {"msg": "body 없음 → 기본 embedding 저장", "review_id": review_id}

    try:
        # OpenAI 임베딩 모델을 사용하여 리뷰 텍스트를 수치 벡터로 변환
        emb = client.embeddings.create(
            model="text-embedding-3-small",
            input=body
        )
        vector = emb.data[0].embedding  # 실제 임베딩 벡터

        # 생성된 임베딩 벡터를 해당 리뷰에 저장
        save_embedding(review_id, vector)

        return {
            "msg": "embedding 생성 성공",
            "review_id": review_id,
            "vector_dim": len(vector)
        }
    
    # 임베딩 생성 실패 시 대체 데이터로 영벡터 저장
    except Exception as e:
        print("[Embedding Error msg]", e)

        zero_vec = [0.0] * 1536
        save_embedding(review_id, zero_vec)

        return {
            "msg": "embedding 생성 실패 → 0벡터 저장",
            "review_id": review_id
        }
        
# 임베딩 벡터를 JSON 문자열로 직렬화하여 DB에 저장
def save_embedding(review_id, vector):
    conn = get_db()
    cur = conn.cursor()

    sql = """
        UPDATE reviews
        SET embedding = %s
        WHERE review_id = %s
    """
    cur.execute(sql, (json.dumps(vector), review_id))
    conn.close()
