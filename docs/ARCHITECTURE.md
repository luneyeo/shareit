# ARCHITECTURE

AI 에이전트용 구조·데이터·인증·기술 스택 규칙. 어떤 장을 읽을지는 `AGENTS.md`를 따른다.

## 1. 폴더 구조

적용: 파일 추가·이동·이름 변경

```
src/
├─ app/        # Next.js 라우트, API 라우트(api/auth), error·not-found, robots·sitemap
├─ views/      # FSD pages 레이어: features·shared를 페이지 단위로 조립
├─ features/   # 도메인별 화면·훅 (auth, dashboard, landing, mypage)
├─ shared/     # 도메인 공통 코드 (api, ui, hooks, lib, store, providers, constants, utils, styles, assets, mock)
├─ proxy.ts    # Next.js 미들웨어(proxy). 세션 갱신과 보호 경로 리다이렉트
└─ instrumentation*.ts  # Sentry 초기화
supabase/sql/  # RLS 정책, RPC 함수, 트리거, 뷰 SQL
```

- 경량 FSD(Lite FSD)를 따른다. 레이어 순서는 `app` → `views` → `features` → `shared`이고, **자기보다 아래 레이어만** import한다.
- FSD의 pages 레이어는 Next.js의 `src/pages`(Pages Router)와 겹치지 않도록 `views`라고 부른다.
- `shared`는 `features`·`views`·`app`을 import하지 않는다.
- `app`의 `page.tsx`는 `views`의 페이지를 내보내기만 하고, `metadata`나 서버 프리페치(§3)처럼 Next.js 라우트에서만 할 수 있는 일만 직접 한다.
  - 레이아웃은 라우트 그룹마다 공통 화면 요소(탭바, 데모 하단 CTA)와 Provider를 조립한다. 페이지마다 같은 요소를 반복해 넣지 않기 위해서다.
- feature 안은 `ui`, `hooks`, `constants`, `types` 폴더로 나눈다. 하위 화면이 크면 `features/<feature>/<sub>/`(예: `dashboard/product-detail`)로 한 단계 더 나눈다.
- 다른 feature의 코드를 import하지 않는다. 두 feature 이상에서 쓸 코드가 생기면 `shared`로 내린다.
  - 도메인 UI·React Query 훅·문구도 마찬가지다.
  - 원래 feature 코드에 많이 기대는 코드는 옮기지 말고 `views`에서 조립해 넘긴다. 의존 코드까지 `shared`로 끌려 내려가지 않게 하기 위해서다.
- barrel(`index.ts`)은 함께 쓰는 컴포넌트 묶음(`shared/ui/dropdown`, `shared/ui/feedback` 등)과 아이콘(`shared/assets/icons`)에만 둔다. barrel이 있는 폴더는 barrel을 통해 import하고, 없는 폴더는 파일을 바로 import한다.
- SVG 아이콘을 추가할 때는 `shared/assets/icons`에 kebab-case로 두고 `index.ts`에 export를 추가한다. SVGR로 컴포넌트처럼 import한다.

### 어디에 둘지 고르기

1. Supabase를 직접 부르는 함수 → `shared/api/<도메인>/`
2. 그 함수를 감싸는 React Query 훅 → `features/<feature>/hooks/`
3. 한 도메인 화면에서만 쓰는 UI·상수 → `features/<feature>/`
4. 도메인을 모르는 공통 UI·훅·유틸, 두 feature 이상에서 쓰는 도메인 UI·훅·문구 → `shared/ui`, `shared/hooks`, `shared/utils`, `shared/constants`
5. 라우트 파라미터를 읽고 feature를 조립하는 페이지 → `views/`
6. URL, `metadata`, 서버 프리페치 → `app/`

## 2. 라우팅

적용: `src/app/**`, `src/proxy.ts`, `src/shared/lib/supabase/proxy.ts`

새 페이지는 아래 기준으로 라우트 그룹을 고른다.

