import { useEffect } from 'react';

const SUFFIX = 'Propclop';

// Sets the browser tab title for the current page, e.g. "3BHK in Bandra West · Propclop".
// Pass null while data is loading to leave the previous title in place.
export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (title === null || title === undefined) return;
    document.title = title ? `${title} · ${SUFFIX}` : SUFFIX;
  }, [title]);
}
