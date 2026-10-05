import type { ReactNode } from "react";
import { MainContainer } from "../../components/layout/MainContainer";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  useDocumentTitle(formatPageTitle(title));

  return (
    <MainContainer className="max-w-2xl px-4 py-6">
      <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-(--text-secondary)">Updated {updated}</p>
      <div className="[&_h2]:font-display mt-6 space-y-6 text-sm leading-relaxed text-(--text-primary) [&_h2]:text-base [&_h2]:font-semibold [&_h2]:tracking-tight [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </MainContainer>
  );
}
