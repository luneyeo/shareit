/**
 * TanStack Query의 queryKey를 도메인별로 한곳에서 관리한다.
 * 키 중복·오타를 방지하고, 무효화(invalidate) 시 참조를 일관되게 유지한다.
 */
export const queryKeys = {
  groups: {
    /** 그룹 도메인 전체 무효화용 루트 키 */
    all: ["groups"] as const,
    /** 특정 사용자가 속한 그룹 목록. 사용자 간 캐시가 섞이지 않도록 userId를 키에 포함한다. */
    my: (userId: string | undefined) => ["groups", "my", userId] as const,
    /** 특정 그룹 상세. 사용자별 role이 응답에 포함되므로 userId를 키에 포함한다. */
    detail: (groupId: string, userId: string | undefined) =>
      ["groups", "detail", groupId, userId] as const,
  },
  products: {
    /** 상품 도메인 전체 무효화용 루트 키 */
    all: ["products"] as const,
    /** 특정 대시보드(그룹)의 상품 목록. 대시보드·카테고리별로 캐시를 분리한다. (category=null은 전체) */
    list: (groupId: string, category: string | null) =>
      ["products", "list", groupId, category] as const,
    /** 특정 대시보드(그룹) 안의 개별 상품 상세. 대시보드별로 캐시를 분리한다. */
    detail: (dashboardId: string, productId: string) =>
      ["products", "detail", dashboardId, productId] as const,
  },
  likes: {
    /** 좋아요 도메인 전체 무효화용 루트 키 */
    all: ["likes"] as const,
    /**
     * 특정 상품에 대한 현재 사용자의 좋아요 여부.
     * 서버 프리페치와 첫 렌더의 키를 맞추기 위해 userId를 넣지 않는다.
     */
    status: (productId: string) => ["likes", "status", productId] as const,
    /**
     * 현재 사용자가 좋아요한 상품 목록. (마이페이지)
     * status와 같은 이유로 userId를 넣지 않으며, 계정 변경 시 AuthCacheCleaner가 캐시를 비운다.
     */
    list: ["likes", "list"] as const,
    /** 특정 상품의 좋아요 토글 mutationKey. 같은 상품에 진행 중인 토글 요청 수를 셀 때 쓴다. */
    toggle: (productId: string) => ["likes", "toggle", productId] as const,
  },
} as const;
