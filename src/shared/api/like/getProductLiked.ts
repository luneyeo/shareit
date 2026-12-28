import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * 현재 로그인한 사용자가 특정 상품에 좋아요를 눌렀는지 조회한다.
 *
 * product_likes에 해당 상품 행이 있으면 좋아요 상태다.
 * 실패 시 에러를 throw해 query의 isError로 처리할 수 있게 한다.
 *
 * Supabase 클라이언트를 인자로 받아 브라우저(클라이언트 훅)·서버(프리페치) 양쪽에서 재사용한다.
 */
export async function getProductLiked(
  supabase: SupabaseClient,
  productId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from("product_likes")
    .select("product_id")
    .eq("product_id", productId)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}
