# YU Mall

**AI 기반 개인 맞춤형 패션 쇼핑 추천 웹 애플리케이션**

YU Mall은 사용자의 직업, 성별, 관심 상품, 실시간 날씨 및 상품 리뷰를 활용하여 개인 맞춤형 패션 상품을 추천하는 웹 애플리케이션이다.

기존 쇼핑몰의 상품 검색 및 주문 관리 기능에 OpenAI API와 임베딩 기반 추천 알고리즘을 결합하였다.

React, Node.js, FastAPI를 활용하여 사용자 인터페이스, 비즈니스 로직, AI 추천 엔진을 분리하고 MySQL 데이터베이스를 통해 연동하였다.

## 서비스 실행 화면

### 메인 화면

![메인 화면](docs/screenshots/메인화면.png)

### 상품 검색 및 필터링

![상품 탐색](docs/screenshots/Shop_now.png)

### AI 맞춤형 상품 추천

사용자의 찜 목록, 직업, 날씨 및 상황을 기반으로 개인 맞춤형 상품을 추천한다.

![AI 맞춤 추천](docs/screenshots/AI1.png)

![날씨 및 상황 기반 추천](docs/screenshots/AI2.png)

### 남성 및 여성 상품 탐색

![남성 상품](docs/screenshots/Men.png)

![여성 상품](docs/screenshots/Women.png)

### AI 챗봇 및 실시간 채팅

![채팅 선택](docs/screenshots/Chat1.png)

![AI 스타일 챗봇](docs/screenshots/Chat2.png)

![실시간 사용자 채팅](docs/screenshots/Chat3.png)

### 마이페이지

![장바구니](docs/screenshots/MyPage1.png)

![회원 정보 관리](docs/screenshots/MyPage2.png)

> 외부 상품 이미지의 저작권 보호를 위해 해당 이미지 파일을 공개 저장소에서 제외하였다.
> 상품 이미지가 존재하지 않는 경우 공통 대체 이미지(NO IMAGE)를 표시하도록 구현하였다.

## 1. 프로젝트 개요

### 개발 배경

기존 온라인 쇼핑몰은 상품 검색과 카테고리 기반 탐색을 중심으로 구성되어 있다. 그러나 사용자의 직업, 취향, 날씨 및 상황에 적합한 상품을 직접 찾기 위해서는 여러 상품을 비교해야 한다.

이러한 불편을 개선하기 위해 사용자 정보와 실시간 외부 데이터를 활용한 개인 맞춤형 패션 추천 서비스를 개발하였다.

텍스트 임베딩과 코사인 유사도를 활용한 상품 추천 알고리즘을 구현하고, GPT 기반 챗봇을 연동하여 자연어 질문을 통한 상품 추천이 가능하도록 구성하였다.

### 개발 목적

- 사용자 정보 기반 개인 맞춤형 상품 추천
- 실시간 날씨 및 상황을 반영한 패션 추천
- OpenAI 임베딩을 활용한 상품 유사도 분석
- 자연어 기반 AI 챗봇 구현
- 프론트엔드, 백엔드, AI 서버 및 데이터베이스 연동
- 실시간 사용자 간 채팅 구현

## 2. 주요 기능

| 기능 | 설명 |
|---|---|
| 회원 관리 | 회원가입, 로그인, 회원정보 관리 |
| 상품 검색 | 카테고리, 성별, 분위기, 키워드 필터링 |
| 개인 맞춤형 추천 | 사용자 성별 및 찜 상품 기반 추천 |
| 직업 기반 추천 | 학생, 직장인 등 직업별 패션 추천 |
| 날씨 기반 추천 | 실시간 기온 및 기상 상태 기반 추천 |
| 상황별 추천 | 데이트, 결혼식, 시험기간 등 상황별 추천 |
| 리뷰 기반 추천 | 상품 리뷰 임베딩을 활용한 추천 |
| AI 챗봇 | GPT 기반 사용자 의도 분석 및 상품 추천 |
| 실시간 채팅 | Socket.IO 기반 사용자 간 채팅 |
| 장바구니 및 찜 | 상품 추가, 조회 및 삭제 |
| 주문 관리 | 상품 주문 및 주문 내역 조회 |

## 3. 기술 스택

