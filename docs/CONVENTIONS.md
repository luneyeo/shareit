# CONVENTIONS

AI 에이전트용 코드·테스트·커밋·브랜치 규칙. 구조와 데이터 흐름은 `docs/ARCHITECTURE.md`, 리뷰 기준의 상세는 `docs/styleguide.md`를 따른다.

## 1. 코드 공통

적용: `src/**/*.{ts,tsx}`

### TypeScript

- `strict: true`를 전제로 쓴다. 타입 오류를 `// @ts-ignore`로 덮지 않는다.
- 다른 슬라이스·레이어는 `@/` 절대 경로로 가져온다. 상대 경로(`./`, `../`)는 같은 컴포넌트 묶음 안에서만 쓴다.
- 객체 모양은 `interface`로 정의한다. 유니온·인터섹션·유틸리티 타입 조합은 `type`으로 쓴다.
- 타입만 가져올 때는 `import type` 또는 `import { type X }`로 쓴다.
- `any`를 쓰지 않는다. 모르는 값은 `unknown`으로 받아 좁힌다.
- 폼 입력은 zod 스키마로 검증하고, 폼 값 타입은 `z.infer`로 스키마에서 파생한다.
- DB 행은 API 함수 안에서 snake_case 행 타입으로 받고, camelCase 도메인 타입으로 바꿔 돌려준다. 화면 코드에 snake_case 필드를 노출하지 않는다.

### 네이밍

| 대상             | 규칙                                                                                | 예                                      |
| ---------------- | ----------------------------------------------------------------------------------- | --------------------------------------- |
| 디렉토리         | kebab-case                                                                          | `product-detail/`                       |
| 컴포넌트 파일    | PascalCase.tsx                                                                      | `ProductCard.tsx`                       |
| 훅·유틸·API 파일 | camelCase.ts                                                                        | `useGroupProducts.ts`, `getMyGroups.ts` |
| 에셋 파일        | kebab-case                                                                          | `ic-heart-filled.svg`                   |
| 페이지 컴포넌트  | PascalCase + `Page`                                                                 | `ProductPage`, `DashboardIndexPage`     |
| 훅               | `use` + camelCase                                                                   | `useToggleProductLike`                  |
| DB 접근 함수     | `use` 없는 동사형                                                                   | `createGroup`, `getProductLiked`        |
| 상수             | UPPER_SNAKE_CASE (`cva` 스타일 상수, `queryKeys`·`toast` 같은 객체 API는 camelCase) | `PRODUCT_MESSAGE`, `PRIVATE_ROUTES`     |
| boolean          | `is`·`has` 등으로 시작                                                              | `isLiked`, `isPrivateRoute`             |
| 이벤트 핸들러    | 정의는 `handle~`, props는 `on~`                                                     | `handleToggleLike`, `onToggleLike`      |

### 함수 선언

- 컴포넌트·훅·API 함수·유틸은 모두 함수 선언문으로 쓴다(`export function useGroupProducts()`, `export async function createGroup()`).
  - 예외: zustand store처럼 함수가 돌려준 값을 담을 때(`export const useAuthStore = create(...)`), 컴포넌트 안의 이벤트 핸들러·콜백(`const handleSubmit = () => {}`)은 화살표 함수로 쓴다.
- `features`·`shared/ui` 컴포넌트는 `export default function`으로 내보낸다.
- `views`의 페이지는 named export(`export function ProductPage()`)로 쓰고, `app`의 `page.tsx`에서 가져와 default로 내보낸다.

### import와 주석

- 같은 모듈을 두 번 import하지 않는다.
- 주석은 한국어로, 코드만 보고는 알 수 없는 **이유**를 쓴다.
- 새로 만드는 컴포넌트·훅·API 함수 위에는 `/** ... */` TSDoc으로 역할과 맥락을 쓴다. 사용법이 바로 보이지 않으면 `@example`을 붙인다.
- 특수 주석은 용도에 맞게 쓴다.

| 태그           | 쓰는 때                               |
| -------------- | ------------------------------------- |
| `// TODO:`     | 나중에 구현할 미완성 작업             |
| `// BUG:`      | 추적 중인 알려진 버그                 |
| `// NOTE:`     | 동료가 알아야 할 설계 제약·특이사항   |
| `// OPTIMIZE:` | 동작은 하지만 개선 여지가 있는 코드   |
| `// INFO:`     | 외부 API 의존, 기획 변경 등 배경 지식 |

### 포맷

- 포맷은 Prettier 설정(`.prettierrc`)을 따른다. 직접 맞추지 말고 `pnpm format`을 실행한다.
- 커밋하면 husky `pre-commit`이 lint-staged로 Prettier와 `eslint --fix`를 돌린다. 훅을 건너뛰지 않는다(`--no-verify` 금지).

## 2. 화면

적용: `src/**/*.tsx`, `src/features/**/hooks/**`

- 기본은 서버 컴포넌트다. 상태·이벤트·브라우저 API·React Query 훅이 필요한 파일에만 `"use client"`를 붙인다.
  - `app`의 `page.tsx`·`layout.tsx`에는 `"use client"`를 붙이지 않는다. 클라이언트 로직은 `views`·`features`로 내린다.
  - Next.js가 클라이언트 컴포넌트를 요구하는 파일(`error.tsx`, `global-error.tsx`)에는 붙인다.
