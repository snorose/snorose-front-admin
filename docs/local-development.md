# 로컬 개발 환경 설정

CI와 로컬 개발은 [`.nvmrc`](../.nvmrc)에 지정된 Node.js 버전을 사용합니다. `node -v`로 확인해 버전이 맞으면 바로 개발 서버 실행 단계로 넘어갑니다.

## Node.js 설정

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

## 환경 변수 설정

`.env`가 없다면 저장소 루트에서 [`.env.example`](../.env.example)을 복사합니다.

**macOS · Linux · WSL**

```sh
cp .env.example .env
```

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

복사한 `.env`에 개발용 주소를 채웁니다.

## 개발 서버 실행

```sh
npm ci
npm run dev
```
