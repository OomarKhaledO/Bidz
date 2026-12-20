"use client";

import { useState } from "react";

type ListingPhotoProps = {
  src?: string;
  alt: string;
  ratio?: string;
  className?: string;
};

// A grey picture shown when the real photo is missing or the link is broken.
function makeFallback(alt: string): string {
  const label = encodeURIComponent(alt.slice(0, 28));
  return (
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600' viewBox='0 0 800 600'>" +
    "<rect width='800' height='600' fill='%23EAE4D8'/>" +
    "<path d='M0 470 L240 280 L450 430 L620 240 L800 410 L800 600 L0 600 Z' fill='%23D6CEC0'/>" +
    "<circle cx='610' cy='150' r='56' fill='%23C85A28' opacity='0.22'/>" +
    "<text x='44' y='552' font-family='Georgia,serif' font-size='26' fill='%235E5A52'>" + label + "</text></svg>"
  );
}

export default function ListingPhoto({ src, alt, ratio = "aspect-[4/3]", className = "" }: ListingPhotoProps) {
  const [failed, setFailed] = useState(false);

  let picture = makeFallback(alt);
  if (src && !failed) {
    picture = src;
  }

  return (
    <div className={"relative overflow-hidden bg-stone " + ratio + " " + className}>
      <img
        src={picture}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
