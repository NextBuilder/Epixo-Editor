"use client";

import { useEffect } from "react";

type Report = { epixoError?: (e: Error) => void };

// Shown in place of a page, or of the whole site, that could not be drawn.
export function Sorry({ error }: { error: Error }) {
  useEffect(() => { (window as unknown as Report).epixoError?.(error); }, [error]);
  return (
    <div className="wrap-narrow pt-28 text-center">
      <h1 className="t-display">This page could not load</h1>
      <p className="t-lead mt-3">Something went wrong on our side. Nothing you saved is lost.</p>
      <div className="mt-8 flex justify-center gap-3">
        <button className="btn btn-primary" onClick={() => location.reload()}>Try again</button>
        <a href="/" className="btn btn-quiet">Home</a>
      </div>
    </div>
  );
}
