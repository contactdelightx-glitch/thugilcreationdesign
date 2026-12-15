import { useEffect } from 'react';

export const SITE = 'Thugil Creation';

/** the text on the browser tab: "Page · Thugil Creation" (just the site name when there is no page text) */
export function useTitle(text) {
  useEffect(() => { document.title = text ? `${text} · ${SITE}` : SITE; }, [text]);
}
