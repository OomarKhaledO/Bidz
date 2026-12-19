import { Suspense } from "react";
import ChattingScreen from "@/components/ChattingScreen";

// Next.js needs a page that reads the URL to sit inside a Suspense box.
export default function ChattingPage() {
  return (
    <Suspense fallback={null}>
      <ChattingScreen conversationId="" />
    </Suspense>
  );
}
