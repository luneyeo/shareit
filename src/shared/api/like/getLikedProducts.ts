import { createClient } from "@/shared/lib/supabase/client";
import type { ProductListItem } from "@/shared/api/product/getGroupProducts";

export type LikedProductItem = ProductListItem & { groupId: string };
export type LikedProductCursor = { likedAt: string; productId: string };

/** 좋아요 목록 한 페이지. nextCursor가 null이면 마지막 페이지다. */
export type LikedProductPage = {
  items: LikedProductItem[];
  nextCursor: LikedProductCursor | null;
};

/** 한 번에 조회하는 상품 수. */
export const LIKED_PRODUCTS_PAGE_SIZE = 10;

type LikedProductRow = {
  created_at: string;
  product_id: string;
  products: {
    id: string;
    prd_name: string;
    price: number | null;
    image_url: string[] | null;
    tag: string[] | null;
    user_id: string;
    group_id: string;
  };
};

/**
 * 현재 사용자가 좋아요한 상품 한 페이지를 좋아요한 순서(최신순)로 조회
 */
export async function getLikedProducts(
  cursor?: LikedProductCursor | null
): Promise<LikedProductPage> {
  const supabase = createClient();

  let query = supabase
    .from("product_likes")
    .select(
      "created_at, product_id::text, products!inner(id::text, prd_name, price, image_url, tag, user_id, group_id::text)"
    )
    .order("created_at", { ascending: false })
    .order("product_id", { ascending: false })
    .limit(LIKED_PRODUCTS_PAGE_SIZE + 1);

  // 커서(직전 페이지의 마지막 행)보다 뒤에 오는 행만 이어서 가져온다.
  if (cursor) {
    query = query.or(
      `created_at.lt."${cursor.likedAt}",and(created_at.eq."${cursor.likedAt}",product_id.lt.${cursor.productId})`
    );
  }

  const { data, error } = await query.returns<LikedProductRow[]>();

  if (error) throw error;

  const rows = data ?? [];
  const hasMore = rows.length > LIKED_PRODUCTS_PAGE_SIZE;
  const pageRows = hasMore ? rows.slice(0, LIKED_PRODUCTS_PAGE_SIZE) : rows;

  const items = pageRows.map(({ products: product }) => ({
    id: product.id,
    prdName: product.prd_name,
    price: product.price,
    imageUrl: product.image_url,
    tag: product.tag,
    userId: product.user_id,
    groupId: product.group_id,
  }));

  const last = pageRows.at(-1);
  const nextCursor =
    hasMore && last ? { likedAt: last.created_at, productId: last.product_id } : null;

  return { items, nextCursor };
}
