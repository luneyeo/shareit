/**
 * 여러 feature에서 함께 쓰는 사용자 노출 문구.
 * 입장 코드 입장은 랜딩(CTA 배너)과 대시보드(OAuth 콜백 이후 안내) 양쪽에서 안내하므로 여기에 둔다.
 */
export const INVITE_MESSAGE = {
  JOIN: {
    INVALID: "입장 코드를 다시 확인해 주세요.",
    ERROR: "일시적인 오류로 입장하지 못했어요. 다시 시도해 주세요.",
  },
} as const;
