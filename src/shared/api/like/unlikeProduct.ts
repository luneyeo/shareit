import { createClient } from "@/shared/lib/supabase/client";

/**
 * 상품 좋아요를 취소한다. (product_likes에서 행 삭제)
 *
 * 이미 취소된 상태면 0행 삭제로 끝나며, 좋아요 해제 상태로 수렴하므로 실패로 보지 않는다.
 */
export async function unlikeProduct(userId: string, productId: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase
    .from("product_likes")
    .delete()
    .eq("user_id", userId)
    .eq("product_id", productId);

  if (error) throw error;
}
