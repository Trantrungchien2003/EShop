export type SignInResult =
  "success" | "wrongCredentials" | "tooManyAttempts" | "failed";

export type ChangePasswordResult =
  | { status: "saved" }
  | { status: "invalid"; errors: Record<string, string[]> }
  | { status: "signedOut" | "forbidden" | "tooManyAttempts" | "failed" };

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

/** Changes the signed-in staff member's password and refreshes the current session cookie. */
export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  try {
    const response = await fetch("/api/auth/password", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (response.ok) return { status: "saved" };
    if (response.status === 400) {
      const payload = (await response.json()) as {
        errors?: Record<string, string[]>;
      };
      return { status: "invalid", errors: payload.errors ?? {} };
    }
    if (response.status === 401) return { status: "signedOut" };
    if (response.status === 403) return { status: "forbidden" };
    if (response.status === 429) return { status: "tooManyAttempts" };
    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}
