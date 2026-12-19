
import Image from "next/image";

type BidzLogoProps = {
  size?: number;
  showWordmark?: boolean;
  className?: string;
};

export default function BidzLogo({
  size = 100,
  showWordmark = true,
  className = ""
}: BidzLogoProps) {
  return (
    <div className={`inline-flex items-center gap-0 select-none ${className}`}>
      <Image
        src="/images/bidz-logo.png"
        alt="Bidz logo"
        width={size}
        height={size}
        className="shrink-0 object-contain"
        style={{
          width: `${size}px`,
          height: `${size}px`
        }}
      />

      {showWordmark && (
        <span className="text-xl tracking-tight font-semibold font-display">
          <span style={{ color: "#2A5B40" }}>Bid</span>
          <span style={{ color: "#C85A2B" }}>z</span>
        </span>
      )}
    </div>
  );
}
