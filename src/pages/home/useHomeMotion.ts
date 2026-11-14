/** Shared playback gates so the home page does not keep its own copies. */

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function watchReducedMotion(onChange: (reduced: boolean) => void): () => void {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onMedia = () => onChange(media.matches);
  media.addEventListener("change", onMedia);
  return () => media.removeEventListener("change", onMedia);
}

/** True only while `el` is on screen and the tab is visible. */
export function watchPlayback(
  el: Element,
  onChange: (active: boolean) => void,
  threshold = 0,
): () => void {
  let intersecting = false;
  let visible = !document.hidden;
  const publish = () => onChange(intersecting && visible);
  const observer = new IntersectionObserver(
    ([entry]) => {
      intersecting = entry?.isIntersecting ?? false;
      publish();
    },
    { threshold },
  );
  observer.observe(el);
  const onVisibility = () => {
    visible = !document.hidden;
    publish();
  };
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
