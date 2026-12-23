import { createClient } from "@/shared/lib/supabase/client";

/**
 * 사용자가 특정 상품에 좋아요를 눌렀는지 조회한다.
 *
 * product_likes에 (userId, productId) 행이 있으면 좋아요 상태다.
 * 실패 시 에러를 throw해 query의 isError로 처리할 수 있게 한다.
 */
export async function getProductLiked(userId: string, productId: string): Promise<boolean> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("product_likes")
    .select("product_id")
    .eq("user_id", userId)
    .eq("product_id", productId)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}
