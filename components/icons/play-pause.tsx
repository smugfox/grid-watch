/** Lucide "play" and "pause" (ISC license), filled. Decorative: the button has the name. */
export function PlayPause({ playing, className }: { playing: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      {playing ? (
        <path d="M5 3h5v18H5zM14 3h5v18h-5z" />
      ) : (
        <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />
      )}
    </svg>
  );
}