| 이런 페이지면                                      | 라우트 그룹          | 레이아웃이 해 주는 일                          |
| -------------------------------------------------- | -------------------- | ---------------------------------------------- |
| 누구나 보는 소개 페이지                            | `(public)/(landing)` | 검색 노출(`index: true`), 정적 생성            |
| 로그인 화면                                        | `(public)/(auth)`    | 로그인 상태면 `proxy.ts`가 `/dashboard`로 보냄 |
| 로그인 필요 + 하단 탭바                            | `(private)/(tab)`    | 세션 조회, `TabBarFooter`                      |
| 로그인 필요 + 탭바 없이 저장·뒤로가기 등 액션 위주 | `(private)/(action)` | 세션 조회. 액션 푸터는 페이지가 직접 그림      |
| 로그인 없이 체험                                   | `demo`               | 하단 "로그인하여 시작하기" CTA                 |

- URL의 `dashboardId`는 그룹 id다.
- 루트 `layout.tsx`에서는 `cookies()` 같은 요청 시점 API를 쓰지 않는다. 쓰면 모든 페이지가 동적 렌더링되어 랜딩·데모를 정적으로 생성할 수 없다. 세션 조회는 `(private)/layout.tsx`에서만 한다.
- 루트 레이아웃의 모바일 프레임(`max-w-120`, `transform-gpu`, 내부 스크롤)은 바꾸지 않는다. `fixed` 요소는 뷰포트가 아니라 이 프레임 기준으로 붙는다.
  - 하단 고정 요소를 추가하면 콘텐츠가 가려지지 않도록 레이아웃에 그 높이만큼 `pb`(+ `safe-area-inset-bottom`)를 준다.
- 로그인이 필요한 새 최상위 경로를 만들면 `shared/lib/supabase/proxy.ts`의 `PRIVATE_ROUTES`에 추가한다. 라우트 그룹 이름은 URL에 없어서 실제 경로로 판별하기 때문이다.
- `proxy.ts`에서 리다이렉트할 때는 갱신된 세션 쿠키를 리다이렉트 응답에 복사한다. 복사하지 않으면 갱신된 쿠키가 브라우저에 전달되지 않는다.
- 기본 검색 노출은 막혀 있다(`robots: index: false`). 검색에 노출할 페이지만 레이아웃·페이지 `metadata`에서 연다.

## 3. 데이터 계층

적용: `src/shared/api/**`, `src/features/**/hooks`, `src/shared/hooks`, `src/shared/constants/queryKey.ts`, 조회·변경 코드

- Supabase를 직접 부르는 함수는 `shared/api/<도메인>/`에 둔다. 맞는 도메인 폴더가 없으면 새로 만든다. 이름은 `use` 없이 동사형(`createGroup`, `getMyGroups`)으로 짓는다.
- 이 함수를 감싸는 React Query 훅은 `features/<feature>/hooks/`에 두고 `use*`로 짓는다(`useCreateGroup`). 두 feature 이상에서 쓰는 훅은 `shared/hooks/`에 둔다(§1). 컴포넌트에서 API 함수를 직접 부르지 않고 훅을 거친다.
- 새 조회·변경에는 `shared/constants/queryKey.ts`의 `queryKeys`에 도메인별 키를 먼저 추가한다. 훅·컴포넌트에 키 배열을 직접 쓰지 않는다.
  - 응답이 사용자마다 다르면 키에 `userId`를 넣는다.
  - 서버 프리페치와 키를 맞춰야 해서 `userId`를 넣을 수 없으면, 계정이 바뀔 때 `AuthCacheCleaner`가 캐시를 비우는 것에 맡긴다(§4).
  - 변경 후에는 관련 키를 `invalidateQueries`한다. 도메인 전체를 무효화할 때는 `queryKeys.<도메인>.all`을 쓴다.
- API 함수 안에서 snake_case 행 타입을 camelCase 도메인 타입으로 바꿔 돌려준다. 도메인 타입은 `shared/api/<도메인>/types.ts`에 둔다.
- API 함수는 실패하면 Supabase `error`를 그대로 `throw`한다. 사용자 안내는 화면에서 `features/<feature>/constants/messages.ts`의 문구로 `toast`를 띄운다.
- Supabase 클라이언트는 실행 위치에 맞게 고른다.
  - 클라이언트 컴포넌트·브라우저: `shared/lib/supabase/client.ts`
  - 서버 컴포넌트·라우트 핸들러: `shared/lib/supabase/server.ts`
  - 서버와 클라이언트 양쪽에서 쓸 조회 함수는 `SupabaseClient`를 인자로 받게 만든다.
