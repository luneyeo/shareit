"use client";

import LogoutButton from "@/features/auth/ui/LogoutButton";
import { useGroupDialog } from "@/features/dashboard/hooks/useGroupDialog";
import { useMyPageSections } from "@/features/mypage/hooks/useMyPageSections";
import MyPageSection from "@/features/mypage/ui/MyPageSection";
import Divider from "@/shared/ui/divider/Divider";
import PageHeader from "@/shared/ui/page-header/PageHeader";

/**
 * 사용자 개인 정보 및 설정을 관리하는 마이페이지 컴포넌트
 *
 * @example
 * import { MyPage } from '@/views/mypage'
 * export default MyPage
 */
export function MyPage() {
  const { openJoin, dialogElement } = useGroupDialog();
  const { sections } = useMyPageSections({ joinGroup: openJoin });

  return (
    <>
      <PageHeader title="마이페이지" />
      {sections.map((section, index) => (
        <div key={section.title}>
          {index > 0 && <Divider className="h-0.5" />}
          <MyPageSection title={section.title} items={section.items} />
        </div>
      ))}
      <Divider className="h-2" />
      <div className="p-5">
        <LogoutButton />
      </div>
      {dialogElement}
    </>
  );
}
