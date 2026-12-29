"use client";

import {
  MYPAGE_SECTIONS,
  type MyPageMenuAction,
  type MyPageMenuData,
} from "@/features/mypage/constants/sections";
import type { MyPageMenuItemProps } from "@/features/mypage/ui/MyPageMenuItem";

/** 동작 식별자와 실제 핸들러가 연결된, 렌더링 가능한 섹션 데이터. */
interface ResolvedMyPageSection {
  title: string;
  items: MyPageMenuItemProps[];
}

/**
 * 마이페이지 섹션 설정(`MYPAGE_SECTIONS`)의 동작 식별자를 실제 핸들러로 연결해
 * 렌더링 가능한 형태로 돌려주는 훅.
 *
 * 핸들러는 호출하는 페이지가 넘긴다. (그룹 입장 다이얼로그는 dashboard feature의 훅이라 views에서 조립한다.)
 *
 * @example
 * const { openJoin, dialogElement } = useGroupDialog();
 * const { sections } = useMyPageSections({ joinGroup: openJoin });
 * sections.map((s) => <MyPageSection {...s} />)
 * {dialogElement}
 */
export function useMyPageSections(actionHandlers: Record<MyPageMenuAction, () => void>) {
  const toItemProps = (item: MyPageMenuData): MyPageMenuItemProps =>
    "action" in item
      ? { type: "button", label: item.label, onClick: actionHandlers[item.action] }
      : item;

  const sections: ResolvedMyPageSection[] = MYPAGE_SECTIONS.map((section) => ({
    title: section.title,
    items: section.items.map(toItemProps),
  }));

  return { sections };
}
