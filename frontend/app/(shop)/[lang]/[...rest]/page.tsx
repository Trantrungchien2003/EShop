import { notFound } from "next/navigation";

// This route never renders content, so there is no instant navigation to validate.
export const instant = false;

/** Sends unknown customer URLs to the translated not-found page. */
export default function UnknownPage() {
  notFound();
}
