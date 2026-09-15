export type PinSize = "xs" | "sm" | "md" | "lg";

export const pinIconClass: Record<PinSize, string> = {
  xs: "size-3.5",
  sm: "size-4 max-narrow:size-3.5",
  md: "size-5",
  lg: "size-6",
};
