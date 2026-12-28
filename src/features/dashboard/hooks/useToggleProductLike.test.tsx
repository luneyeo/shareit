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

const LIKE_KEY = queryKeys.likes.status("p1");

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
  return { result, queryClient, getLiked: () => queryClient.getQueryData<boolean>(LIKE_KEY) };
};

/** 테스트에서 응답 시점을 직접 정하기 위한 지연 Promise. */
const deferred = () => {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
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

  describe("같은 상품에 요청이 겹칠 때", () => {
    it("앞 요청이 끝난 뒤에 다음 요청을 보내, 마지막으로 누른 상태가 서버에 남는다", async () => {
      const like = deferred();
      mockLike.mockReturnValue(like.promise);
      mockUnlike.mockResolvedValue();
      const { result, getLiked } = setup(false);

      act(() => result.current.mutate(true)); // A: 좋아요
      act(() => result.current.mutate(false)); // B: 취소

      await waitFor(() => expect(mockLike).toHaveBeenCalledTimes(1));
      // A가 끝나기 전에는 B(delete)를 보내지 않는다. (B가 먼저 적용되면 A의 insert가 남는다)
      expect(mockUnlike).not.toHaveBeenCalled();
      // 화면은 기다리지 않고 마지막으로 누른 상태를 보여준다.
      expect(getLiked()).toBe(false);

      await act(async () => like.resolve());

      await waitFor(() => expect(mockUnlike).toHaveBeenCalledTimes(1));
      expect(mockLike.mock.invocationCallOrder[0]).toBeLessThan(
        mockUnlike.mock.invocationCallOrder[0]
      );
      await waitFor(() => expect(getLiked()).toBe(false));
    });

    it("마지막 요청이 끝났을 때만 서버 값으로 재조회한다", async () => {
      const like = deferred();
      const unlike = deferred();
      mockLike.mockReturnValue(like.promise);
      mockUnlike.mockReturnValue(unlike.promise);
      const { result, queryClient } = setup(false);
      const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");

      act(() => result.current.mutate(true));
      act(() => result.current.mutate(false));

      // A가 끝나도 B가 남아 있으므로 재조회하지 않는다. (중간 결과로 하트가 깜빡이지 않게)
      await act(async () => like.resolve());
      await waitFor(() => expect(mockUnlike).toHaveBeenCalledTimes(1));
      expect(invalidateSpy).not.toHaveBeenCalled();

      await act(async () => unlike.resolve());
      await waitFor(() =>
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.likes.status("p1") })
      );
    });

    it("중간 요청이 실패해도 뒤에 누른 상태를 롤백으로 덮어쓰지 않는다", async () => {
      const firstLike = deferred();
      mockLike.mockReturnValueOnce(firstLike.promise).mockResolvedValue();
      mockUnlike.mockResolvedValue();
      const { result, getLiked } = setup(false);

      act(() => result.current.mutate(true)); // A: 좋아요 (실패 예정)
      act(() => result.current.mutate(false)); // B: 취소
      act(() => result.current.mutate(true)); // C: 좋아요
      await waitFor(() => expect(getLiked()).toBe(true));

      // A 실패 시점엔 B·C가 남아 있으므로, A 이전 값(false)으로 되돌리지 않는다.
      await act(async () => firstLike.reject(new Error("network")));
      expect(getLiked()).toBe(true);

      await waitFor(() => expect(mockLike).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(getLiked()).toBe(true));
    });

    it("요청이 모두 실패하면 앞 요청의 미저장 값이 아니라 확정된 서버 상태로 롤백한다", async () => {
      mockLike.mockRejectedValue(new Error("network"));
      mockUnlike.mockRejectedValue(new Error("network"));
      const { result, getLiked } = setup(false);

      act(() => result.current.mutate(true)); // A: 좋아요 (실패)
      act(() => result.current.mutate(false)); // B: 취소 (실패). B가 본 캐시 값은 A의 미저장 true

      await waitFor(() => expect(mockUnlike).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(result.current.isError).toBe(true));
      // 두 쓰기가 모두 실패했으므로 DB는 초기값(false) 그대로다.
      expect(getLiked()).toBe(false);
    });

    it("앞 요청만 성공하고 마지막 요청이 실패하면 앞 요청이 저장한 상태로 롤백한다", async () => {
      mockLike.mockResolvedValue();
      mockUnlike.mockRejectedValue(new Error("network"));
      const { result, getLiked } = setup(false);

      act(() => result.current.mutate(true)); // A: 좋아요 (성공 → DB true)
      act(() => result.current.mutate(false)); // B: 취소 (실패)

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(getLiked()).toBe(true);
    });
  });

  describe("요청 중 계정이 바뀔 때", () => {
    /** AuthCacheCleaner처럼 계정을 B로 바꾸고 캐시를 비운 뒤, B의 좋아요 여부를 채운다. */
    const switchToUserB = (queryClient: QueryClient, userBLiked: boolean) => {
      act(() => {
        useAuthStore.getState().setUser({ id: "user-b" } as User);
        queryClient.clear();
        queryClient.setQueryData(LIKE_KEY, userBLiked);
      });
    };

    it("이전 계정의 요청이 뒤늦게 실패해도 새 계정의 캐시를 롤백으로 덮어쓰지 않는다", async () => {
      const unlikeA = deferred();
      mockUnlike.mockReturnValueOnce(unlikeA.promise).mockReturnValueOnce(new Promise(() => {}));
      const { result, queryClient, getLiked } = setup(true);

      act(() => result.current.mutate(false)); // A 계정: 취소 (대기 중)
      await waitFor(() => expect(mockUnlike).toHaveBeenCalledTimes(1));

      switchToUserB(queryClient, true);
      act(() => result.current.mutate(false)); // B 계정: 취소 (대기 중)
      await waitFor(() => expect(getLiked()).toBe(false));

      // A 요청 실패 시 A 계정의 확정 상태(true)를 B 캐시에 쓰지 않는다.
      await act(async () => unlikeA.reject(new Error("network")));
      expect(getLiked()).toBe(false);
    });

    it("새 계정의 요청이 실패하면 이전 계정이 아니라 새 계정의 확정 상태로 롤백한다", async () => {
      mockLike.mockReturnValueOnce(new Promise(() => {})); // A 계정 요청은 끝나지 않음
      mockUnlike.mockRejectedValue(new Error("network"));
      const { result, queryClient, getLiked } = setup(false);

      act(() => result.current.mutate(true)); // A 계정: 좋아요 (대기 중, A의 확정 상태 false)
      await waitFor(() => expect(mockLike).toHaveBeenCalledTimes(1));

      switchToUserB(queryClient, true);
      act(() => result.current.mutate(false)); // B 계정: 취소 (실패)

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(getLiked()).toBe(true);
    });
  });
});
