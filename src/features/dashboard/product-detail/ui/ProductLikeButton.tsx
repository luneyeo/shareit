"use client";

import { useCallback, useState } from "react";
import Lottie from "react-lottie-player";
import { IcHeartFilled, IcHeartOutlined } from "@/shared/assets/icons";
import heartAnimation from "@/shared/assets/lottie/lottie-heart.json";

/** lottie-heart.json의 마지막 프레임(채운 하트). 재생 구간(ip~op) 기준 상대 프레임이다. */
const LIKED_FRAME = heartAnimation.op - heartAnimation.ip - 1;
/** 첫 프레임(빈 하트) */
const UNLIKED_FRAME = 0;

type ProductLikeButtonProps = {
  /** 현재 사용자가 이 상품에 좋아요를 눌렀는지 여부 */
  isLiked: boolean;
  /** 좋아요 토글 클릭 핸들러 */
  onToggle: () => void;
};

/**
 * 상품 상세 페이지의 좋아요(하트) 토글 버튼입니다.
 *
 * 상품 정보(`ProductInfo`) 영역 오른쪽에 배치
 * 스크린리더에는 `aria-label`·`aria-pressed`로 이름과 눌림 상태를 전달
 *
 * - `isLiked`: 좋아요 여부
 * - `onToggle`: 좋아요 토글 클릭 핸들러
 *
 * @example
 * <ProductLikeButton isLiked={isLiked} onToggle={handleToggleLike} />
 */
export default function ProductLikeButton({ isLiked, onToggle }: ProductLikeButtonProps) {
  const [shouldAnimate, setShouldAnimate] = useState(false);
  const [isLottieReady, setIsLottieReady] = useState(false);
  const handleLottieLoad = useCallback(() => {
    requestAnimationFrame(() => setIsLottieReady(true));
  }, []);

  const handleClick = () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 좋아요로 바뀌는 클릭에서만 재생한다. (취소는 빈 하트로 바로 전환)
    setShouldAnimate(!isLiked && !prefersReducedMotion);
    onToggle();
  };

  const isPlaying = isLiked && shouldAnimate;

  return (
    <button
      type="button"
      aria-label="좋아요"
      aria-pressed={isLiked}
      onClick={handleClick}
      className="relative flex h-7 w-7 shrink-0 items-center justify-center transition-transform active:scale-90"
    >
      <Lottie
        animationData={heartAnimation}
        play={isPlaying}
        goTo={isLiked && !isPlaying ? LIKED_FRAME : UNLIKED_FRAME}
        loop={false}
        onLoad={handleLottieLoad}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 h-[320%] w-[320%] -translate-x-1/2 -translate-y-1/2"
      />
      {!isLottieReady &&
        (isLiked ? (
          <IcHeartFilled aria-hidden className="h-full w-full text-primary-600" />
        ) : (
          <IcHeartOutlined aria-hidden className="h-full w-full" />
        ))}
    </button>
  );
}
