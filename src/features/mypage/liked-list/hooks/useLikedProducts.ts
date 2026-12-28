"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { queryKeys } from "@/shared/constants/queryKey";
import { getLikedProducts, type LikedProductCursor } from "@/shared/api/like/getLikedProducts";

/**
 * 현재 사용자가 좋아요한 상품 목록을 커서 기반으로 무한 조회하는 훅.
 */
export const useLikedProducts = () => {
  return useInfiniteQuery({
    queryKey: queryKeys.likes.list,
    queryFn: ({ pageParam }) => getLikedProducts(pageParam),
    initialPageParam: null as LikedProductCursor | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
};
