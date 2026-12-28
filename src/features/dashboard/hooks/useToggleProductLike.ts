"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { likeProduct } from "@/shared/api/like/likeProduct";
import { unlikeProduct } from "@/shared/api/like/unlikeProduct";
import { queryKeys } from "@/shared/constants/queryKey";
import { useAuthStore } from "@/shared/store/authStore";

/**
 * 상품 좋아요를 토글하는 mutation 훅. (낙관적 업데이트)
 *
 * 요청 전에 좋아요 여부 캐시를 먼저 뒤집어 버튼이 즉시 반응하게 하고,
 * 실패하면 이전 값으로 롤백한다. 완료 후에는 서버 값으로 다시 맞춘다.
 *
 * mutate에는 "바꿀 목표 상태"(nextLiked)를 넘긴다. 현재 상태를 뒤집는 방식이 아니므로
 * 연타로 요청이 겹쳐도 마지막으로 누른 상태로 수렴한다.
 *
 * @example
 * const { mutate: toggleLike } = useToggleProductLike(productId);
 * toggleLike(!isLiked, { onError: () => toast.error(PRODUCT_MESSAGE.LIKE.ERROR) });
 */
export const useToggleProductLike = (productId: string) => {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const queryKey = queryKeys.likes.status(productId);

  return useMutation({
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
      queryClient.setQueryData(queryKey, context?.previousLiked);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: queryKeys.likes.list });
    },
  });
};
