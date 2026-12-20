"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { listings } from "@/api";
import { useApp } from "@/state/AppContext";
import type { Listing } from "@/types";

type ListingQuestionsProps = {
  item: Listing;
  isOwner: boolean;
  onChanged: () => void;
};

const inputStyle = "flex-1 px-3 py-2 text-xs bg-ivory border border-line focus:outline-none focus:border-ink";
const buttonStyle = "px-3.5 py-2 text-xs border border-ink hover:bg-ink hover:text-ivory transition-colors";

// Public questions and answers. Anyone signed in can ask. Only the seller can answer.
export default function ListingQuestions({ item, isOwner, onChanged }: ListingQuestionsProps) {
  const router = useRouter();
  const { currentUser, showToast } = useApp();
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});

  async function handleAsk(event: FormEvent) {
    event.preventDefault();
    if (currentUser === null) {
      router.push("/auth");
      return;
    }
    const text = question.trim();
    if (text === "") {
      return;
    }
    try {
      await listings.askQuestion(item.id, text);
      showToast("Question posted.");
      setQuestion("");
      onChanged();
    } catch (err) {
      if (err instanceof Error) {
        showToast(err.message, "warn");
      }
    }
  }

  async function handleAnswer(questionId: string) {
    let text = "";
    if (answers[questionId]) {
      text = answers[questionId].trim();
    }
    if (text === "") {
      return;
    }
    try {
      await listings.answerQuestion(item.id, questionId, text);
      showToast("Answer posted.");
      setAnswers({ ...answers, [questionId]: "" });
      onChanged();
    } catch (err) {
      if (err instanceof Error) {
        showToast(err.message, "warn");
      }
    }
  }

  return (
    <section className="border border-line bg-paper p-5 space-y-4">
      <h2 className="font-display text-lg">Questions &amp; answers</h2>

      {item.qa.length === 0 && <p className="text-xs text-muted">No questions yet. Ask about condition, accessories or the meetup.</p>}

      <div className="space-y-4">
        {item.qa.map((q) => (
          <div key={q.id} className="border-l-2 border-clay pl-3 text-xs space-y-1">
            <p className="font-medium">{q.author}: “{q.question}”</p>

            {q.answer && <p className="text-muted">Seller: {q.answer}</p>}

            {!q.answer && isOwner && (
              <div className="flex gap-2 pt-1">
                <input
                  aria-label="Your answer"
                  value={answers[q.id] || ""}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  placeholder="Answer publicly..."
                  className={inputStyle}
                />
                <button onClick={() => handleAnswer(q.id)} className={buttonStyle}>Answer</button>
              </div>
            )}

            {!q.answer && !isOwner && <p className="text-muted italic">Awaiting seller reply.</p>}
          </div>
        ))}
      </div>

      {!isOwner && (
        <form onSubmit={handleAsk} className="flex gap-2 pt-2">
          <input
            aria-label="Ask a question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about condition, accessories, or meetup..."
            className={inputStyle}
          />
          <button type="submit" className={buttonStyle}>Post</button>
        </form>
      )}
    </section>
  );
}
