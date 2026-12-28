import { createClient } from "@/shared/lib/supabase/client";

/**
 * 상품에 좋아요를 누른다. (product_likes에 행 추가)
 *
 * 자신이 속한 그룹의 상품에만 좋아요할 수 있다(RLS). 이미 좋아요한 상품이면
 * 복합 PK 충돌을 무시해, 중복 요청이 와도 좋아요 상태로 수렴하게 한다.
 */
export async function likeProduct(userId: string, productId: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase
    .from("product_likes")
    .upsert(
      { user_id: userId, product_id: productId },
      { onConflict: "user_id,product_id", ignoreDuplicates: true }
    );

  if (error) throw error;
}
