"use client";

import { useState } from "react";

import { TextField } from "@/components/text-field";
import { createSlug, SLUG_MAX_LENGTH, SLUG_PATTERN } from "@/lib/slug";

type NameSlugFieldsProps = {
  prefix?: string;
  nameLabel: string;
  defaultName?: string;
  defaultSlug?: string;
  nameMaxLength?: number;
  slugMaxLength?: number;
  nameError?: string;
  slugError?: string;
  isSlugTaken?: boolean;
};

const SLUG_RULE = "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang";

export function NameSlugFields({
  prefix = "",
  nameLabel,
  defaultName = "",
  defaultSlug = "",
  nameMaxLength,
  slugMaxLength = SLUG_MAX_LENGTH,
  nameError,
  slugError: validationError,
  isSlugTaken = false,
}: NameSlugFieldsProps) {
  const canFollowName = defaultSlug === "";
  const [slug, setSlug] = useState(defaultSlug);
  const [followName, setFollowName] = useState(canFollowName);
  const [prevErrors, setPrevErrors] = useState({
    isSlugTaken,
    validationError,
  });
  const [dismissedSlugError, setDismissedSlugError] = useState(false);

  if (
    isSlugTaken !== prevErrors.isSlugTaken ||
    validationError !== prevErrors.validationError
  ) {
    setPrevErrors({ isSlugTaken, validationError });
    setDismissedSlugError(false);
  }

  const slugHint = defaultSlug
    ? `${SLUG_RULE}. Đổi đường dẫn sẽ làm link cũ không mở được.`
    : `${SLUG_RULE}.`;
  // Both errors are the server's answer about the slug it was sent, so changing the slug hides them.
  const hasServerError = isSlugTaken || validationError !== undefined;
  const slugError = dismissedSlugError
    ? undefined
    : isSlugTaken
      ? "Đường dẫn này đã được dùng."
      : validationError;

  function handleNameChange(nextName: string) {
    if (!followName) return;
    setSlug(createSlug(nextName, slugMaxLength));
    if (hasServerError) setDismissedSlugError(true);
  }

  function handleSlugChange(nextSlug: string) {
    setSlug(nextSlug);
    setFollowName(canFollowName && nextSlug === "");
    if (hasServerError) setDismissedSlugError(true);
  }

  return (
    <div className="space-y-4">
      <TextField
        label={nameLabel}
        name={`${prefix}name`}
        defaultValue={defaultName}
        maxLength={nameMaxLength}
        error={nameError}
        required
        onChange={(event) => handleNameChange(event.target.value)}
      />
      <TextField
        label="Đường dẫn"
        name={`${prefix}slug`}
        value={slug}
        required
        pattern={SLUG_PATTERN}
        maxLength={slugMaxLength}
        title={SLUG_RULE}
        hint={slugHint}
        error={slugError}
        onChange={(event) => handleSlugChange(event.target.value)}
      />
    </div>
  );
}
