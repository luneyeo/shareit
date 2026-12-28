/** Navigation API 중 사용하는 부분만 선언한다. (TypeScript DOM 타입에 아직 포함되지 않음) */
type NavigationApi = {
  currentEntry: { index: number } | null;
  entries: () => { url: string | null }[];
};

/**
 * 앱 안에서 바로 이전 기록의 경로(pathname)를 반환한다. 돌아갈 앱 내 기록이 없으면 null.
 *
 * Navigation API의 기록 목록은 같은 출처(앱 안)의 기록만 담으므로, 새 탭에서 직접 열었거나
 * 다른 사이트에서 링크로 들어온 경우를 정확히 걸러낸다.
 * (`history.length`는 앞으로 갈 기록과 다른 사이트 기록까지 세므로 판단 기준으로 쓰지 않는다.)
 *
 * INFO: Navigation API를 지원하지 않는 브라우저(구형 Safari 등)에서는 null을 반환한다.
 * 호출부는 null일 때 대체 경로로 replace해, 이전 기록이 없는데 `router.back()`을 호출하지 않게 한다.
 *
 * @example
 * if (getPreviousInAppPathname()) router.back();
 * else router.replace(fallbackHref);
 */
export const getPreviousInAppPathname = (): string | null => {
  const { navigation } = window as Window & { navigation?: NavigationApi };
  const currentIndex = navigation?.currentEntry?.index ?? 0;
  if (!navigation || currentIndex <= 0) return null;

  const previousUrl = navigation.entries()[currentIndex - 1]?.url;
  return previousUrl ? new URL(previousUrl).pathname : null;
};
