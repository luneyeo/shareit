"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateProduct } from "@/shared/api/product/updateProduct";
import { queryKeys } from "@/shared/constants/queryKey";

/**
 * 상품 수정 mutation 훅.
 *
 * 성공 시 상품 도메인 캐시를 무효화해 상세·목록에 수정 내용이 반영되도록 한다.
 * (products.all은 접두사 매칭이라 products.detail 쿼리까지 함께 무효화된다.)
 * 좋아요 목록(likes.list)은 products 키 밖에 있어 따로 무효화한다.
 *
 * @example
 * const { mutateAsync, isPending } = useUpdateProduct();
 * await mutateAsync({ productId, ...values, imageUrl });
 */
export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      // 좋아요 목록 카드에도 수정된 이름·가격·이미지가 반영되도록 함께 무효화한다.
      queryClient.invalidateQueries({ queryKey: queryKeys.likes.list });
    },
  });
}
