import Link from "next/link";

export default function NotFound() {
  return (
    <div className="text-center space-y-3 py-16">
      <h1 className="font-display text-3xl">Page not found</h1>
      <Link href="/" className="text-sm text-clay hover:underline">Back to Home</Link>
    </div>
  );
}
