// Shown at once when someone opens one of their own pages. Public pages have none: with one, a page that fails or does not
// exist would still answer "all is well", and visitors would share it.
export default function Loading() {
  return (
    <div className="wrap pt-12 sm:pt-16" role="status" aria-label="Loading">
      <span className="shimmer block h-10 w-56 rounded-xl" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map(k => <span key={k} className="shimmer block aspect-[4/3] rounded-3xl" />)}</div>
    </div>
  );
}