| 구분 | 기술 |
|---|---|
| Frontend | React, JavaScript, Vite, Axios, React Router DOM |
| Backend | Node.js, Express, Socket.IO, bcryptjs |
| AI Server | Python, FastAPI, NumPy, scikit-learn |
| Database | MySQL 8.0 |
| External API | OpenAI API, OpenWeather API |
| AI Model | gpt-4o-mini, text-embedding-3-small |
| Version Control | Git, GitHub |

## 4. 시스템 아키텍처

```mermaid
flowchart TD
    U[사용자] --> F[React Frontend]

    F -->|REST API| B[Node.js Backend]
    F -->|추천 및 날씨 API| A[FastAPI AI Server]
    F <-->|Socket.IO| B

    B -->|회원 및 상품 관리| D[(MySQL)]
    B -->|추천 요청| A
    B -->|의도 분석 및 답변 생성| G[OpenAI API]

    A -->|상품 및 리뷰 조회| D
    A -->|텍스트 임베딩| G
    A -->|실시간 날씨 조회| W[OpenWeather API]
```

### Frontend

- 사용자 인터페이스 구성
- 상품 검색 및 필터링
- 로그인 상태 관리
- AI 추천 결과 표시
- 실시간 채팅 인터페이스 구현

### Node.js Backend

- 회원가입 및 로그인 처리
- 상품 조회 및 상세 정보 제공
- 장바구니, 찜, 주문 및 리뷰 관리
- Socket.IO 기반 실시간 채팅 처리
- GPT 기반 AI 챗봇 및 추천 서버 연동

### FastAPI AI Server

- 사용자 정보 기반 추천 조건 생성
- 상품 및 리뷰 임베딩 처리
- 코사인 유사도 기반 상품 추천
- 상품 임베딩 캐싱
- 실시간 날씨 정보 조회

## 5. AI 추천 알고리즘

### 5-1. 기본 추천 처리 과정

```mermaid
flowchart TD
    A[사용자 정보 및 추천 조건 수집]
    B[추천 키워드 생성]
    C[MySQL 상품 데이터 조회]
    D[텍스트 임베딩 생성 및 캐시 활용]
    E[코사인 유사도 계산]
    F[조건별 필터링 및 정렬]
    G[상위 추천 상품 반환]

    A --> B --> C --> D --> E --> F --> G
```

사용자 정보와 추천 조건을 바탕으로 추천 키워드를 생성하고, 상품명 및 상품 태그 등의 정보를 벡터로 변환한다.

OpenAI의 `text-embedding-3-small` 모델을 사용하며 추천 조건 벡터와 상품 벡터 사이의 코사인 유사도를 계산하여 적합한 상품을 추천한다.

### 5-2. 추천 유형

| 추천 모드 | 추천 방식 |
|---|---|
| NEW_GENERAL | 일반 패션 및 트렌드 키워드 기반 추천 |
| USER_BASED | 사용자가 찜한 상품의 태그 및 카테고리 기반 추천 |
| WORK | 사용자 직업별 패션 키워드 기반 추천 |
| WEATHER_ONLY | 실시간 기온 및 기상 상태 기반 추천 |
| DATE | 날짜 및 요일에 따른 상황별 추천 |
| REVIEW | 최신 리뷰의 평균 임베딩 기반 추천 |

### 5-3. 직업 기반 추천

회원가입, 회원정보 수정, 데이터베이스 및 AI 추천 서버에서 동일한 직업 코드를 사용하여 직업별 추천 조건을 적용한다.

| 직업 코드 | 추천 스타일 |
|---|---|
| STUDENT | 캠퍼스룩, 데일리룩, 캐주얼 |
| OFFICE | 오피스룩, 포멀, 출근룩 |
| PARTTIME | 활동성이 좋은 편안한 스타일 |
| UNEMPLOYED | 데일리룩, 기본 아이템 |
| OTHER | 트렌디하고 심플한 스타일 |

### 5-4. 리뷰 기반 추천

1. 전체 사용자 리뷰 중 임베딩이 저장된 최신 리뷰를 최대 20개 조회한다.
2. NumPy를 활용하여 리뷰 임베딩의 평균 벡터를 계산한다.
3. 상품 임베딩과 리뷰 평균 벡터 간의 코사인 유사도를 계산한다.
4. 사용자 성별 조건과 유사도를 기반으로 상품을 추천한다.