- 첫 화면에 본문이 바로 보여야 하는 페이지(LCP 대상)는 `page.tsx`에서 클라이언트 훅과 같은 `queryKey`로 `prefetchQuery`한 뒤 `HydrationBoundary`로 캐시를 넘긴다. `QueryClient`는 `shared/utils/queryClient.ts`의 `getQueryClient()`로 얻는다.
- 끝이 정해지지 않은 목록은 커서 기반 무한 스크롤(`useInfiniteQuery` + `nextCursor`)로 만든다. 참고: `docs/troubleshooting/cursor-pagination.md`.
- 누르자마자 결과가 보여야 하는 토글은 낙관적 업데이트로 만들고, 실패하면 이전 상태로 되돌린다. 참고: `docs/troubleshooting/like-optimistic-update.md`.

## 4. 인증

적용: `src/app/api/auth/route.ts`, `src/shared/api/auth/**`, `src/shared/providers/**`, `src/shared/store/authStore.ts`, `src/features/auth/**`

- 로그인은 Supabase Auth의 카카오 OAuth로 한다.
- 로그인 직후에 할 일(프로필 저장, 초대 코드로 그룹 입장 등)은 OAuth 콜백 `GET /api/auth`에 넣는다. 콜백의 순서는 다음과 같다.
  1. `code`를 세션으로 바꾼다(`exchangeCodeForSession`). 실패하면 `/auth?error=auth`로 보낸다.
  2. 카카오 정보를 `users` 테이블에 upsert한다.
  3. `invite`가 있으면 그룹에 넣고 그 그룹 대시보드로 보낸다. 실패해도 로그인은 유지하고, 쿼리 파라미터(`joinError`)로 이유를 넘겨 화면에서 안내한다.
- 세션의 원본은 Supabase 쿠키다. `authStore`(zustand)는 그 상태를 비추는 캐시다.
  - 화면에서 로그인 사용자는 `useAuthStore`로 읽는다. 컴포넌트에서 `onAuthStateChange`를 따로 구독하지 않는다.
  - 서버에서 세션이 필요하면 `shared/lib/supabase/server.ts`로 읽는다. 공개 페이지(랜딩·데모)는 서버에서 세션을 읽지 않는다. 정적 생성이 깨지기 때문이다.
  - 계정이 바뀔 때 비워야 하는 캐시는 `AuthCacheCleaner`(루트 레이아웃)가 처리한다. 계정별 데이터를 새로 저장하면 이 정리 흐름에 들어가는지 확인한다.

## 5. DB와 권한

적용: `supabase/sql/**`, `src/shared/api/**`

- 테이블 스키마는 README에 링크된 위키의 테이블 정의서를 원본으로 본다. 컬럼을 추측하지 말고 정의서나 `shared/api`의 행 타입을 확인한다.
- 권한은 화면이 아니라 **RLS**로 막는다. 기본 원칙은 "그룹 멤버만 그룹과 상품을 보고, 자기 것만 고치거나 지운다"이다.
  - 테이블이나 정책을 바꾸면 `supabase/sql/<테이블>_policy.sql`에 SQL을 남긴다.
- 여러 테이블을 함께 바꿔야 하거나 RLS로 표현하기 어려운 동작은 RPC 함수로 만들고 `supabase/sql/<함수명>.sql`에 둔다(예: `create_group_with_owner`, `join_group_by_code`).
  - RPC 안에서 사용자를 `auth.uid()`로 정하면, 세션이 생긴 뒤 같은 클라이언트로 불러야 한다. 참고: `docs/troubleshooting/group-join-code-rls.md`.
