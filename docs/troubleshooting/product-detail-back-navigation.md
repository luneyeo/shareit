# 상품 상세 뒤로가기가 진입한 페이지로 돌아가지 않던 문제

- 마이페이지 "좋아요한 상품" 목록에서 상품 상세로 들어간 뒤 뒤로가기를 누르면, 목록이 아니라 그룹 대시보드로 이동했다.
- 처음엔 이동 경로를 잘못 지정한 문제로 보였고 `router.back()`으로 바꾸면 끝날 줄 알았다. 하지만 실제로는 **"앱 안에 돌아갈 이전 페이지가 있는가"를 판단하는 기준**이 핵심이었다.

## 1. 문제 상황

상품 상세는 원래 그룹 대시보드에서만 들어오는 화면이었다. 좋아요한 상품 목록이 생기면서 진입 경로가 늘었는데, 목록 → 상세 → 뒤로가기 순서로 이동하면 목록이 아닌 대시보드가 열렸다.

## 2. 원인 분석

### 대시보드로 고정된 뒤로가기

상세의 뒤로가기는 항상 그룹 대시보드로 이동하도록 고정되어 있었다.

```tsx
const handleBack = () => router.replace(`/dashboard/${dashboardId}`);
```

원래는 `history.back()`이었지만, 상품 수정 기능을 붙이면서 바뀌었다. 수정 페이지가 저장 후 상세로 `replace`하면 방문 기록이 `상세 → 상세`로 중복되어, 뒤로가기를 두 번 눌러야 했기 때문이다. 진입 경로가 하나뿐이던 때는 이 우회책이 문제를 드러내지 않았다.

### 첫 수정과 남은 문제

수정 페이지는 저장 후 `router.back()`으로 원래 상세에 돌아가게 하고, 상세의 뒤로가기도 `router.back()`으로 바꿨다. 새 탭에서 상세를 직접 연 경우에는 앱 밖으로 나가지 않도록 `history.length > 1`일 때만 `back()`하고, 아니면 대시보드로 보냈다.

그런데 `history.length`는 **앞으로 갈 기록과 다른 사이트의 기록까지 센다.** 그래서 두 가지 경로가 남았다.

- 새 탭에서 상세를 열고 수정 → 저장(`back`)으로 돌아오면, 수정 화면이 앞으로 갈 기록으로 남아 `length`는 2가 된다. 이전 기록은 없는데 조건을 통과해 `back()`이 아무 이동도 하지 않았다.
- 수정 URL을 직접 열고 저장하면 이전 기록이 없어 `back()`이 이동하지 않았다. 사용자는 성공 토스트를 보고도 수정 폼에 남았다.

> 정리하면, 근본 원인은 **기록 길이로는 "앱 안의 바로 이전 페이지"를 알 수 없다는 것**이었다.

## 3. 해결

브라우저의 Navigation API로 앱 안의 바로 이전 기록을 확인한다. `navigation.entries()`는 같은 출처의 기록만 담기 때문에, 새 탭으로 직접 열었거나 다른 사이트에서 링크로 들어온 경우를 정확히 걸러낸다.

```ts
// src/shared/utils/getPreviousInAppPathname.ts
export const getPreviousInAppPathname = (): string | null => {
  const { navigation } = window as Window & { navigation?: NavigationApi };
  const currentIndex = navigation?.currentEntry?.index ?? 0;
  if (!navigation || currentIndex <= 0) return null;

  const previousUrl = navigation.entries()[currentIndex - 1]?.url;
  return previousUrl ? new URL(previousUrl).pathname : null;
};
```

상세의 뒤로가기는 이전 기록이 있을 때만 `back()`하고, 없으면 그룹 대시보드로 `replace`한다. 수정 페이지는 이전 기록이 **이 상품의 상세**일 때만 `back()`하고, 그 외에는 상세 경로로 `replace`한다.

```tsx
// 상세: 뒤로가기
if (getPreviousInAppPathname()) router.back();
else router.replace(`/dashboard/${dashboardId}`);

// 수정: 저장 후
if (getPreviousInAppPathname() === detailPath) router.back();
else router.replace(detailPath);
```

## 4. 결과

상세의 뒤로가기는 대시보드에서 들어오면 대시보드로, 좋아요 목록에서 들어오면 목록으로 돌아간다. 상품을 수정한 뒤에도 한 번에 이전 화면으로 돌아가고, 상세나 수정 URL을 직접 열어도 갇히거나 앱 밖으로 나가지 않는다.

Navigation API를 지원하지 않는 구형 브라우저에서는 이전 기록을 확인할 수 없으므로, 상세의 뒤로가기는 항상 그룹 대시보드로, 수정 저장 후에는 항상 상세로 이동한다. 들어온 곳으로 돌아가지는 못하지만 같은 페이지에 갇히거나 앱 밖으로 나가는 일은 없다.

## 마치며

특정 경로로 이동을 고정하는 우회책은 진입 경로가 하나일 때는 문제없지만, 경로가 늘어나는 순간 버그가 된다. 또 "뒤로 갈 수 있는가"는 기록의 개수가 아니라 **현재 위치 바로 앞에 무엇이 있는가**의 문제다. 뒤로가기가 이상하게 동작하면 push와 replace가 기록을 어떻게 쌓는지부터 따라가 보는 편이 근본 원인에 빨리 닿는다.
