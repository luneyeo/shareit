# DEVELOPMENT

AI 에이전트용 명령어·환경 변수·커밋·PR·브랜치 규칙. 어떤 장을 읽을지는 `AGENTS.md`를 따른다.

## 1. 명령어

적용: `package.json`의 `scripts`, 실행·검사

```bash
pnpm dev                 # 개발 서버 (http://localhost:3000)
pnpm build               # 프로덕션 빌드
pnpm lint                # ESLint
pnpm exec tsc --noEmit   # 타입 검사
pnpm test                # Jest
pnpm test:watch          # Jest 감시 모드
pnpm format              # Prettier로 고치기
pnpm format:check        # Prettier 검사만
pnpm storybook           # Storybook (http://localhost:6006)
```

- 패키지 매니저는 pnpm만 쓴다. npm·yarn으로 설치하지 않고, `pnpm-lock.yaml`을 직접 고치지 않는다.
- 코드를 바꾼 뒤에는 작업을 마치기 전에 아래 순서로 확인한다. CI와 같은 검사이고, 테스트는 CI가 돌리지 않으므로 직접 실행한다.
  1. `pnpm lint`
  2. `pnpm format:check` (실패하면 `pnpm format`)
  3. `pnpm build`
  4. `pnpm exec tsc --noEmit` — `next build`가 만드는 `next-env.d.ts`(이미지 모듈 선언)에 의존하므로 빌드 뒤에 돌린다
  5. `pnpm test`
- 문서(`*.md`)만 바꿨으면 `pnpm format:check`만 확인한다.
- 화면을 바꿨으면 `pnpm dev`로 띄워 모바일 폭에서 직접 확인한다. `shared/ui` 컴포넌트는 Storybook에서도 확인한다.
- `dev` 대상 PR에서는 CI(lint, format:check, build, tsc)와 Lighthouse CI가 돌고 결과를 PR 댓글로 남긴다. 실패하면 댓글의 항목부터 고친다.

## 2. 환경 변수

적용: `.env.example`, `.env.local`, `next.config.ts`, `src/instrumentation*.ts`, 환경 변수를 읽는 코드

```bash
NEXT_PUBLIC_SUPABASE_URL=       # Supabase 프로젝트 URL (필수)
NEXT_PUBLIC_SUPABASE_ANON_KEY=  # Supabase anon key (필수)

SENTRY_DSN=          # 에러 모니터링. 비어 있으면 Sentry 없이 동작
SENTRY_ORG=          # 소스맵 업로드용. CI·빌드 환경에만 둔다
SENTRY_PROJECT=
SENTRY_AUTH_TOKEN=
```

- 로컬에서는 `.env.example`을 복사해 `.env.local`을 만든다. `.env.local`은 커밋하지 않는다.
- Supabase 두 값이 없으면 앱이 동작하지 않는다. 값이 필요한데 없으면 추측하지 말고 사용자에게 요청한다.
  - 빌드만 확인할 때는 CI처럼 형식만 맞는 더미 값을 넣어도 된다(`https://example.supabase.co`).
- Sentry 값은 없어도 앱이 동작해야 한다. Sentry는 프로덕션 배포(`VERCEL_ENV === "production"`)에서만 켜지고, 소스맵 업로드는 값이 없으면 건너뛴다.
- `NEXT_PUBLIC_VERCEL_*`, `VERCEL_ENV`는 Vercel이 넣어 주는 값이다. `.env`에 직접 적지 않는다. 사이트 URL이 필요하면 `shared/constants/site.ts`의 `getSiteUrl()`을 쓴다.
- 새 환경 변수를 추가할 때
  1. 브라우저에서 읽어야 하는 값에만 `NEXT_PUBLIC_`을 붙인다. 토큰·비밀 키에는 붙이지 않는다.
  2. `.env.example`에 자리표시 값과 설명 주석을 함께 적는다.
  3. 값이 없을 때 앱이 어떻게 동작해야 하는지 정하고, 없어도 되는 값이면 없을 때 기능만 꺼지게 만든다.
  4. Vercel 환경 변수 등록이 필요하면 사용자에게 알린다.
- 보안 규칙은 `docs/CONVENTIONS.md` 3장을 따른다.

## 3. 커밋과 PR

적용: 커밋, PR 제목·본문

- 사용자가 요청했을 때만 커밋한다. 커밋 요청은 push 요청이 아니다.
- 커밋 하나에 목적 하나만 담는다.
- 커밋 메시지는 `종류: 한국어 설명`으로 쓴다. 종류는 첫 글자만 대문자로 쓰고, 설명은 무엇이 달라졌는지 간결하게 쓴다.

| 종류       | 쓰는 때                      | 예                                                                        |
| ---------- | ---------------------------- | ------------------------------------------------------------------------- |
| `Feat`     | 기능 추가·변경               | `Feat: 마이페이지 좋아요한 상품 목록 페이지 추가`                         |
| `Fix`      | 버그 수정                    | `Fix: 계정 전환 후 이전 계정의 좋아요 요청이 캐시를 덮어쓰지 않도록 수정` |
| `Refactor` | 동작은 그대로, 구조만 개선   | `Refactor: 상품 폼 유효성 에러 메시지 상수 분리`                          |
| `Style`    | 화면 스타일(CSS·클래스) 수정 | `Style: 스크롤바 숨김 및 버튼 커서 포인터 전역 적용`                      |
| `Test`     | 테스트만 추가·수정           | `Test: 날짜 포맷 함수 테스트 코드 작성`                                   |
| `Docs`     | 문서만 수정                  | `Docs: 리드미 테이블 정의서 url 수정`                                     |
| `Chore`    | 패키지, 설정, CI 등 나머지   | `Chore: Jest 환경 세팅`                                                   |
| `Remove`   | 파일·코드 삭제               | `Remove: 불필요한 파일 삭제`                                              |
| `Rename`   | 파일·컴포넌트 이름 변경      | `Rename: Footer → FooterBase로 이름 변경`                                 |

- PR은 `dev`로 보낸다. 제목은 `[종류/#이슈번호] 내용`으로 쓰고 종류는 첫 글자만 대문자다(`[Feat/#174] 상품 좋아요 기능 추가`).
- squash merge되어 PR 제목이 `dev`의 커밋 메시지가 되므로, 제목만 읽어도 변경 내용을 알 수 있게 쓴다.
- PR 본문은 `.github/PULL_REQUEST_TEMPLATE.md`를 읽고 그 형식대로 채운다.
- PR을 올리기 전에 1장의 확인 순서를 모두 통과시킨다.

## 4. 브랜치

적용: 파일 수정 전, push

- 기본 브랜치는 `dev`다. `dev`에 직접 커밋하지 않는다. 현재 브랜치가 `dev`이면 파일을 고치기 전에 사용자에게 알린다.
- 브랜치 이름은 `종류/#이슈번호`(`feat/#174`)로 쓰고 종류는 소문자다. 종류는 3장의 커밋 종류를 소문자로 쓴다.
- push는 사용자가 요청했을 때만 한다.
