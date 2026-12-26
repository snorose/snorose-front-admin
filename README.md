# <img src="https://github.com/user-attachments/assets/546a4306-4c36-4717-94e5-1b7d360ffe36" width="40" height="auto"/> 스노로즈 어드민 사이트

스노로즈는 숙명인이 직접 운영하는 숙명인만을 위한 커뮤니티입니다.

<img src="https://github.com/user-attachments/assets/6a5bc684-d05a-488a-ac54-9a656f01fae1" width="200" height="auto"/>

<br>
<br>

## 🚀 프로젝트 목적

스노로즈 운영진이 회원과 콘텐츠를 관리하고, 커뮤니티 운영 업무를 효율적으로 처리할 수 있도록 개발한 관리자 전용 사이트입니다.

회원 관리, 게시글·댓글 모니터링, 포인트 정산, 시험후기 검수, 문의·신고 처리 등 주요 운영 기능을 한곳에서 제공합니다.

<br />

## 🔧 사용 기술

- 코어: `React`, `TypeScript`
- 상태 관리: `TanStack Query`
- UI/스타일링: `tailwind`, `shadcn/ui`
- 빌드 도구: `Vite`
- 패키지 매니저: `npm`
- 배포: `Cloudflare Pages`
- 테스트: `Vitest`, `Testing Library`, `Playwright` (E2E)

<br>

## 💻 로컬 개발 환경 설정

CI와 로컬 개발은 [`.nvmrc`](./.nvmrc)에 지정된 Node.js 버전을 사용합니다. `node -v`로 확인해 버전이 맞으면 바로 개발 서버 실행 단계로 넘어갑니다.

### Node.js 설정

**macOS · Linux · WSL** — [nvm](https://github.com/nvm-sh/nvm#installing-and-updating)을 설치한 뒤 새 터미널에서 저장소 루트로 이동합니다.

```sh
nvm install
nvm use
node -v
```

**Windows PowerShell** — [fnm 설치 및 셸 설정](https://github.com/Schniz/fnm#installation) 후 저장소 루트에서 실행합니다.

```powershell
fnm install
fnm use
node -v
```

### 환경 변수 설정

`.env`가 없다면 저장소 루트에서 [`.env.example`](./.env.example)을 복사합니다.

**macOS · Linux · WSL**

```sh
cp .env.example .env
```

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

복사한 `.env`에 개발용 주소를 채웁니다.

### 개발 서버 실행

```sh
npm ci
npm run dev
```

<br>

## 📦 배포 및 릴리스

- 배포 대상: 운영 환경 (`main`)
- 자동화: 배포 성공 → minor 버전 증가 → 태그·GitHub Release 생성
- 릴리스 노트: 이전 버전 이후 변경 내역 자동 생성
- 운영 가이드: [릴리스 자동화 및 재실행](./docs/release-automation.md)

<br>

## 🧪 테스트 및 검증

- 테스트 도구: `Vitest`, `Testing Library`
- E2E 도구: `Playwright`
- E2E 환경: 실제 dev API·DB를 사용하는 조회·변경 테스트
- 실행 가이드: [E2E 실행 방법 및 기능별 안내](./e2e/README.md)

<br>

## 📂 프로젝트 구조

공통 요소와 비즈니스 도메인을 분리한 구조를 기반으로 설계했습니다.

```text
src/
├── apis/                    # API 호출 함수
├── assets/                  # 정적 자산 (이미지, 로고 등)
├── components/              # 앱 수준 컴포넌트 (ErrorBoundary 등)
├── domains/                 # 도메인별 기능 (components, hooks 등)
│   ├── Alerts/              # 푸시 알림
│   ├── Comments/            # 댓글 관리
│   ├── InquiryReport/       # 문의·신고 관리
│   ├── MemberInfo/          # 회원 관리
│   ├── Points/              # 포인트 관리
│   ├── Posts/               # 게시글 관리
│   └── Reviews/             # 시험후기 관리
├── pages/                   # 페이지 컴포넌트
├── shared/                  # 공유 코드
│   ├── axios/               # Axios 인스턴스 설정
│   ├── components/          # 공통 컴포넌트
│   │   └── ui/              # shadcn/ui 컴포넌트
│   ├── constants/           # 상수 정의
│   ├── contexts/            # React Context
│   ├── hooks/               # 커스텀 훅
│   ├── lib/                 # 라이브러리 유틸 (cn 등)
│   ├── types/               # TypeScript 타입 정의
│   └── utils/               # 유틸리티 함수
└── test/                    # Vitest 공통 설정

e2e/                        # Playwright E2E 테스트
├── features/               # 기능별 조회·변경 테스트
├── setup/                  # 공통 로그인 설정
└── shared/                 # E2E 공통 코드

docs/                       # 개발·리팩터링·QA 문서
```

<br>
