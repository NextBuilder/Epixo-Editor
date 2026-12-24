import Link from "@/components/link";

export default function NotFound() {
  return (
    <div className="wrap-narrow pt-28 text-center">
      <h1 className="t-display">This page is not here</h1>
      <p className="t-lead mt-3">It may have moved, or the project was unpublished.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn btn-quiet">Home</Link>
        <Link href="/community" className="btn btn-primary">Explore projects</Link>
      </div>
    </div>
  );
}