### 5-5. 날씨 기반 추천

날씨 정보는 OpenWeather API를 통해 조회하며
환경변수에 설정된 도시를 기준으로 추천 조건을 생성한다.
기본 조회 지역은 대구이다.

현재 기온 및 기상 상태에 따라 패딩, 코트, 니트,
반팔 등의 추천 키워드를 생성한다.

생성된 키워드와 상품 임베딩 간의 코사인 유사도를
계산하여 날씨에 적합한 상품을 추천한다.

### 5-6. 코사인 유사도

코사인 유사도는 두 벡터 사이의 방향 유사성을 계산하는 방식이다.

```text
similarity(A, B) = (A · B) / (||A|| × ||B||)

A : 추천 조건 또는 리뷰 평균 벡터
B : 상품 임베딩 벡터
```

유사도가 높은 상품을 우선적으로 정렬하여 추천 결과를 구성한다.

본 프로젝트의 추천 방식은 별도의 자체 AI 모델을 학습시키는 방식이 아니라, OpenAI의 사전 학습된 임베딩 모델과 코사인 유사도 및 조건별 필터링을 결합한 방식이다.

일반 임베딩 기반 추천에서는 일정 기준값 이상의 유사도를
가진 상품에 작은 무작위 값을 추가하여 추천 결과에 다양성을 부여한다.

기준값을 충족하는 상품이 없는 경우 유사도가 높은 상품을
우선 반환하며 추천 유형에 따라 카테고리별 상품 수를 제한한다.

## 6. AI 챗봇

GPT 기반 패션 도우미를 구현하여 사용자의 자연어 질문을 분석하고 추천 엔진과 연동하였다.

```mermaid
flowchart TD
    A[사용자 메시지 입력] --> B[GPT 사용자 의도 분석]
    B --> C{응답 유형}
    C -->|일반 대화| D[자연어 답변]
    C -->|상품 추천| E[추천 모드 선택]
    E --> F[FastAPI 추천 엔진 호출]
    F --> G[추천 상품 조회]
    G --> H[GPT 추천 설명 생성]
    H --> I[최종 답변 반환]
    D --> I
```

### 주요 처리 과정

- GPT를 활용한 일반 대화 및 추천 요청 분류
- JSON Schema 기반 구조화된 응답 처리
- 추천 유형에 따른 FastAPI 호출
- 추천 상품 정보 및 추천 이유 제공

GPT가 상품을 직접 생성하는 것이 아니라 실제 데이터베이스에 등록된 상품을 추천 엔진에서 조회하고, 해당 결과를 바탕으로 자연어 답변을 생성하도록 구성하였다.

## 7. 성능 및 안정성 개선

### 7-1. 상품 임베딩 캐싱

- OrderedDict 기반 메모리 캐시 구현
- 최대 1,000개 상품 텍스트 임베딩 저장
- 캐시에 존재하지 않는 상품에 대한 배치 임베딩 요청
- 캐시 최대 크기를 초과할 경우 오래된 항목 제거
- Lock을 활용한 캐시 접근 동기화

상품 임베딩을 반복적으로 생성하지 않고 기존 벡터를 재사용하여 불필요한 OpenAI API 호출을 줄이도록 구현하였다.

### 7-2. 프론트엔드 요청 최적화

- Map 기반 진행 중인 API 요청 관리
- 동일한 동시 요청에 대한 기존 Promise 재사용
- 상품 검색 및 필터링에 useMemo 활용
- 필터 변경 시 페이지네이션 초기화
- 컴포넌트 종료 이후 불필요한 상태 업데이트 방지

중복 API 요청과 불필요한 연산을 줄이도록 구성하였다.

### 7-3. 서버 안정성

- 허용된 프론트엔드 출처에 대한 백엔드 CORS 설정
- JSON 요청 본문 크기 제한
- 존재하지 않는 API에 대한 404 응답 처리
- 공통 서버 오류 처리 미들웨어
- 실시간 채팅 닉네임 및 메시지 길이 검증

## 8. 프로젝트 구조

