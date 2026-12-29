import { ReactNode } from "react";

/**
 * 화면 머리.
 * 메뉴명은 상단 탭에 이미 있으므로 화면에는 다시 쓰지 않습니다(제목은 화면 읽기 프로그램용으로만 둠).
 * 보조 정보(건수·기준)와 단추만 한 줄로 붙여 아래 내용이 위로 올라오게 합니다.
 */
export default function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  breadcrumb?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  if (!subtitle && !actions) return <h1 className="sr-only">{title}</h1>;
  return (
    <div className="page-head compact">
      <div>
        <h1 className="sr-only">{title}</h1>
        {subtitle && <span className="page-sub">{subtitle}</span>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
