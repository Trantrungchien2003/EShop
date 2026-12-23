"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveToApi, getSaveErrorMessage } from "@/lib/api/save-to-api";
import type { AdminQuestion } from "../types";

export function QuestionAction({ question }: { question: AdminQuestion }) {
  const router = useRouter();
  const [answer, setAnswer] = useState(question.answer ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (question.status === "rejected")
    return (
      <p className="max-w-sm break-words whitespace-pre-wrap">
        {question.answer ?? "—"}
      </p>
    );
  async function save(action: "answer" | "reject") {
    setBusy(true);
    setError(null);
    const result = await saveToApi(
      "PUT",
      "/api/admin/questions/" + question.id,
      {
        action,
        answer: action === "answer" ? answer.trim() : null,
        version: question.version,
      },
    );
    setBusy(false);
    if (result.status === "saved") router.refresh();
    else setError(getSaveErrorMessage(result));
  }
  return (
    <div className="min-w-64 space-y-2 whitespace-normal">
      <Textarea
        aria-label={"Câu trả lời cho " + question.askerName}
        maxLength={2000}
        value={answer}
        disabled={busy}
        onChange={(e) => setAnswer(e.target.value)}
      />
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={busy || !answer.trim()}
          onClick={() => save("answer")}
        >
          {question.status === "pending" ? "Trả lời" : "Lưu câu trả lời"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => save("reject")}
        >
          Từ chối
        </Button>
      </div>
    </div>
  );
}
