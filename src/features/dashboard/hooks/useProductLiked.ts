"use client";

import { useQuery } from "@tanstack/react-query";
import { getProductLiked } from "@/shared/api/like/getProductLiked";
import { queryKeys } from "@/shared/constants/queryKey";
import { createClient } from "@/shared/lib/supabase/client";

/**
 * 현재 사용자가 특정 상품에 좋아요를 눌렀는지 조회하는 훅.
 *
 * @example
 * const { data: isLiked = false } = useProductLiked(productId);
 */
export const useProductLiked = (productId: string) => {
  return useQuery({
    queryKey: queryKeys.likes.status(productId),
    queryFn: () => getProductLiked(createClient(), productId),
    enabled: !!productId,
  });
};
