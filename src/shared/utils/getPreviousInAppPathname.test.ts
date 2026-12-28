import { getPreviousInAppPathname } from "./getPreviousInAppPathname";

const ORIGIN = "https://shareit.test";

/** 앱 안 기록 목록(urls)과 현재 위치(index)로 Navigation API를 흉내 낸다. */
const setNavigation = (urls: string[] | null, index = 0) => {
  const navigation = urls && {
    currentEntry: { index },
    entries: () => urls.map((path) => ({ url: `${ORIGIN}${path}` })),
  };
  Object.defineProperty(window, "navigation", {
    value: navigation ?? undefined,
    configurable: true,
  });
};

describe("getPreviousInAppPathname", () => {
  afterEach(() => setNavigation(null));

  it("바로 이전 앱 내 기록의 경로를 반환한다", () => {
    setNavigation(["/mypage/likes", "/dashboard/1/product/2"], 1);
    expect(getPreviousInAppPathname()).toBe("/mypage/likes");
  });

  it("앞으로 갈 기록만 있고 이전 기록이 없으면 null을 반환한다", () => {
    // 새 탭에서 상세를 열고 수정 → 저장(back)으로 돌아온 경우: 수정 화면은 앞으로 갈 기록으로만 남는다.
    setNavigation(["/dashboard/1/product/2", "/dashboard/1/product/2/edit"], 0);
    expect(getPreviousInAppPathname()).toBeNull();
  });

  it("Navigation API를 지원하지 않으면 null을 반환한다", () => {
    setNavigation(null);
    expect(getPreviousInAppPathname()).toBeNull();
  });
});
