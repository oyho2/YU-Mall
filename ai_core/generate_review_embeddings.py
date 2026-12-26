import os
import pymysql
import json
import time
from pathlib import Path
from dotenv import load_dotenv
from openai import OpenAI

# 환경변수 로드
load_dotenv(Path(__file__).resolve().with_name(".env"))

# OpenAI 클라이언트 초기화
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])


# MySQL 데이터베이스 연결
def get_db():
    return pymysql.connect(
        host=os.getenv("MYSQL_HOST", "localhost"),
        user=os.getenv("MYSQL_USER", "root"),
        password=os.environ["MYSQL_PASSWORD"],
        db=os.getenv("MYSQL_DB", "shop_ai_demo"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=False,
    )

# 리뷰 임베딩 생성 함수
def embed_text_batch(text_list):
    """OpenAI 배치 임베딩 (여러 리뷰 한 번에)"""
    for _ in range(3):  # 최대 3번 재시도
        try:
            res = client.embeddings.create(
                model="text-embedding-3-small",
                input=text_list
            )
            return [item.embedding for item in res.data]

        except Exception as e:
            print("⚠ OpenAI 오류 → 1초 후 재시도:", e)
            time.sleep(1)

    raise RuntimeError("OpenAI embeddings 3회 실패")

# 메인 처리
def main():
    conn = get_db()
    cur = conn.cursor()

    # embedding = NULL 리뷰만 가져오기
    cur.execute("""
        SELECT review_id, body
        FROM reviews
        WHERE embedding IS NULL
    """)
    rows = cur.fetchall()

    if not rows:
        print("이미 모든 리뷰가 embedding 완료됨.")
        return

    print(f"총 {len(rows)}개의 리뷰 임베딩 시작")

    BATCH = 20  # 한번에 20개씩 처리

    for i in range(0, len(rows), BATCH):
        batch = rows[i:i+BATCH]
        texts = [r["body"] for r in batch]

        # 2) OpenAI 요청
        embeddings = embed_text_batch(texts)

        # 3) DB 업데이트
        for r, emb in zip(batch, embeddings):
            rid = r["review_id"]
            sql = "UPDATE reviews SET embedding=%s WHERE review_id=%s"
            cur.execute(sql, (json.dumps(emb), rid))
            print(f"완료 → review_id={rid}")

        conn.commit()
        print(f">>> {i+BATCH} 개 처리 완료")

    conn.close()
    print("=== 모든 리뷰 embedding 저장 완료 ===")


# 실행
if __name__ == "__main__":
    main()
