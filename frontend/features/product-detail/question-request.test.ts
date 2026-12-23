import { it, expect } from "vitest";
import { prepareQuestion } from "./question-request";
it("normalizes optional email and reuses an id only for the same submission", () => {
  const data = new FormData();
  data.set("question", "  How much? ");
  data.set("hasConsented", "on");
  const { state, body } = prepareQuestion(1, "en", data, null);
  expect(body).toMatchObject({
    question: "How much?",
    email: null,
    hasConsented: true,
  });
  expect(prepareQuestion(1, "en", data, state).state).toBe(state);
  expect(prepareQuestion(2, "en", data, state).state.requestId).not.toBe(
    state.requestId,
  );
  data.set("email", "a@example.com");
  expect(prepareQuestion(1, "en", data, state).state.requestId).not.toBe(
    state.requestId,
  );
});
