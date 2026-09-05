import { useEffect } from "react";
import { DEFAULT_TITLE } from "./site";

export function useDocumentTitle(title?: string): void {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title?.trim() ? title : DEFAULT_TITLE;

    return () => {
      document.title = previousTitle;
    };
  }, [title]);
}