- 서버 데이터는 React Query 훅으로 다룬다. 클라이언트 전역 상태가 꼭 필요할 때만 `shared/store`에 zustand store를 만든다.
- `queryKey`는 `shared/constants/queryKey.ts`의 `queryKeys`에 추가해서 쓴다. 훅·컴포넌트에 배열을 직접 쓰지 않는다.
- 스타일은 Tailwind CSS v4 유틸리티 클래스로만 쓴다. 인라인 `style`과 다른 CSS-in-JS를 쓰지 않는다.
  - 조건부·병합 클래스는 `cn()`(`shared/utils/cn.ts`)을 쓴다.
  - 크기·색 같은 변형(variant)이 있는 컴포넌트는 `cva`로 정의한다.
- 디자인 토큰은 `shared/styles`에서 고른다: 색상 `colors.css`, 타이포 `fonts.css`의 `typo-*`, 겹침 순서 `z-index.css`.
  - 색상은 토큰 클래스(`bg-primary-600`, `text-gray-700`)를 먼저 쓰고, 토큰에 없는 색만 임의 값(`bg-[#0F1B20]`)으로 쓴다.
  - z-index는 숫자를 직접 쓰지 않고 토큰을 쓴다.
- 기본 글자색은 `body`의 `gray-900`이다. 부모가 다른 색으로 덮은 경우가 아니면 `text-gray-900`을 붙이지 않는다.
- 사용자에게 보여 줄 문구는 `features/<feature>/constants/messages.ts`에 상수로 두고 가져다 쓴다. 컴포넌트에 문구를 직접 쓰지 않는다.
- 알림은 `@/shared/ui/feedback`에서 고른다.
  - 일시적인 결과 안내(저장 완료, 요청 실패)는 `toast.success`·`toast.error`·`toast.warning`
  - 화면 안에 계속 보여야 하는 안내는 `Banner`
- 시맨틱 태그와 `h1~h6` 계층을 지킨다. 클릭 요소는 `<button>`이나 링크로 쓰고, 이미지에는 `alt`(장식이면 `alt=""`)를 단다.
- 아이콘·로고는 SVG(`shared/assets`), 투명도가 필요한 이미지는 PNG를 쓴다.
- `shared/ui`에 공통 컴포넌트를 추가하면 같은 폴더에 `*.stories.tsx` 스토리를 함께 만든다.

## 3. 서버와 보안

적용: `src/app/api/**`, `src/proxy.ts`, `src/shared/lib/supabase/**`, `supabase/sql/**`, 환경 변수

- 브라우저에 노출해도 되는 값에만 `NEXT_PUBLIC_`을 붙인다. 토큰·비밀 키에는 붙이지 않는다.
- `.env.local`은 커밋하지 않는다. 새 환경 변수를 추가하면 `.env.example`에 자리표시 값과 설명 주석을 함께 적는다.
- 데이터 접근 권한은 Supabase RLS로 막는다. 화면에서 버튼을 숨기는 것으로 권한 검사를 대신하지 않는다.
- 여러 테이블을 함께 바꾸거나 RLS로 표현하기 어려운 동작은 RPC 함수로 만들고 SQL을 `supabase/sql/`에 둔다.
- `proxy.ts`의 `getClaims()` 호출과 쿠키 설정 사이에 다른 로직을 넣지 않는다. 세션 동기화가 깨질 수 있기 때문이다.
- `console.log`를 남기지 않는다. 로그가 필요하면 `console.error`·`console.warn`만 쓴다.

## 4. 테스트

적용: `**/*.test.{ts,tsx}`, `jest.config.ts`, `jest.setup.ts`

- Jest + React Testing Library(`next/jest`, `jsdom`)만 쓴다. 다른 테스트 러너를 설치하지 않는다.
- 테스트 파일은 대상 옆에 `*.test.ts(x)`로 둔다.
- 다음을 추가하거나 바꾸면 테스트를 함께 쓴다.
  - 순수 유틸 함수
  - 분기·상태 전이가 있는 훅(낙관적 업데이트, 필터 등)
  - zod 스키마
  - 응답에 따라 결과가 갈리는 API 함수
  - 컴포넌트는 핵심 상호작용(입력 → 이동·토스트)만
- 실제 Supabase나 네트워크를 부르지 않는다. `next/navigation`, `@/shared/lib/supabase/client`, `@/shared/api/*` 함수 등은 `jest.mock`으로 대체한다.
- `describe`에는 대상 이름이나 상황을, `it`에는 기대 동작을 한국어 "~한다" 체로 쓴다.
  - 예: `describe("useToggleProductLike")`, `describe("같은 상품에 요청이 겹칠 때")`, `it("prdName이 비면 PRD_NAME 에러를 낸다")`
- 입력만 다른 경우는 `it.each`로 묶는다.
- CI는 테스트를 돌리지 않는다. 코드를 바꿨으면 작업을 마치기 전에 `pnpm test`를 실행한다.

## 5. 커밋과 PR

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
- PR을 올리기 전에 CI와 같은 검사를 로컬에서 통과시킨다: `pnpm lint`, `pnpm format:check`, `pnpm build`, `pnpm exec tsc --noEmit`, `pnpm test`.

## 6. 브랜치

적용: 파일 수정 전, push

- 기본 브랜치는 `dev`다. `dev`에 직접 커밋하지 않는다. 현재 브랜치가 `dev`이면 파일을 고치기 전에 사용자에게 알린다.
- 브랜치 이름은 `종류/#이슈번호`(`feat/#174`)로 쓰고 종류는 소문자다. 종류는 5장의 커밋 종류를 소문자로 쓴다.
- push는 사용자가 요청했을 때만 한다.
