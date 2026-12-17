import React, { useEffect, useState } from 'react';
import { PhotoPlaceholder } from '../shared/PhotoPlaceholder';

function Arrow({ dir, onClick, className = '' }: { dir: 'prev' | 'next'; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      aria-label={dir === 'prev' ? 'Previous photo' : 'Next photo'}
      className={`absolute top-1/2 -translate-y-1/2 ${dir === 'prev' ? 'left-3' : 'right-3'} w-10 h-10 rounded-full bg-white/90 hover:bg-white text-gray-900 shadow flex items-center justify-center transition-colors ${className}`}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={dir === 'prev' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
      </svg>
    </button>
  );
}

// Listing photos: main image with arrows and a counter, thumbnails, keyboard arrows,
// and a full-screen view. Badges (e.g. "Verified") are passed in as an overlay.
export function PhotoGallery({ photos, title, overlay }: { photos: string[]; title: string; overlay?: React.ReactNode }) {
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const count = photos.length;
  const go = (delta: number) => setIndex((i) => (i + delta + count) % count);

  useEffect(() => setIndex(0), [photos]);

  useEffect(() => {
    if (count < 2 && !fullscreen) return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return; // don't hijack typing or sliders
      if (e.key === 'ArrowLeft' && count > 1) go(-1);
      else if (e.key === 'ArrowRight' && count > 1) go(1);
      else if (e.key === 'Escape') setFullscreen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [count, fullscreen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [fullscreen]);

  if (count === 0) {
    return (
      <div className="relative aspect-[16/9] rounded-lg overflow-hidden mb-6">
        {overlay}
        <PhotoPlaceholder />
      </div>
    );
  }

  return (
    <>
      <div className="relative aspect-[16/9] rounded-lg overflow-hidden mb-2 bg-gray-100 group">
        {overlay}
        <button type="button" onClick={() => setFullscreen(true)} className="w-full h-full block cursor-zoom-in" aria-label="View photos full screen">
          <img src={photos[index]} alt={`${title} — photo ${index + 1} of ${count}`} className="w-full h-full object-cover" />
        </button>
        {count > 1 && (
          <>
            <Arrow dir="prev" onClick={() => go(-1)} className="sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100" />
            <Arrow dir="next" onClick={() => go(1)} className="sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100" />
            <span className="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-medium px-2.5 py-1 rounded-full" aria-live="polite">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {photos.map((url, i) => (
            <button
              key={`${i}-${url}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={i === index}
              className={`w-20 h-16 shrink-0 rounded-md overflow-hidden border-2 transition-colors ${i === index ? 'border-brand-900' : 'border-transparent opacity-80 hover:opacity-100'}`}
            >
              <img src={url} alt="" loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {count === 1 && <div className="mb-6" />}

      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} photos`}
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
          onClick={() => setFullscreen(false)}
        >
          <img
            src={photos[index]}
            alt={`${title} — photo ${index + 1} of ${count}`}
            className="max-w-[94vw] max-h-[86vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          {count > 1 && (
            <>
              <Arrow dir="prev" onClick={() => go(-1)} />
              <Arrow dir="next" onClick={() => go(1)} />
            </>
          )}
          <span className="absolute bottom-5 left-1/2 -translate-x-1/2 text-white/80 text-sm">{index + 1} / {count}</span>
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Close full-screen photos"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white text-2xl leading-none"
            autoFocus
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
