# YU Mall - AI 기반 패션 쇼핑 추천 웹

## 1. 프로젝트 소개

사용자의 직업, 성별, 관심 상품, 실시간 날씨 및 상품 리뷰를 활용하여 개인 맞춤형 패션 상품을 추천하는 웹 서비스입니다.
기존 쇼핑몰의 상품 검색 및 주문 관리 기능에 OpenAI API와 임베딩 기반 추천 알고리즘을 결합하여 사용자에게 적합한 상품을 제공하도록 설계하였습니다.
React, Node.js, FastAPI를 활용하여 사용자 인터페이스, 비즈니스 로직, AI 추천 엔진을 분리하고 MySQL 데이터베이스를 통해 연동하였습니다.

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
| 장바구니 및 찜 | 관심 상품 추가, 조회 및 삭제 |
| 주문 관리 | 상품 주문 및 주문 내역 조회 |

## 3. 기술 스택

| 구분 | 기술 |
|---|---|
| Frontend | React, JavaScript, Vite, Axios, React Router DOM |
| Backend | Node.js, Express, Socket.IO, bcryptjs |
| AI Server | Python, FastAPI, NumPy, Scikit-learn |
| Database | MySQL 8.0 |
| External API | OpenAI API, OpenWeather API |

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
- 실시간 채팅 인터페이스

### Node.js Backend

- 회원가입 및 로그인
- 상품 조회 및 상세정보 제공
- 장바구니, 찜, 주문, 리뷰 관리
- Socket.IO 기반 실시간 채팅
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
    B[추천에 사용할 키워드 생성]
    C[MySQL 상품 데이터 조회]
    D[텍스트 임베딩 생성 및 캐시 활용]
    E[코사인 유사도 계산]
    F[조건별 필터링 및 정렬]
    G[상위 추천 상품 반환]

    A --> B --> C --> D --> E --> F --> G
```

사용자 정보와 추천 조건을 바탕으로 추천 키워드를 생성하고, 상품명 및 상품 태그 등의 정보를 벡터로 변환합니다.

OpenAI의 `text-embedding-3-small` 모델을 사용하며 추천 조건과 상품 벡터 사이의 코사인 유사도를 계산하여 적합한 상품을 추천합니다.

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

회원가입, 회원정보 수정, 데이터베이스 및 AI 추천 서버에서 동일한 직업 코드를 사용하여 직업별 추천 조건을 적용합니다.

| 직업 코드 | 추천 스타일 |
|---|---|
| STUDENT | 캠퍼스룩, 데일리룩, 캐주얼 |
| OFFICE | 오피스룩, 포멀, 출근룩 |
| PARTTIME | 활동성이 좋은 편안한 스타일 |
| UNEMPLOYED | 데일리룩, 기본 아이템 |
| OTHER | 트렌디하고 심플한 스타일 |

### 5-4. 리뷰 기반 추천

1. MySQL에서 임베딩이 저장된 최신 리뷰 최대 20개를 조회합니다.
2. NumPy를 활용하여 리뷰 임베딩의 평균 벡터를 계산합니다.
3. 상품 임베딩과 리뷰 평균 벡터 간의 코사인 유사도를 계산합니다.
4. 사용자 성별 조건과 유사도를 기반으로 상품을 추천합니다.

## 6. AI 챗봇

GPT 기반 패션 도우미를 구현하여 사용자의 자연어 질문을 분석하고 추천 엔진과 연동합니다.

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

- GPT를 활용한 일반 대화 및 추천 요청 분류
- JSON Schema 기반 응답 형식 검증
- 추천 유형에 따른 FastAPI 호출
- 추천 상품 정보 및 추천 이유 제공

## 7. 성능 및 안정성 개선

### 상품 임베딩 캐싱

- OrderedDict 기반 메모리 캐시 구현
- 최대 1,000개 상품 텍스트 임베딩 저장
- 캐시에 존재하지 않는 상품에 대한 배치 임베딩 요청
- 캐시 최대 크기 초과 시 오래된 항목 제거
- Lock을 활용한 캐시 접근 동기화

상품 임베딩을 반복적으로 생성하지 않고 기존 벡터를 재사용하여 불필요한 OpenAI API 호출을 줄이도록 개선하였습니다.

### 프론트엔드 요청 최적화

- Map 기반 진행 중인 API 요청 관리
- 동일한 동시 요청에 대한 기존 Promise 재사용
- 상품 검색 및 필터링에 useMemo 활용
- 필터 변경 시 페이지네이션 초기화
- 컴포넌트 종료 이후 불필요한 상태 업데이트 방지

### 서버 안정성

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
│   ├── schema.sql
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
│
├── frontend/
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
├── .gitignore
└── README.md
```

