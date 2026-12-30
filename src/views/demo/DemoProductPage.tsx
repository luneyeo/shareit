"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ProductDetailContent from "@/features/dashboard/product-detail/ui/ProductDetailContent";
import ProductDetailTopBar from "@/features/dashboard/product-detail/ui/ProductDetailTopBar";
import EmptyState from "@/shared/ui/empty-state/EmptyState";
import { DEMO_PRODUCTS_BY_ID } from "@/shared/mock/demoData";

export function DemoProductPage() {
  const { productId } = useParams<{ productId: string }>();
  const router = useRouter();
  // NOTE: 화면 안에서만 토글해 버튼·애니메이션만 보여주며 페이지를 벗어나면 초기화된다.
  const [isLiked, setIsLiked] = useState(false);

  const product = Object.hasOwn(DEMO_PRODUCTS_BY_ID, productId)
    ? DEMO_PRODUCTS_BY_ID[productId]
    : undefined;

  return (
    <main>
      <ProductDetailTopBar onBack={() => router.back()} />

      {!product ? (
        <EmptyState
          type="notice"
          message="상품을 찾을 수 없어요"
          description="삭제되었거나 접근할 수 없는 상품이에요"
          className="min-h-dvh"
        />
      ) : (
        <ProductDetailContent
          product={product}
          isLiked={isLiked}
          onToggleLike={() => setIsLiked((prev) => !prev)}
        />
      )}
    </main>
  );
}