- 개수(멤버 수, 상품 수)는 트리거로 맞춘다. 화면이나 API 함수에서 직접 세지 않는다.
- 다른 테이블 정보를 붙여 읽어야 하면 뷰를 만든다(예: 추천인 닉네임을 붙인 `products_with_recommender`).
- 이미지는 Storage 공개 버킷에 올리고 `next/image`로 렌더한다. 허용 호스트는 `next.config.ts`가 `NEXT_PUBLIC_SUPABASE_URL`에서 만들므로 직접 추가하지 않는다.

## 6. 데모 페이지

적용: `src/app/demo/**`, `src/views/demo/**`, `src/shared/mock/demoData.ts`

- 로그인 없이 서비스를 체험하는 화면이다. Supabase를 부르지 않고 `shared/mock/demoData.ts`의 고정 데이터만 쓴다.
- 데모 데이터는 실제 도메인 타입을 따른다. 실제 화면 컴포넌트를 그대로 재사용하기 위해서다.
- 데모 화면은 실제 feature UI를 재사용하고, 조회·저장·수정 메뉴만 뺀다. 데모용 UI를 따로 만들지 않는다.
  - 실제 UI가 데이터를 직접 조회하면 데모에서 쓸 수 없으므로, 재사용할 UI는 데이터를 props로 받게 만든다.
  - 실제 feature UI나 도메인 타입을 바꾸면 데모 페이지도 함께 확인한다.
- 정적으로 생성한다. `useSearchParams`를 쓰는 본문은 `Suspense`로 감싸고, fallback에 기본 화면을 넣어 정적 HTML이 비지 않게 한다.

## 7. 기술 스택

적용: `package.json`, 패키지·도구 추가나 교체

| 영역              | 선택                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| 프레임워크        | Next.js 16 (App Router)                                                                                              |
| UI                | React 19                                                                                                             |
| 언어              | TypeScript 5 (`strict`), 경로 별칭 `@/`                                                                              |
| 스타일            | Tailwind CSS v4. 디자인 토큰은 `shared/styles`(`colors.css`, `fonts.css`, `z-index.css`)                             |
| 백엔드            | Supabase (Auth, Postgres + RLS, Storage). `@supabase/ssr`로 쿠키 세션                                                |
| 서버 상태         | TanStack Query                                                                                                       |
| 클라이언트 상태   | React state + 커스텀 훅. 여러 화면이 공유해야 할 때만 zustand store(`shared/store`)                                  |
| 폼·검증           | react-hook-form + zod (`@hookform/resolvers`)                                                                        |
| 토스트            | 자체 구현 (`shared/store/toastStore.ts` + `shared/ui/feedback`의 `toast`·`Toaster`)                                  |
| 캐러셀·애니메이션 | embla-carousel, react-lottie-player                                                                                  |
| 이미지            | `heic2any`로 HEIC를 변환해 업로드                                                                                    |
| 테스트            | Jest + React Testing Library (`jest-environment-jsdom`). 배경은 `docs/troubleshooting/test-runner-jest-vs-vitest.md` |
| 컴포넌트 문서     | Storybook                                                                                                            |
| 린트·포맷         | ESLint(`eslint-config-next`) + Prettier, husky + lint-staged로 커밋 전 실행                                          |
| 에러 모니터링     | Sentry (`@sentry/nextjs`). 배포 환경에서만 동작                                                                      |
| 방문 통계         | Vercel Web Analytics (`@vercel/analytics`)                                                                           |
| 패키지 매니저     | pnpm                                                                                                                 |
| 배포              | Vercel                                                                                                               |

- 위 표에 있는 도구로 해결할 수 있으면 새 패키지를 들이지 않는다.
- 토스트 라이브러리를 따로 들이지 않고 `@/shared/ui/feedback`의 `toast`를 쓴다.
  - 토스트는 한 번에 하나만 보인다. 새 토스트가 오면 이전 토스트를 내보낸 뒤 새 토스트를 들여보낸다.
  - 토스트 id는 다시 쓰지 않는다. 같은 문구여도 렌더와 타이머가 다시 시작되게 하기 위해서다.
  - 전환 시간을 바꾸면 `toastStore`의 `TRANSITION_MS`와 `Toaster`의 `duration-*` 클래스를 함께 바꾼다.