```text
AI_Shop_project/
├── ai_core/
│   ├── routes/
│   │   └── review_embedding.py
│   ├── utils/
│   │   └── similarity.py
│   ├── main.py
│   ├── generate_review_embeddings.py
│   ├── requirements.txt
│   └── .env.example
│
├── backend/
│   ├── controllers/
│   ├── routes/
│   │   ├── auth.js
│   │   ├── productRoutes.js
│   │   ├── recommendRoutes.js
│   │   ├── cartRoutes.js
│   │   ├── wishlistRoutes.js
│   │   ├── chatRoutes.js
│   │   ├── reviewRoutes.js
│   │   └── orderRoutes.js
│   ├── worker/
│   ├── db.js
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   │   └── images/
│   │       └── no-image.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── App.css
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── docs/
│   └── screenshots/
│
├── schema.sql
├── seed.sql
├── .gitignore
└── README.md
```

주요 기능과 관련된 파일을 중심으로 정리한 프로젝트 구조이다.

## 9. 데이터베이스 구조

MySQL을 기반으로 공개 저장소의 시연 환경에 필요한 8개의 테이블을 구성하였다.

| 테이블 | 역할 |
|---|---|
| users | 회원 및 개인화 추천용 사용자 정보 |
| addresses | 사용자 배송지 정보 |
| categories | 상품 카테고리 |
| products | 상품명, 가격, 태그, 이미지 경로 및 임베딩 |
| cart | 장바구니 정보 |
| wishlist | 사용자 관심 상품 |
| orders | 주문 정보 |
| reviews | 상품 리뷰 및 리뷰 임베딩 |

### 데이터베이스 초기화 파일

| 파일 | 설명 |
|---|---|
| schema.sql | 데이터베이스 테이블 및 외래키 구조 |
| seed.sql | 상품 및 시연용 가상 데이터 |

### 시연용 데이터 구성

| 데이터 | 수량 |
|---|---:|
| 카테고리 | 6 |
| 상품 | 398 |
| 가상 회원 | 2 |
| 가상 배송지 | 2 |
| 가상 리뷰 | 6 |
| 찜 상품 | 6 |
| 장바구니 | 0 |
| 주문 | 0 |

실제 회원정보, 배송지 및 주문 정보는 공개 저장소에서 제외하였다.

기존에 설계한 `recommendations` 테이블은 현재 추천 기능에서 사용하지 않으므로 공개용 초기화 파일에서 제외하였다.

별도의 테스트 데이터베이스에서 `schema.sql` 및 `seed.sql`의 복원 검증을 완료하였다.

## 10. 실행 방법

### 10-1. 사전 준비

- Node.js 22.12 이상 권장
- Python 3.14
- MySQL 8.0
- OpenAI API Key
- OpenWeather API Key

### 10-2. 데이터베이스 설정

프로젝트 최상위 디렉터리에서 MySQL에 접속한다.

```powershell
mysql -u root -p --default-character-set=utf8mb4
```

MySQL 명령어가 인식되지 않는 경우 MySQL 설치 경로의 `mysql.exe`를 직접 실행한다.

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p --default-character-set=utf8mb4
```

MySQL에서 신규 데이터베이스를 생성하고 초기화 파일을 순서대로 실행한다.

```sql
CREATE DATABASE shop_ai_demo CHARACTER SET utf8mb4;
USE shop_ai_demo;
SOURCE schema.sql;
SOURCE seed.sql;
```

> `schema.sql`과 `seed.sql`은 신규 데이터베이스에서 각각 한 번만 실행한다. 기존 데이터가 존재하는 데이터베이스에는 적용하지 않는다.

#### 시연용 계정

| 구분 | 남성 회원 | 여성 회원 |
|---|---|---|
| 이메일 | demo1@example.com | demo2@example.com |
| 비밀번호 | Demo1234! | Demo1234! |
| 직업 | 학생 | 직장인 |

시연용 계정에는 가상의 찜 상품과 리뷰 데이터가 포함되어 있다. 해당 계정은 로컬 시연 전용이다.

### 10-3. 환경변수 설정

`backend/.env.example`과 `ai_core/.env.example`을 참고하여 각 디렉터리에 `.env` 파일을 생성한다.

MySQL 접속 정보와 외부 API Key를 설정한다.

### 10-4. Node.js 서버 실행

```powershell
cd backend
npm install
npm start
```

서버 주소: `http://localhost:5000`

### 10-5. FastAPI 서버 실행

Windows PowerShell 기준으로 다음 명령을 실행한다.

```powershell
cd ai_core
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

서버 주소: `http://localhost:8000`

