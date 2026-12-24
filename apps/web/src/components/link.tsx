"use client";

import NextLink from "next/link";
import { useState, type ComponentProps } from "react";

// Loads the next page when someone points at, touches or tabs to a link, instead of loading every link in view.
export default function Link({ onPointerEnter, onTouchStart, onFocus, ...props }: ComponentProps<typeof NextLink>) {
  const [near, setNear] = useState(false);
  return (
    <NextLink
      {...props}
      prefetch={near ? null : false}
      onPointerEnter={e => { setNear(true); onPointerEnter?.(e); }}
      onTouchStart={e => { setNear(true); onTouchStart?.(e); }}
      onFocus={e => { setNear(true); onFocus?.(e); }}
    />
  );
}
