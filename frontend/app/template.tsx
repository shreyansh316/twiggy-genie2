/** Re-mounts on route changes: the page fades and rises in. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
