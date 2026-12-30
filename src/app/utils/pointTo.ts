const starts = (s: string | null | undefined, find: string) => !!s && s.trim().toLowerCase().startsWith(find);

/** The control whose own words start with `find`, in whatever panel is open. */
function look(find: string, root: ParentNode): HTMLElement | null {
  const names = [...root.querySelectorAll<HTMLElement>('[aria-label], label, h3, button, p, span')].filter(el => el.getClientRects().length > 0 && el.getAttribute('role') !== 'dialog');
  const hit = names.find(el => starts(el.getAttribute('aria-label'), find) || (starts(el.textContent, find) && el.textContent!.trim().length < find.length + 60));
  return hit ? hit.closest<HTMLElement>('[data-slider-row]') ?? hit : null;
}

/** Once a panel has opened: brings a control into view and marks it for a moment. The panel may still be loading, so it keeps trying
 *  for two seconds. `section` is an effect whose settings may be folded away: they are opened first. */
export function pointTo(find: string, section?: string): void {
  const want = find.toLowerCase(), until = performance.now() + 2000;
  const attempt = () => {
    const scope = (section && document.querySelector(`[data-effect-section="${section}"]`)) || null;
    const fold = scope?.querySelector<HTMLButtonElement>('button[aria-expanded="false"]:not([aria-label])');
    if (fold) { fold.click(); window.setTimeout(attempt, 60); return; }
    let el: HTMLElement | null = null;
    for (const root of scope ? [scope] : document.querySelectorAll('[role="dialog"]')) { el = look(want, root); if (el) break; }
    if (!el) { if (performance.now() < until) window.setTimeout(attempt, 80); return; }
    el.scrollIntoView({ block: 'center' });
    el.classList.remove('wav-point');
    void el.offsetWidth;
    el.classList.add('wav-point');
    const target = el;
    window.setTimeout(() => target.classList.remove('wav-point'), 1800);
  };
  window.setTimeout(attempt, 60);
}
