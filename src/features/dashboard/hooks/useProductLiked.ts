"use client";

import { useQuery } from "@tanstack/react-query";
import { getProductLiked } from "@/shared/api/like/getProductLiked";
import { queryKeys } from "@/shared/constants/queryKey";
import { useAuthStore } from "@/shared/store/authStore";

/**
 * 현재 사용자가 특정 상품에 좋아요를 눌렀는지 조회하는 훅.
 *
 * userId는 authStore에서 가져오며, 로그인 상태이고 productId가 있을 때만 조회한다.
 *
 * @example
 * const { data: isLiked = false } = useProductLiked(productId);
 */
export const useProductLiked = (productId: string) => {
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    queryKey: queryKeys.likes.status(productId, userId),
    queryFn: () => getProductLiked(userId!, productId),
    enabled: !!userId && !!productId,
  });
};
