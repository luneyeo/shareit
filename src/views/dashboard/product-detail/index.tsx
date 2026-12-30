"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ActionSheet, ActionSheetItem } from "@/shared/ui/action-sheet";
import OverlayPortal from "@/shared/ui/overlay/OverlayPortal";
import ConfirmDialog from "@/shared/ui/dialog/ConfirmDialog";
import { toast } from "@/shared/ui/feedback";
import { useProductDetail } from "@/features/dashboard/product-detail/apis/useProductDetail";
import { useDeleteProduct } from "@/features/dashboard/hooks/useDeleteProduct";
import { useProductLiked } from "@/features/dashboard/hooks/useProductLiked";
import { useToggleProductLike } from "@/features/dashboard/hooks/useToggleProductLike";
import { PRODUCT_MESSAGE } from "@/features/dashboard/constants/messages";
import ProductDetailContent from "@/features/dashboard/product-detail/ui/ProductDetailContent";
import ProductDetailSkeleton from "@/features/dashboard/product-detail/ui/ProductDetailSkeleton";
import ProductDetailTopBar from "@/features/dashboard/product-detail/ui/ProductDetailTopBar";
import EmptyState from "@/shared/ui/empty-state/EmptyState";
import { getPreviousInAppPathname } from "@/shared/utils/getPreviousInAppPathname";

/**
 * 대시보드 내 개별 상품 상세 페이지 컴포넌트
 *
 * 본문 레이아웃은 데모 상세와 공유하는 `ProductDetailContent`가 그리고,
 * 이 페이지는 상품·좋아요 조회/저장과 수정·삭제 메뉴를 담당합니다.
 *
 * @example
 * import { ProductPage } from '@/views/dashboard/product-detail'
 * export default ProductPage
 */
export function ProductPage() {
  const router = useRouter();
  const { dashboardId, productId } = useParams<{ dashboardId: string; productId: string }>();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const { data: product, isPending, isError, refetch } = useProductDetail(dashboardId, productId);
  const { mutateAsync: deleteProduct } = useDeleteProduct();
  const { data: isLiked = false } = useProductLiked(productId);
  const { mutate: toggleLike } = useToggleProductLike(productId);

  const handleToggleLike = () => {
    toggleLike(!isLiked, { onError: () => toast.error(PRODUCT_MESSAGE.LIKE.ERROR) });
  };

  // 대시보드·좋아요 목록 등 들어온 곳으로 돌아간다.
  // 앱 안에 이전 기록이 없으면(새 탭·외부 링크로 진입, Navigation API 미지원) 그룹 대시보드로 보낸다.
  const handleBack = () => {
    if (getPreviousInAppPathname()) {
      router.back();
      return;
    }
    router.replace(`/dashboard/${dashboardId}`);
  };
  const handleMore = () => setIsSheetOpen(true);
  const closeSheet = () => setIsSheetOpen(false);

  const handleEdit = () => {
    closeSheet();
    router.push(`/dashboard/${dashboardId}/product/${productId}/edit`);
  };

  const handleDeleteClick = () => {
    closeSheet();
    setIsDeleteOpen(true);
  };
  const handleDeleteCancel = () => setIsDeleteOpen(false);

  const handleDeleteConfirm = async () => {
    setIsDeleteOpen(false);
    try {
      await deleteProduct(productId);
      toast.success(PRODUCT_MESSAGE.DELETE.SUCCESS);
      router.replace(`/dashboard/${dashboardId}`);
    } catch (error) {
      console.error(error);
      toast.error(PRODUCT_MESSAGE.DELETE.ERROR);
    }
  };

  const renderContent = () => {
    if (isPending) return <ProductDetailSkeleton />;

    if (isError) {
      return (
        <EmptyState
          type="error"
          message="상품을 불러오지 못했어요"
          description="잠시 후 다시 시도해주세요"
          className="min-h-dvh"
          onRetry={() => refetch()}
        />
      );
    }

    if (!product) {
      return (
        <EmptyState
          type="notice"
          message="상품을 찾을 수 없어요"
          description="삭제되었거나 접근할 수 없는 상품이에요"
          className="min-h-dvh"
        />
      );
    }

    return (
      <>
        <ProductDetailContent product={product} isLiked={isLiked} onToggleLike={handleToggleLike} />
        <ActionSheet isOpen={isSheetOpen} onClose={closeSheet} ariaLabel="상품 더보기 메뉴">
          <ActionSheetItem onClick={handleEdit}>수정하기</ActionSheetItem>
          <ActionSheetItem variant="destructive" onClick={handleDeleteClick}>
            삭제하기
          </ActionSheetItem>
        </ActionSheet>

        {isDeleteOpen && (
          <OverlayPortal
            ariaLabel="상품 삭제 확인"
            onClose={handleDeleteCancel}
            surfaceClassName="w-full max-w-xs"
          >
            <ConfirmDialog
              message="정말 삭제하시겠어요?"
              confirmText="삭제"
              cancelText="취소"
              onConfirm={handleDeleteConfirm}
              onCancel={handleDeleteCancel}
            />
          </OverlayPortal>
        )}
      </>
    );
  };

  return (
    <main>
      <ProductDetailTopBar onBack={handleBack} onMore={product ? handleMore : undefined} />
      {renderContent()}
    </main>
  );
}