주요 파일을 중심으로 정리한 프로젝트 구조입니다.

## 9. 데이터베이스 구조

MySQL을 기반으로 총 9개의 테이블을 구성하였습니다.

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
| recommendations | 추천 이력 저장용 테이블 |

데이터베이스 스키마는 `backend/schema.sql`에서 확인할 수 있습니다.

실제 회원정보, 주문 정보 등 데이터베이스에 저장된 개인 데이터는 공개하지 않습니다.

`recommendations` 테이블은 추천 이력 저장을 위한 구조로 설계되었으며, 현재 추천 결과의 영속적인 저장 기능은 포함하지 않습니다.

## 10. 실행 방법

### 10-1. 사전 준비

- Node.js 22.12 이상 권장
- Python 3.14
- MySQL 8.0
- OpenAI API Key
- OpenWeather API Key

### 10-2. 데이터베이스 설정

MySQL에서 새로운 `shop_ai_demo` 데이터베이스를 생성하고 `backend/schema.sql`을 적용합니다.

스키마에는 실제 상품 데이터 및 리뷰 데이터가 포함되어 있지 않으므로 전체 기능을 시연하려면 별도의 시연용 데이터가 필요합니다.

주의: schema.sql에는 기존 테이블 삭제 구문이 포함되어 있으므로 데이터가 존재하는 데이터베이스에 적용하면 안 됩니다.

### 10-3. 환경변수 설정

`backend/.env.example`과 `ai_core/.env.example`을 참고하여 각 디렉터리에 `.env` 파일을 생성합니다.

MySQL 접속 정보와 외부 API Key를 설정합니다.

### 10-4. Node.js 서버 실행

```powershell
cd backend
npm install
npm start
```

서버 주소: http://localhost:5000

### 10-5. FastAPI 서버 실행

Windows PowerShell 기준:

```powershell
cd ai_core
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

서버 주소: http://localhost:8000

### 10-6. React 프론트엔드 실행

```powershell
cd frontend
npm install
npm run dev
```

접속 주소: http://localhost:5173

각 실행 명령은 프로젝트 최상위 디렉터리에서 시작하며, 서버별로 별도의 터미널을 사용합니다.

## 11. 보안 및 형상 관리

- API Key와 데이터베이스 접속 정보의 환경변수 관리
- bcrypt 기반 비밀번호 해싱
- 주요 SQL 쿼리의 파라미터 바인딩
- 환경변수 예시 파일 제공
- 실제 개인정보를 제외한 데이터베이스 스키마 제공
- 민감한 파일 및 개발 환경의 Git 추적 제외
- Python 및 Node.js 의존성 관리

## 12. 향후 개선 사항

본 프로젝트는 학습 및 로컬 시연을 목적으로 개발되었으며 실제 결제 시스템은 포함하지 않습니다.

운영 환경 적용을 위해 다음 사항을 추가적으로 개선할 수 있습니다.

- 서버 측 사용자 인증 및 접근 권한 검증
- 주문 가격 및 수량의 서버 측 검증
- 트랜잭션 기반 주문 처리
- AI API 요청량 제어 및 비용 관리
- 운영 환경에 적합한 배포 및 보안 설정

## 13. 프로젝트를 통해 학습한 기술

- React 기반 사용자 인터페이스 및 상태 관리
- Node.js와 FastAPI 기반 REST API 설계 및 연동
- 관계형 데이터베이스 설계 및 SQL 활용
- OpenAI API 기반 텍스트 임베딩 및 자연어 처리
- 코사인 유사도 기반 추천 알고리즘 구현
- 캐싱을 통한 중복 API 호출 감소
- Socket.IO 및 WebSocket 기반 실시간 통신
- 환경변수, 의존성 및 Git을 활용한 프로젝트 관리