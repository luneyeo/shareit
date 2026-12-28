# DESIGN

AI 에이전트용 디자인 규칙. 어떤 장을 읽을지는 `AGENTS.md`를 따른다.

## 1. 콘셉트와 색상

적용: `src/**/*.tsx`, `src/shared/styles/colors.css`

- 콘셉트: 가까운 사람끼리 좋은 물건을 나누는 **작고 따뜻한 공간**. 흰 바탕에 여백을 넉넉히 두고, 상품 이미지가 주인공이 되게 한다.
- 강조색은 주황(`primary`) 한 가지만 쓴다. 나머지는 흰색과 `gray` 단계로 구분한다.
- 색상 값은 `src/shared/styles/colors.css`의 `@theme`이 원본이다. 컴포넌트에서는 토큰 클래스로 쓰고, 토큰에 없는 색이 꼭 필요할 때만 임의 값(`bg-[#...]`)을 쓴다. 같은 임의 값을 두 번 이상 쓰게 되면 토큰으로 추가한다.

| 토큰                        | 용도                                                        |
| --------------------------- | ----------------------------------------------------------- |
| `white` (`bg-background`)   | 페이지·카드 배경                                            |
| `gray-50`·`gray-100`        | 옅은 면(입력 영역, 섹션 배경, 비활성 탭)                    |
| `gray-200`·`gray-300`       | 테두리, 구분선, 비활성 버튼 배경                            |
| `gray-400`                  | placeholder, 비활성                                         |
| `gray-500`·`gray-600`       | 날짜·개수 같은 짧은 메타 정보                               |
| `gray-700`·`gray-800`       | 설명 문구, 덜 강조된 본문                                   |
| `gray-900`                  | 본문 기본색 (`body`에 지정되어 있으므로 따로 붙이지 않는다) |
| `primary-600`               | 메인 버튼, 선택 상태, 강조 텍스트                           |
| `primary-700`               | `primary-600` 버튼의 hover·active                           |
| `primary-100`·`primary-200` | 강조 영역의 옅은 배경, 칩 배경                              |
| `error`                     | 에러 문구, 에러 테두리, 위험한 동작(삭제) 버튼              |
| `kakao`                     | 카카오 로그인 버튼 전용                                     |

## 2. 타이포그래피와 형태

적용: `src/**/*.tsx`, `src/shared/styles/fonts.css`

- 폰트: **Pretendard Variable** (`global.css`에서 불러옴). 다른 폰트를 추가하지 않는다.
- 글자는 `fonts.css`의 `typo-<크기>-<굵기>` 유틸리티로 쓴다(`typo-16-medium`). `text-sm`, `font-bold`를 따로 조합하지 않는다.
  - 크기: 12, 13, 14, 16, 18, 20, 24, 32 / 굵기: `medium`, `semibold`, `bold`
  - 본문 `typo-16-medium`, 보조·메타 `typo-14-medium`, 작은 라벨 `typo-12-medium`·`typo-13-medium`
  - 섹션 제목 `typo-18-bold`, 페이지·다이얼로그 제목 `typo-20-bold`·`typo-24-bold`
- 모서리
  - 버튼, 칩, 태그, 아바타: `rounded-full`
  - 카드, 바텀시트, 큰 영역: `rounded-2xl`
  - 입력창, 작은 박스: `rounded-xl`
- 그림자는 쓰지 않는 것이 기본이다. 떠 있는 요소(카드, 토스트, 플로팅 버튼)에만 옅게 쓴다.
- 간격은 Tailwind 기본 4px 스케일을 쓴다. 화면 좌우 여백은 `px-5`(20px)를 기본으로 한다.
- 하단 고정 요소가 있는 화면은 `env(safe-area-inset-bottom)`까지 포함해 여백을 준다.
- 겹침 순서는 `z-index.css`의 토큰(`dropdown` < `header` < `footer` < `overlay` < `toast`)만 쓰고, `z-10` 같은 숫자를 직접 쓰지 않는다.
- 이미지 포맷: 아이콘·로고는 SVG(`shared/assets`), 투명도가 필요한 이미지는 PNG를 쓴다. 큰 이미지는 압축해서 넣는다.

## 3. 컴포넌트 고르기

적용: `src/app/**/*.tsx`, `src/views/**/*.tsx`, `src/features/**/ui/**`

새 UI를 만들기 전에 `shared/ui`에 있는 컴포넌트로 만들 수 있는지 먼저 확인한다.

| 필요한 것         | 쓰는 것                                                                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 버튼              | `Button` (`theme`: `primary`·`secondary`·`danger`, `size`: `lg`·`md`·`sm`, 비동기면 `loading`)                                            |
| 입력              | `Input`, `Textarea`. react-hook-form 폼에서는 `FormInput`·`FormTextarea`(`Field`, `Label`, `FieldError` 포함)                             |
| 확인·입력 받기    | `OverlayPortal` 안에 `ConfirmDialog`·`InputDialog`                                                                                        |
| 더보기 메뉴       | `ActionSheet` (바텀시트) 또는 `Dropdown`                                                                                                  |
| 결과 알림         | `toast`                                                                                                                                   |
| 화면 안 고정 안내 | `Banner`                                                                                                                                  |
| 빈 목록·에러 화면 | `EmptyState` (`type`: `group`·`product`·`error`·`notice`)                                                                                 |
| 로딩              | 목록·상세는 `Skeleton`, 전체 화면을 막는 처리는 `LoadingOverlay`, 페이지 이동 대기는 `LinkLoadingOverlay`, 버튼 안은 `Button`의 `loading` |
| 상단 바           | `PageHeader`, 뒤로가기가 필요하면 `BackHeader`                                                                                            |
| 하단 바           | 탭 화면은 `TabBarFooter`, 액션 화면은 `ActionFooter`                                                                                      |

