# 환경변수 접근
import os

# MySQL 데이터베이스 연동
import pymysql

# JSON 직렬화 및 재시도 대기 시간 제어
import json
import time

# 파일 경로 관리 및 환경변수 로드
from pathlib import Path
from dotenv import load_dotenv

# OpenAI API 연동
from openai import OpenAI


# 현재 스크립트와 동일한 디렉터리의 .env 파일 로드
load_dotenv(Path(__file__).resolve().with_name(".env"))

# 환경변수를 기반으로 OpenAI API 클라이언트 초기화
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

# MySQL 데이터베이스 연결 및 수동 트랜잭션 설정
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

# 여러 리뷰 텍스트의 임베딩 벡터를 일괄 생성
def embed_text_batch(text_list):
    """OpenAI API를 활용한 리뷰 텍스트 배치 임베딩"""

    # 일시적인 API 오류에 대응하기 위해 최대 3회 요청
    for _ in range(3):
        try:
            res = client.embeddings.create(
                model="text-embedding-3-small",
                input=text_list
            )

            # API 응답에서 각 리뷰의 임베딩 벡터 추출
            return [item.embedding for item in res.data]

        except Exception as e:
            print("⚠ OpenAI 오류 → 1초 후 재시도:", e)

            # API 요청 실패 시 1초 대기
            time.sleep(1)

    # 모든 요청 시도가 실패하면 예외 발생
    raise RuntimeError("OpenAI embeddings 3회 실패")

# 기존 리뷰의 임베딩 일괄 생성 및 DB 저장
def main():
    conn = get_db()
    cur = conn.cursor()

    # 중복 생성을 방지하기 위해 임베딩이 없는 리뷰만 조회
    cur.execute("""
        SELECT review_id, body
        FROM reviews
        WHERE embedding IS NULL
    """)
    rows = cur.fetchall()

    # 처리 대상 리뷰가 없으면 작업 종료
    if not rows:
        print("이미 모든 리뷰가 embedding 완료됨.")
        return

    print(f"총 {len(rows)}개의 리뷰 임베딩 시작")

    # API 요청당 최대 20개의 리뷰를 일괄 처리
    BATCH = 20

    for i in range(0, len(rows), BATCH):

        # 배치 단위로 리뷰 데이터를 분할하고 텍스트 추출
        batch = rows[i:i + BATCH]
        texts = [r["body"] for r in batch]

        # OpenAI API를 호출하여 배치 임베딩 생성
        embeddings = embed_text_batch(texts)

        # 각 리뷰 ID에 대응하는 임베딩 벡터 저장
        for r, emb in zip(batch, embeddings):
            rid = r["review_id"]
            sql = "UPDATE reviews SET embedding=%s WHERE review_id=%s"

            # 임베딩 벡터를 JSON 문자열로 직렬화하여 DB에 저장
            cur.execute(sql, (json.dumps(emb), rid))
            print(f"완료 → review_id={rid}")

        # 배치 단위로 트랜잭션을 커밋하여 변경 사항 반영
        conn.commit()
        print(f">>> {i+BATCH} 개 처리 완료")

    # 데이터베이스 연결 종료
    conn.close()
    print("=== 모든 리뷰 embedding 저장 완료 ===")


# 스크립트를 직접 실행할 때만 배치 작업 수행
if __name__ == "__main__":
    main()