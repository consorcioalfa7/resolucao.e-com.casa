"use client";

import { useState } from "react";

export function ProductThumb({
  name,
  image,
}: {
  name: string;
  image: string | null;
}) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  if (!image || failed) {
    return (
      <div className="placeholder" aria-label={name}>
        {initials}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt={name} loading="lazy" onError={() => setFailed(true)} />
  );
}
