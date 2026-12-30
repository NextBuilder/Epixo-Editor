"use client";

import "./globals.css";
import { Sorry } from "@/components/sorry";

// In place of everything, for a fault in the frame around the pages.
export default function GlobalError({ error }: { error: Error }) {
  return <html lang="en"><head><title>Something went wrong · Epixo</title></head><body className="min-h-dvh"><Sorry error={error} /></body></html>;
}
