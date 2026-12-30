# 좋아요 낙관적 업데이트에서 연타·실패·계정 전환 시 상태가 어긋나던 문제

- 좋아요 버튼은 서버 응답을 기다리지 않고 화면부터 바꾸는 낙관적 업데이트로 구현했다.
- 처음엔 "목표 상태를 보내니 연타해도 마지막 상태로 수렴한다"고 생각했다. 하지만 요청이 겹치는 순간 **적용 순서, 롤백 기준, 캐시 주인**이 모두 문제가 될 수 있었다.

## 1. 문제 상황

`useToggleProductLike`는 요청 전에 좋아요 여부 캐시를 목표 상태로 바꾸고, 실패하면 이전 값으로 되돌리고, 끝나면 서버 값을 다시 불러온다. 한 번씩 누를 때는 문제가 없었지만, 리뷰에서 요청이 겹치는 경우 네 가지 문제가 지적됐다.

## 2. 원인 분석

### 요청이 서버에 적용되는 순서

목표 상태를 보내면 요청 하나하나의 의도는 분명하지만, 동시에 보낸 요청이 서버에 적용되는 순서는 보장되지 않는다. 좋아요(A) → 취소(B)를 연타했는데 B의 삭제가 먼저 적용되면, 나중에 적용된 A의 삽입이 남는다. 사용자는 취소를 마지막으로 눌렀지만 결과는 좋아요가 된다.

### 중간 요청의 재조회와 롤백

요청마다 끝날 때 서버 값을 다시 불러오면, A가 끝난 시점의 값으로 하트가 잠깐 돌아갔다가 B가 끝나면 다시 바뀌며 깜빡인다. 또 A가 실패해 이전 값으로 롤백하면, 그 사이에 누른 B의 화면 상태를 덮어쓴다.

### 롤백 기준이 다른 요청의 미저장 값

각 요청은 `onMutate` 시점에 본 캐시 값을 롤백 기준으로 저장했다. 그런데 B가 본 값은 A가 화면에만 바꿔 놓은, **아직 저장되지 않은 값**이다. A와 B가 모두 실패하면 B는 A의 값(true)으로 되돌아가, 두 쓰기가 모두 실패했는데도 화면은 좋아요 상태가 된다.

### 계정이 바뀐 뒤 끝난 요청

좋아요 여부 캐시 키에는 `userId`가 없다. 서버 프리페치와 첫 렌더의 키를 맞추기 위한 의도된 선택이다. 그래서 계정 A의 요청이 대기하는 동안 계정 B로 바뀌면, 뒤늦게 끝난 A의 요청이 같은 키(이제 B의 캐시)에 롤백 값을 쓸 수 있었다.

> 정리하면, 근본 원인은 **요청을 서로 독립적인 것으로 다뤄, 순서와 기준과 주인을 확인하지 않은 것**이었다.

## 3. 해결

같은 상품의 요청은 TanStack Query의 mutation `scope`로 묶어, 앞 요청이 끝나야 다음 요청이 서버로 가게 했다. 화면은 누르는 즉시 바뀌고, 서버 요청만 순서대로 대기한다. 디바운스처럼 중간 요청을 버리지 않고 모두 순서대로 보낸다.

재조회와 롤백은 같은 상품의 요청이 남아 있지 않을 때, 즉 마지막 요청이 끝났을 때만 한다. 남은 요청 수는 `mutationKey`로 센다.

롤백 기준은 각 요청이 본 캐시 값 대신 **확정된 서버 상태**를 쓴다. 연달아 보낸 요청의 첫 요청이 시작될 때 캐시 값을 기록하고, 요청이 성공할 때마다 그 목표 상태로 갱신한다. 요청이 순서대로 실행되므로 마지막으로 성공한 요청의 목표 상태가 곧 DB 상태다.

마지막으로 요청마다 보낸 계정을 기록하고, 결과를 처리하는 시점에 로그인한 계정이 다르면 캐시를 건드리지 않는다. 키에 `userId`를 다시 넣으면 첫 렌더 키 불일치가 다시 생기므로, 키는 그대로 두고 쓰기 경로에서 계정을 확인했다.

```ts
// src/features/dashboard/hooks/useToggleProductLike.ts (요약)
useMutation({
  mutationKey,
  scope: { id: mutationKey.join(":") }, // 같은 상품의 요청은 순서대로 실행
  onMutate: async (nextLiked) => {
    if (confirmedRef.current?.userId !== userId) {
      confirmedRef.current = { userId, isLiked: queryClient.getQueryData(queryKey) };
    }
    await queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, nextLiked);
    return { userId };
  },
  onSuccess: (_data, nextLiked, context) => {
    if (!isRequestedByCurrentUser(context.userId)) return;
    if (confirmedRef.current) confirmedRef.current.isLiked = nextLiked;
  },
  onError: (_error, _nextLiked, context) => {
    if (!isRequestedByCurrentUser(context?.userId) || !isLastPendingToggle()) return;
    queryClient.setQueryData(queryKey, confirmedRef.current?.isLiked);
  },
  onSettled: (_data, _error, _nextLiked, context) => {
    if (!isRequestedByCurrentUser(context?.userId) || !isLastPendingToggle()) return;
    confirmedRef.current = null;
    queryClient.invalidateQueries({ queryKey });
  },
});
```

## 4. 결과

각 문제를 재현하는 훅 테스트를 추가했고, 수정 전 코드에서는 실패하고 수정 후에는 통과하는 것을 확인했다.

| 상황                                 | 수정 전               | 수정 후                   |
| ------------------------------------ | --------------------- | ------------------------- |
| 좋아요 → 취소 연타, 취소가 먼저 도착 | 좋아요가 남음         | 취소가 남음               |
| 앞 요청만 끝나고 뒤 요청 대기 중     | 재조회로 하트 깜빡임  | 마지막 요청 후에만 재조회 |
| 좋아요 → 취소 모두 실패              | 좋아요 상태로 롤백    | 초기 상태로 롤백          |
| 계정 전환 뒤 이전 계정 요청 실패     | 새 계정 캐시를 덮어씀 | 캐시를 건드리지 않음      |

남은 한계도 있다. 확정 상태는 훅 인스턴스 안에 저장되므로, 같은 상품의 좋아요 버튼이 한 화면에 여러 개 생기면 상품별로 공유하는 구조로 바꿔야 한다. 순서 보장도 한 탭 안에서만 동작하며, 여러 탭에서 동시에 누르는 경우는 각 탭의 마지막 재조회가 서버 상태로 맞춘다.

## 마치며

낙관적 업데이트는 요청이 하나일 때와 겹칠 때가 완전히 다른 문제다. 화면을 먼저 바꾸는 순간 캐시에는 "아직 확정되지 않은 값"이 섞이므로, 롤백과 재조회를 할 때마다 **이 값이 누구의 것이고 확정된 것인가**를 따져야 한다. 목표 상태를 보내는 것만으로는 순서가 보장되지 않는다는 점도, 직접 실행 순서를 그려 보고서야 알 수 있었다.
