"use client";

import Link from "next/link";
import EmptyState from "@/shared/ui/empty-state/EmptyState";
import LinkLoadingOverlay from "@/shared/ui/overlay/loading/LinkLoadingOverlay";
import { useInfiniteScroll } from "@/shared/hooks/useInfiniteScroll";
import { useDelayedLoading } from "@/shared/hooks/useDelayedLoading";
import ProductCard from "@/features/dashboard/ui/product/ProductCard";
import ProductListSkeleton from "@/features/dashboard/ui/product/ProductListSkeleton";
import { useLikedProducts } from "@/features/mypage/liked-list/hooks/useLikedProducts";

/**
 * 현재 사용자가 좋아요한 상품 목록 영역입니다.
 *
 * @example
 * <div className="flex min-h-dvh flex-col">
 *   <BackHeader title="좋아요한 상품" />
 *   <LikedProductList />
 * </div>
 */
export default function LikedProductList() {
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useLikedProducts();

  const products = data?.pages.flatMap((page) => page.items) ?? [];

  // 직전 페이지 요청이 실패한 동안에는 관찰을 멈춰 실패 요청이 반복되지 않게 한다.
  const sentinelRef = useInfiniteScroll<HTMLDivElement>({
    hasNextPage,
    isFetching: isFetchingNextPage,
    onLoadMore: fetchNextPage,
    enabled: !isFetchNextPageError,
  });

  const showSkeleton = useDelayedLoading(isPending);

  if (isPending) {
    return showSkeleton ? <ProductListSkeleton /> : null;
  }

  // 첫 페이지 자체를 못 불러온 경우에만 전체 에러 화면을 보여준다.
  if (isError && products.length === 0) {
    return (
      <EmptyState
        type="error"
        message="좋아요한 상품을 불러오지 못했어요"
        description="잠시 후 다시 시도해주세요"
        className="flex-1"
        onRetry={() => refetch()}
      />
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        type="notice"
        message="아직 좋아요한 상품이 없어요"
        description="마음에 드는 상품에 하트를 눌러보세요"
        className="flex-1"
      />
    );
  }

  return (
    <section aria-labelledby="liked-product-list-heading" className="p-4.5">
      <h2 id="liked-product-list-heading" className="sr-only">
        좋아요한 상품 목록
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {products.map((product) => (
          <Link
            key={product.id}
            href={`/dashboard/${product.groupId}/product/${product.id}`}
            aria-label={`${product.prdName} 상세 보기`}
          >
            <ProductCard
              prdName={product.prdName}
              price={product.price}
              imageUrl={product.imageUrl}
              tag={product.tag}
              userId={product.userId}
            />
            <LinkLoadingOverlay />
          </Link>
        ))}
      </div>

      {hasNextPage && (
        <div ref={sentinelRef} className="flex flex-col items-center gap-2 py-6">
          {isFetchNextPageError ? (
            <>
              <p className="typo-14-medium text-gray-500">상품을 더 불러오지 못했어요.</p>
              <button
                type="button"
                onClick={() => fetchNextPage()}
                className="typo-14-medium text-primary-600"
              >
                다시 시도
              </button>
            </>
          ) : (
            isFetchingNextPage && (
              <p className="typo-14-medium text-gray-500">상품을 더 불러오는 중이에요.</p>
            )
          )}
        </div>
      )}
    </section>
  );
}
