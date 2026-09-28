import type { ReactNode } from "react";
import { MainContainer } from "../layout/MainContainer";

export function AuthScreen({
  step,
  title,
  description,
  icon,
  children,
}: {
  step?: string;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <MainContainer className="max-w-md px-5 py-7">
      <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
        {icon ? <div className="mb-4">{icon}</div> : null}
        {step ? (
          <p className="text-[11px] font-bold tracking-widest text-(--text-secondary) uppercase">
            {step}
          </p>
        ) : null}
        <h1 className="font-display mt-2 text-[22px] font-extrabold tracking-tight text-(--text-primary)">
          {title}
        </h1>
        {description ? (
          <div className="mt-2 text-sm leading-[1.45] text-(--text-secondary)">
            {description}
          </div>
        ) : null}
        {children ? <div className="mt-6 w-full text-left">{children}</div> : null}
      </div>
    </MainContainer>
  );
}
