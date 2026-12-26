from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import pymysql
import os
import json
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()


# MySQL 데이터베이스 연결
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

# 요청 Body 모델
class ReviewEmbeddingReq(BaseModel):
    review_id: int
    body: str

# OpenAI Embedding 클라이언트
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

# 리뷰 Embedding 생성 API
@router.post("/api/reviews/embedding")
def generate_embedding(data: ReviewEmbeddingReq):

    review_id = data.review_id
    body = data.body.strip()

    # body 없음 → 기본 0 vector 저장
    if not body:
        zero_vec = [0.0] * 1536
        save_embedding(review_id, zero_vec)

        return {"msg": "body 없음 → 기본 embedding 저장", "review_id": review_id}

    # OpenAI Embedding 생성 시도
    try:
        emb = client.embeddings.create(
            model="text-embedding-3-small",
            input=body
        )
        vector = emb.data[0].embedding  # 실제 임베딩 벡터

        # 생성한 임베딩 DB 저장
        save_embedding(review_id, vector)

        return {
            "msg": "embedding 생성 성공",
            "review_id": review_id,
            "vector_dim": len(vector)
        }
    
    # 예외 발생 → 0벡터 저장 후 실패 메시지 반환
    except Exception as e:
        print("[Embedding Error msg]", e)

        zero_vec = [0.0] * 1536
        save_embedding(review_id, zero_vec)

        return {
            "msg": "embedding 생성 실패 → 0벡터 저장",
            "review_id": review_id
        }

# 임베딩을 DB에 저장하는 함수 - JSON 문자열로 변환하여 DB에 저장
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
