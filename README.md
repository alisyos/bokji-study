# 복지사 1급 스터디

사회복지사 1급 5개년 기출(1,000문항)과 예상문제, 오답노트·복습 기능을 제공하는 학습 사이트입니다.
Next.js 16 + Auth.js(이메일/비밀번호) + Drizzle ORM + Neon Postgres로 구성되어 Vercel에 배포합니다.

- 로그인한 사용자만 이용할 수 있고, 공개 가입은 없습니다(관리자가 계정 생성).
- 풀이 기록·메모·저장한 문제·체크리스트·마지막 풀이 위치가 계정(DB)에 저장되어 어느 기기에서나 이어집니다.
- 이전 정적 사이트를 쓰던 브라우저로 로그인하면 남아 있던 기록을 계정으로 가져올지 묻습니다.
- 관리자 메뉴: 문제 추가·수정·삭제(비활성화)·복구·영구 삭제, 이미지 업로드, 핵심 주제 관리, 사용자 관리.

## 폴더 구조

| 경로 | 내용 |
|---|---|
| `src/app/(app)/` | 로그인 후 화면(대시보드, 문제 은행, 풀이, 오답노트 등)과 `admin/` 관리자 화면 |
| `src/app/login/` | 로그인 화면 |
| `src/app/actions/` | 서버 액션(학습 기록 저장, 관리자 기능, 로그인) |
| `src/components/views/` | 기존 `app.js` 화면을 옮긴 학습 화면 컴포넌트 |
| `src/lib/study.ts` | 진도·오답·검색 집계 로직(기존 `app.js`와 동일) |
| `src/db/schema.ts` | DB 스키마, `drizzle/`은 마이그레이션 SQL |
| `scripts/seed.ts` | `legacy/`의 기존 문제 데이터를 DB에 넣고 첫 관리자를 만드는 스크립트 |
| `legacy/` | 이전 정적 사이트 원본(시드 입력용, 앱에는 포함되지 않음) |
| `public/original/` | 시험지 원본 이미지 |

## 로컬 실행

DB 서버를 따로 설치하지 않아도 됩니다. `DATABASE_URL`이 비어 있으면 프로젝트 안의 `.pglite/` 폴더에 내장 Postgres(PGlite)를 만들어 씁니다.

```bash
npm install
cp .env.example .env.local      # AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD 입력 (AUTH_SECRET은 `npx auth secret`)
npm run db:migrate
npm run db:seed
npm run dev                     # http://localhost:3000 → ADMIN_EMAIL / ADMIN_PASSWORD 로 로그인
```

- PGlite는 한 프로세스만 열 수 있으니 `db:migrate`·`db:seed`는 개발 서버를 끈 상태에서 실행하세요.
- 로컬에서 올린 이미지는 `public/uploads/`에 저장됩니다(배포 환경에서는 Vercel Blob 사용).
- WSL에서 `/mnt/` 아래(Windows 드라이브)에 프로젝트가 있으면 새 파일을 개발 서버가 감지하지 못할 수 있습니다. 이때는 개발 서버를 다시 시작하세요.

## Vercel 배포

1. **GitHub에 올리기**: 이 폴더를 Git 저장소로 만들어 GitHub에 푸시합니다. (`.env.local`, `.pglite/`는 `.gitignore`로 제외됨)
2. **Vercel 프로젝트 만들기**: Vercel 대시보드 → *Add New → Project* → 저장소 Import (Framework: Next.js 자동 인식).
3. **DB 연결**: 프로젝트 → *Storage* → *Neon (Postgres)* 생성 후 프로젝트에 연결 → `DATABASE_URL`이 자동으로 등록됩니다.
4. **이미지 저장소 연결**: *Storage* → *Blob* 생성 후 연결 → `BLOB_READ_WRITE_TOKEN` 자동 등록.
5. **환경변수 추가** (*Settings → Environment Variables*):
   - `AUTH_SECRET` — `npx auth secret`으로 만든 값
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` — 첫 관리자 계정
6. **DB 초기화** (내 PC에서 한 번):
   ```bash
   npx vercel link
   npx vercel env pull .env.local   # Neon DATABASE_URL 등을 받아옴
   npm run db:migrate
   npm run db:seed
   ```
7. **재배포** 후 사이트에 관리자 계정으로 로그인 → *사용자 관리*에서 학습자 계정을 만듭니다.

스키마를 바꿨다면 `npm run db:generate`로 마이그레이션을 만들고 `npm run db:migrate`로 적용합니다.
`npm run db:seed -- --force`는 기존 문항을 원본 값으로 되돌립니다(관리자 수정 내용이 덮어써지므로 주의).

## 출처

기출문제: 한국산업인력공단 Q-Net · 공공누리 제1유형(출처 표시)
