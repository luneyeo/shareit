import type { ProductDetail } from "@/features/dashboard/types";
import ProductComment from "./ProductComment";
import ProductImage from "./ProductImage";
import ProductInfo from "./ProductInfo";
import ProductLikeButton from "./ProductLikeButton";
import ProductMeta from "./ProductMeta";

/** 상세 본문 렌더에 필요한 상품 필드. 실제 상품(ProductDetail)과 데모 상품(DemoProduct) 모두 만족한다. */
type ProductDetailContentData = Pick<
  ProductDetail,
  "imageUrl" | "prdName" | "brandName" | "price" | "recommender" | "store" | "description" | "tag"
>;

type ProductDetailContentProps = {
  /** 표시할 상품 */
  product: ProductDetailContentData;
  /** 현재 사용자가 이 상품에 좋아요를 눌렀는지 여부 */
  isLiked: boolean;
  /** 좋아요 토글 클릭 핸들러 */
  onToggleLike: () => void;
};

/**
 * 상품 상세 페이지의 본문(레이아웃) 컴포넌트입니다.
 *
 * 상품 사진 · 브랜드/상품 정보(+ 오른쪽 좋아요 버튼) · 추천인/구매처 · 코멘트 영역을 쌓습니다.
 * 실제 상세 페이지와 데모 상세 페이지가 같은 화면을 공유하도록, 레이아웃은 이 컴포넌트에만 둡니다.
 * 데이터 조회·좋아요 저장 여부 등 동작의 차이는 각 페이지가 props로 주입합니다.
 *
 * - `product`: 표시할 상품
 * - `isLiked`: 좋아요 여부
 * - `onToggleLike`: 좋아요 토글 클릭 핸들러 (실제: DB 저장, 데모: 화면 상태만 토글)
 *
 * @example
 * <ProductDetailContent product={product} isLiked={isLiked} onToggleLike={handleToggleLike} />
 */
export default function ProductDetailContent({
  product,
  isLiked,
  onToggleLike,
}: ProductDetailContentProps) {
  return (
    <>
      <ProductImage imageUrl={product.imageUrl} prdName={product.prdName} />
      <div className="flex flex-col gap-4 p-4.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <ProductInfo
              brandName={product.brandName}
              prdName={product.prdName}
              price={product.price}
            />
          </div>
          <ProductLikeButton isLiked={isLiked} onToggle={onToggleLike} />
        </div>
        <hr className="border-gray-200" />
        <ProductMeta recommender={product.recommender ?? "알 수 없음"} store={product.store} />
        <hr className="border-gray-200" />
        <ProductComment description={product.description} tag={product.tag} />
      </div>
    </>
  );
}
