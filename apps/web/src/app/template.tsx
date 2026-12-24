"use client";

import { useEffect, useState } from "react";

// The first page is there at once. Pages opened from it rise into place.
let arrived = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const [enter] = useState(() => arrived);
  useEffect(() => { arrived = true; }, []);
  return <div className={enter ? "page-enter" : undefined}>{children}</div>;
}
