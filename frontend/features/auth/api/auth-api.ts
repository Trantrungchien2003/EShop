export type SignInResult =
  "success" | "wrongCredentials" | "tooManyAttempts" | "failed";

/** The API sets the session cookie itself. JavaScript cannot read it. */
export async function signIn(
  email: string,
  password: string,
): Promise<SignInResult> {
  try {
    const response = await fetch("/api/auth/sign-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (response.ok) return "success";
    // 400 means the email or password cannot be valid, for example because it is too long.
    if (response.status === 400 || response.status === 401) {
      return "wrongCredentials";
    }
    return response.status === 429 ? "tooManyAttempts" : "failed";
  } catch {
    return "failed";
  }
}

/** @returns False when the session may still be open. */
export async function signOut(): Promise<boolean> {
  try {
    const response = await fetch("/api/auth/sign-out", { method: "POST" });
    return response.ok;
  } catch {
    return false;
  }
}
