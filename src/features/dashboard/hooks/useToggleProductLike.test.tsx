import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { queryKeys } from "@/shared/constants/queryKey";
import { useAuthStore } from "@/shared/store/authStore";
import { likeProduct } from "@/shared/api/like/likeProduct";
import { unlikeProduct } from "@/shared/api/like/unlikeProduct";
import { useToggleProductLike } from "./useToggleProductLike";

jest.mock("@/shared/api/like/likeProduct", () => ({ likeProduct: jest.fn() }));
jest.mock("@/shared/api/like/unlikeProduct", () => ({ unlikeProduct: jest.fn() }));

const mockLike = jest.mocked(likeProduct);
const mockUnlike = jest.mocked(unlikeProduct);

const LIKE_KEY = queryKeys.likes.status("p1", "user-a");

const setup = (initialLiked: boolean) => {
  // 좋아요 여부를 구독하는 useQuery가 없으므로 onSettled의 무효화는 재조회 없이 캐시 값만 남긴다.
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  queryClient.setQueryData(LIKE_KEY, initialLiked);
  useAuthStore.getState().setUser({ id: "user-a" } as User);

  const { result } = renderHook(() => useToggleProductLike("p1"), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
  return { result, getLiked: () => queryClient.getQueryData<boolean>(LIKE_KEY) };
};

describe("useToggleProductLike", () => {
  afterEach(() => {
    jest.resetAllMocks();
    act(() => useAuthStore.getState().clearUser());
  });

  it("좋아요 요청 시 응답 전에 캐시를 먼저 좋아요 상태로 바꾼다", async () => {
    let resolve!: () => void;
    mockLike.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    const { result, getLiked } = setup(false);

    act(() => result.current.mutate(true));

    await waitFor(() => expect(getLiked()).toBe(true));
    expect(mockLike).toHaveBeenCalledWith("user-a", "p1");

    await act(async () => resolve());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it("좋아요 취소 시 unlikeProduct를 호출한다", async () => {
    mockUnlike.mockResolvedValue();
    const { result, getLiked } = setup(true);

    act(() => result.current.mutate(false));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockUnlike).toHaveBeenCalledWith("user-a", "p1");
    expect(getLiked()).toBe(false);
  });

  it("요청이 실패하면 이전 좋아요 상태로 롤백한다", async () => {
    mockLike.mockRejectedValue(new Error("RLS"));
    const { result, getLiked } = setup(false);

    act(() => result.current.mutate(true));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getLiked()).toBe(false);
  });
});
