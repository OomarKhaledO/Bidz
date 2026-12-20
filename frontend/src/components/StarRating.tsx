import { Star } from "lucide-react";

type StarRatingProps = {
  value: number;
  size?: string;
};

// Five stars, filled up to the rounded rating.
export default function StarRating({ value, size = "w-3.5 h-3.5" }: StarRatingProps) {
  const stars = [];
  for (let n = 1; n <= 5; n++) {
    let look = "text-line";
    if (n <= Math.round(value)) {
      look = "text-amber fill-amber";
    }
    stars.push(<Star key={n} className={size + " " + look} />);
  }
  return (
    <span className="inline-flex" role="img" aria-label={value + " out of 5 stars"}>
      {stars}
    </span>
  );
}
