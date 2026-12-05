// Preview only: the preview runs inside the artifact viewer's frame, so the embed check (src/components/EmbedGuard.tsx)
// is swapped for a pass-through here.
export function EmbedGuard({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
