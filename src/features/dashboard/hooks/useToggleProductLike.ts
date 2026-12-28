"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { likeProduct } from "@/shared/api/like/likeProduct";
import { unlikeProduct } from "@/shared/api/like/unlikeProduct";
import { queryKeys } from "@/shared/constants/queryKey";
import { useAuthStore } from "@/shared/store/authStore";

/**
 * 상품 좋아요를 토글하는 mutation 훅. (낙관적 업데이트)
 *
 * 요청 전에 좋아요 여부 캐시를 먼저 바꿔 버튼이 즉시 반응하게 하고,
 * 실패하면 이전 값으로 롤백한다. 완료 후에는 서버 값으로 다시 맞춘다.
 *
 * mutate에는 "바꿀 목표 상태"(nextLiked)를 넘긴다.
 *
 * NOTE: 연타 시 요청이 서버에 적용되는 순서가 뒤바뀔 수 있어, 같은 상품의 요청은 `scope`로 묶어 순서대로 실행한다.
 * 롤백·재조회는 마지막 요청이 끝났을 때만 해 깜빡임과 덮어쓰기를 막는다.
 *
 * @example
 * const { mutate: toggleLike } = useToggleProductLike(productId);
 * toggleLike(!isLiked, { onError: () => toast.error(PRODUCT_MESSAGE.LIKE.ERROR) });
 */
export const useToggleProductLike = (productId: string) => {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const queryKey = queryKeys.likes.status(productId);
  const mutationKey = queryKeys.likes.toggle(productId);

  /** 이 상품에 대해 지금 처리 중인 요청이 마지막(유일한) 요청인지. 대기 중인 요청도 함께 센다. */
  const isLastPendingToggle = () => queryClient.isMutating({ mutationKey }) === 1;

  return useMutation({
    mutationKey,
    scope: { id: mutationKey.join(":") },
    mutationFn: (nextLiked: boolean) => {
      if (!userId) throw new Error("로그인이 필요합니다.");
      return nextLiked ? likeProduct(userId, productId) : unlikeProduct(userId, productId);
    },
    onMutate: async (nextLiked) => {
      // 진행 중인 조회가 낙관적 값을 덮어쓰지 않도록 먼저 취소한다.
      await queryClient.cancelQueries({ queryKey });
      const previousLiked = queryClient.getQueryData<boolean>(queryKey);
      queryClient.setQueryData(queryKey, nextLiked);
      return { previousLiked };
    },
    onError: (_error, _nextLiked, context) => {
      // 뒤에 누른 요청이 남아 있으면 그 화면 상태를 덮어쓰지 않는다. (마지막 재조회가 서버 값으로 맞춤)
      if (!isLastPendingToggle()) return;
      queryClient.setQueryData(queryKey, context?.previousLiked);
    },
    onSettled: () => {
      if (!isLastPendingToggle()) return;
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: queryKeys.likes.list });
    },
  });
};
