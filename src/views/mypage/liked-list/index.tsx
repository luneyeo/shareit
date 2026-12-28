"use client";

import LikedProductList from "@/features/mypage/liked-list/ui/LikedProductList";
import BackHeader from "@/shared/ui/back-header/BackHeader";

/**
 * 마이페이지 하위 "좋아요한 상품" 목록 페이지 컴포넌트
 *
 * 탭바 없이 뒤로가기로 진입하는 드릴다운 페이지입니다. (`(action)` 라우트)
 * 여러 그룹에서 좋아요한 상품을 좋아요한 순서(최신순)로 모아 보여줍니다.
 *
 * @example
 * import { LikedListPage } from '@/views/mypage/liked-list'
 * export default LikedListPage
 */
export function LikedListPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <BackHeader title="좋아요한 상품" />
      <LikedProductList />
    </div>
  );
}
