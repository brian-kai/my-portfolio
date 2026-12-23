/**
 * To lay out all of a page takes a phone some tenths of a second, in which it shows nothing. So while a
 * page opens, only its first screen is laid out: the sections further down have a guess for a height
 * ([data-opening] in styles/tokens.css). Once the first screen is there they are laid out too,
 * one after another while the browser has nothing else to do, or all at once when the reader does
 * something.
 */

/**
 * For the head, so that it is settled before anything is laid out. Not after a reload, Back or a link to
 * a section: the browser then goes to a place on the page, which has to be where it will stay.
 */
export const openingScript = `if (performance.getEntriesByType("navigation")[0]?.type === "navigate" && !location.hash) {
  const { dataset } = document.documentElement;
  dataset.opening = "";
  for (const type of ["pointerdown", "click", "keydown", "scroll"])
    addEventListener(type, () => delete dataset.opening, { capture: true, once: true, passive: true });
}`;

const nextFrame = () => new Promise((resolve) => window.requestAnimationFrame(resolve));
// Safari has no idle callbacks.
const idle = () => new Promise((resolve) => (window.requestIdleCallback ?? window.setTimeout)(resolve));

/** Lays out the sections that wait, if any do. */
export async function layOutTheRest() {
  const { dataset } = document.documentElement;
  if (dataset.opening === undefined) return;

  const sections = Array.from(document.querySelectorAll<HTMLElement>("main section"));
  await nextFrame();
  for (const section of sections) {
    await idle();
    if (dataset.opening === undefined) break;
    section.style.contentVisibility = "visible";
    section.getBoundingClientRect(); // so that it is laid out here, and not in one go with the next ones
  }
  delete dataset.opening;
  for (const { style } of sections) style.removeProperty("content-visibility");
}