- 비슷한 UI가 두 번 이상 필요해지면 `shared/ui`로 만든다. `shared/ui`에 컴포넌트를 추가하면 같은 폴더에 `*.stories.tsx` 스토리를 함께 만든다.

## 4. 화면 규칙

적용: `src/app/**/*.tsx`, `src/views/**/*.tsx`, `src/features/**/ui/**`

- 모바일 화면(최대 480px)만 대상으로 만든다. 데스크톱에서도 같은 폭으로 가운데에 보이므로 넓은 화면용 레이아웃을 따로 만들지 않는다.
- 데이터를 불러오는 화면은 로딩·에러·빈 상태를 모두 만든다.
  - 로딩: 실제 레이아웃과 같은 모양의 스켈레톤을 보여 준다. `useDelayedLoading`으로 감싸 200ms 안에 끝나는 로딩에는 스켈레톤을 띄우지 않는다.
  - 에러: `EmptyState type="error"`에 "다시 시도"(`refetch`)를 둔다.
  - 빈 상태: 다음에 할 일(그룹 만들기·입장, 상품 등록)을 버튼으로 바로 둔다.
- 저장·삭제처럼 결과가 있는 동작은 끝나면 `toast`로 알린다. 성공은 `toast.success`, 실패는 `toast.error`.
- 되돌릴 수 없는 동작(삭제, 그룹 나가기)은 `ConfirmDialog`로 한 번 더 묻고, 확인 버튼은 `danger` 테마로 둔다.
- 요청 중에는 버튼에 `loading`을 걸어 중복 제출을 막는다.
- 누르자마자 결과가 보여야 하는 동작(좋아요)은 화면을 먼저 바꾸고, 실패하면 되돌리면서 토스트로 알린다.
- 이미지는 `next/image`로 렌더하고, 이미지가 없으면 `ImagePlaceholder`를 보여 준다.

## 5. 문구

적용: 사용자에게 보이는 모든 문구

- 친근한 존댓말("~해요")을 쓰고, 부탁은 "~해 주세요"로 쓴다.
- 성공은 한 일을 과거형으로 짧게 쓴다("상품을 등록했어요.", "그룹에서 나갔어요.").
- 실패는 무엇이 안 됐는지 먼저 쓰고 이어서 할 수 있는 일을 쓴다("상품 등록에 실패했어요. 다시 시도해 주세요.").
- 사용자가 고칠 수 있는 실패는 고칠 것을 알려 준다("입장 코드를 다시 확인해 주세요.").
- 확인 다이얼로그는 질문으로 쓰고, 되돌릴 수 없거나 함께 사라지는 것이 있으면 설명에 적는다("그룹 내 모든 정보도 함께 삭제됩니다.").
- 에러 코드, HTTP 상태, DB 용어 같은 기술 용어는 보여 주지 않는다.
- 버튼은 누르면 일어날 일을 짧게 쓴다("삭제", "취소", "다시 시도", "로그인하여 시작하기").
- 서비스 안에서 쓰는 이름을 통일한다: 공유 공간은 "그룹", 그룹 화면은 "대시보드", 들어가는 데 쓰는 값은 "입장 코드", 올리는 물건은 "상품".
- 문구는 `features/<feature>/constants/messages.ts`에 상수로 두고, 같은 상황에는 같은 문구를 쓴다.

## 6. 접근성

적용: `src/**/*.tsx`

- 대상은 모바일 터치 환경이다. 스크린 리더가 읽을 수 있게 하는 것을 기준으로 하고, 데스크톱 키보드 탐색은 따로 만들지 않는다.
- 누르는 요소는 `<button>`이나 링크로 만든다. 글자 없는 아이콘 버튼에는 `aria-label`을 단다.
- `<div>`·`<span>` 대신 의미에 맞는 태그(`<main>`, `<section>`, `<nav>`, `<ul>`, `<footer>` 등)를 쓰고, `h1~h6`는 단계를 건너뛰지 않는다.
- 의미 있는 이미지에는 내용을 설명하는 `alt`를 단다. 장식용 아이콘·이미지는 `aria-hidden` 또는 `alt=""`로 숨긴다.
- 상태가 바뀌는 요소는 ARIA로 알린다: 토글은 `aria-pressed`, 펼침은 `aria-expanded`, 현재 탭은 `aria-current`, 로딩 중은 `aria-busy`.
- 폼 에러는 `aria-invalid`와 `aria-describedby`로 입력창과 에러 문구를 잇는다.
- 다이얼로그는 `OverlayPortal`을 쓴다. 포커스 가두기(`useFocusTrap`)와 바깥 누르기·닫기(`useDismiss`)를 직접 다시 만들지 않는다.
- 동적으로 나타나는 안내는 `role="alert"`(에러) 또는 `role="status"`(그 외)로 읽히게 한다.
- 움직임이 큰 애니메이션(Lottie 등)은 `prefers-reduced-motion`이 켜져 있으면 재생하지 않는다.
- 텍스트 대비는 WCAG AA(본문 4.5:1)를 목표로 한다. 흰 배경 위에서 이 기준을 넘는 회색은 `gray-700` 이상이다.
  - 읽어야 하는 설명 문구는 `gray-700` 이상으로 쓴다.
  - `gray-500`·`gray-600`(약 2.3~3.3:1)은 날짜·개수 같은 짧은 메타 정보에만, `gray-400`은 placeholder·비활성에만 쓴다.
- `primary-600` 배경 위 흰 글씨는 대비가 약 2.6:1로 낮다. 버튼처럼 짧고 굵은 글자에만 쓰고, 긴 문장은 올리지 않는다. 흰 배경 위 `primary-600` 글씨도 마찬가지로 강조 단어에만 쓴다.
