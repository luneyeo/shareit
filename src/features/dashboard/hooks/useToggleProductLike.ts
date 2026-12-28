"use client";

import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { likeProduct } from "@/shared/api/like/likeProduct";
import { unlikeProduct } from "@/shared/api/like/unlikeProduct";
import { queryKeys } from "@/shared/constants/queryKey";
import { useAuthStore } from "@/shared/store/authStore";

/**
 * 상품 좋아요를 토글하는 mutation 훅. (낙관적 업데이트)
 *
 * 요청 전에 좋아요 여부 캐시를 먼저 바꿔 버튼이 즉시 반응하게 하고,
 * 실패하면 서버에 확정된 상태로 롤백한다. 완료 후에는 서버 값으로 다시 맞춘다.
 *
 * mutate에는 "바꿀 목표 상태"(nextLiked)를 넘긴다.
 *
 * NOTE: 연타 시 요청이 서버에 적용되는 순서가 뒤바뀔 수 있어, 같은 상품의 요청은 `scope`로 묶어 순서대로 실행한다.
 * 롤백·재조회는 마지막 요청이 끝났을 때만 해 깜빡임과 덮어쓰기를 막는다.
 * 롤백 기준은 각 요청이 본 캐시 값이 아니라 확정된 서버 상태다. (앞 요청의 미저장 낙관적 값으로 되돌아가지 않게)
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

  /**
   * 연달아 보낸 요청 묶음 동안의 확정된 서버 상태. 묶음이 없으면 null.
   * 첫 요청 시작 시 캐시 값(아직 낙관적 값이 섞이기 전)으로 시작해, 요청이 성공할 때마다 그 목표 상태로 갱신한다.
   * (scope로 요청이 순서대로 실행되므로 마지막 성공 요청의 목표 상태가 곧 DB 상태다.)
   */
  const confirmedRef = useRef<{ userId: string | undefined; isLiked: boolean | undefined } | null>(
    null
  );

  /**
   * 요청을 보낸 계정이 지금 로그인한 계정인지.
   * NOTE: status 키에 userId가 없어(프리페치와 첫 렌더 키 일치), 계정 전환 뒤 끝난 이전 계정의 요청이
   * 새 계정의 캐시를 덮어쓸 수 있다. 결과 처리 시점의 계정이 다르면 캐시를 건드리지 않는다.
   */
  const isRequestedByCurrentUser = (requestUserId: string | undefined) =>
    requestUserId === useAuthStore.getState().user?.id;

  return useMutation({
    mutationKey,
    scope: { id: mutationKey.join(":") },
    mutationFn: (nextLiked: boolean) => {
      if (!userId) throw new Error("로그인이 필요합니다.");
      return nextLiked ? likeProduct(userId, productId) : unlikeProduct(userId, productId);
    },
    onMutate: async (nextLiked) => {
      // 묶음의 첫 요청이면(또는 계정이 바뀌어 이전 묶음이 남았으면), 낙관적 값을 쓰기 전에
      // 현재 캐시 값을 확정 상태로 기록한다. (await 전에 기록해야 뒤따르는 요청보다 먼저 읽는다.)
      if (confirmedRef.current?.userId !== userId) {
        confirmedRef.current = { userId, isLiked: queryClient.getQueryData<boolean>(queryKey) };
      }
      // 진행 중인 조회가 낙관적 값을 덮어쓰지 않도록 먼저 취소한다.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, nextLiked);
      return { userId };
    },
    onSuccess: (_data, nextLiked, context) => {
      if (!isRequestedByCurrentUser(context.userId)) return;
      if (confirmedRef.current) confirmedRef.current.isLiked = nextLiked;
    },
    onError: (_error, _nextLiked, context) => {
      if (!isRequestedByCurrentUser(context?.userId)) return;
      // 뒤에 누른 요청이 남아 있으면 그 화면 상태를 덮어쓰지 않는다. (마지막 재조회가 서버 값으로 맞춤)
      if (!isLastPendingToggle()) return;
      queryClient.setQueryData(queryKey, confirmedRef.current?.isLiked);
    },
    onSettled: (_data, _error, _nextLiked, context) => {
      if (!isRequestedByCurrentUser(context?.userId)) return;
      if (!isLastPendingToggle()) return;
      confirmedRef.current = null;
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: queryKeys.likes.list });
    },
  });
};