#### AI 기능 실행 조건 및 리뷰 임베딩 초기화

AI 추천 및 챗봇 기능을 사용하려면 유효한 OpenAI API Key가 필요하며, 실시간 날씨 조회에는 OpenWeather API Key가 필요하다.

초기 시연용 리뷰의 임베딩은 NULL 상태이다. 리뷰 기반 추천을 사용하려면 환경변수 및 Python 의존성 설정을 완료한 후, 가상환경이 활성화된 `ai_core/` 디렉터리의 별도 터미널에서 다음 명령을 실행한다.

```powershell
python generate_review_embeddings.py
```

실행 전 `.env`의 데이터베이스 접속 대상이 시연용 DB인지 확인한다. 임베딩 생성 및 AI 기능 이용 시 OpenAI API 사용 비용이 발생할 수 있다.

### 10-6. React 프론트엔드 실행

```powershell
cd frontend
npm install
npm run dev
```

접속 주소: `http://localhost:5173`

각 실행 명령은 프로젝트 최상위 디렉터리에서 시작하며 서버별로 별도의 터미널을 사용한다.

### 10-7. 프론트엔드 빌드

```powershell
cd frontend
npm run build
```

빌드 결과는 `frontend/dist/` 디렉터리에 생성된다.

## 11. 보안 및 형상 관리

- API Key와 데이터베이스 접속 정보의 환경변수 관리
- bcrypt 기반 비밀번호 해싱
- 주요 SQL 쿼리의 파라미터 바인딩
- 환경변수 예시 파일 제공
- 실제 개인정보를 제외한 데이터베이스 스키마 및 시연용 초기 데이터 제공
- 민감한 파일 및 개발 환경의 Git 추적 제외
- Python 및 Node.js 의존성 관리

외부 상품 이미지와 실제 개인정보를 공개 저장소에서 제외하고 소스 코드, 데이터베이스 스키마, 시연용 초기 데이터 및 환경변수 예시 파일을 중심으로 관리하였다.

## 12. 개발 과정 및 기술적 고려 사항

| 고려 사항 | 구현 방법 |
|---|---|
| 개인화 추천 | 직업, 성별, 관심 상품 및 상황별 추천 조건 적용 |
| 상품 유사도 분석 | OpenAI 텍스트 임베딩 및 코사인 유사도 활용 |
| 반복적인 API 호출 | 상품 임베딩 캐싱 및 배치 요청 |
| 프론트엔드 중복 요청 | Map 기반 요청 관리 및 Promise 재사용 |
| AI 챗봇과 상품 추천 연동 | GPT 의도 분석과 FastAPI 추천 엔진 결합 |
| 실시간 통신 | Socket.IO 기반 사용자 간 채팅 |
| 데이터 관리 | MySQL 관계형 데이터베이스 활용 |
| 민감한 정보 관리 | 환경변수 설정 및 Git 추적 제외 |
| 외부 이미지 관리 | 상품 이미지 파일을 로컬 환경에서 별도로 관리하고 누락 시 공통 대체 이미지 사용 |

## 13. 한계 및 향후 개선 방향

본 프로젝트는 학습 및 로컬 시연을 목적으로 개발하였으며 실제 결제 시스템은 포함하지 않는다.

운영 환경에 적용하기 위해 다음 사항을 개선할 필요가 있다.

- 서버 측 사용자 인증 및 접근 권한 검증 강화
- 주문 가격 및 수량의 서버 측 검증
- 트랜잭션 기반 주문 처리
- AI API 요청량 제어 및 비용 관리
- 추천 알고리즘의 정량적 성능 평가
- 사용자 행동 데이터를 활용한 추천 정확도 개선
- 이용 권한이 확보된 상품 이미지 적용
- 운영 환경에 적합한 배포 및 보안 설정

## 14. 프로젝트를 통해 학습한 기술

- React 기반 사용자 인터페이스 및 상태 관리
- Node.js와 FastAPI 기반 REST API 설계 및 연동
- 관계형 데이터베이스 설계 및 SQL 활용
- OpenAI API 기반 텍스트 임베딩 및 자연어 처리
- 코사인 유사도 기반 추천 알고리즘 구현
- 캐싱을 통한 중복 API 호출 감소
- Socket.IO 기반 실시간 통신