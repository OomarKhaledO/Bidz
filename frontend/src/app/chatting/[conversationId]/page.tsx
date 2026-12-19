import { Suspense } from "react";
import ChattingScreen from "@/components/ChattingScreen";

type ChattingConversationPageProps = {
  params: { conversationId: string };
};

export default function ChattingConversationPage({ params }: ChattingConversationPageProps) {
  return (
    <Suspense fallback={null}>
      <ChattingScreen conversationId={params.conversationId} />
    </Suspense>
  );
}
