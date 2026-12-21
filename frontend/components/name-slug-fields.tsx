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
  isSlugTaken?: boolean;
};

const SLUG_RULE = "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang";

export function NameSlugFields({
  prefix = "",
  nameLabel,
  defaultName = "",
  defaultSlug = "",
  nameMaxLength,
  isSlugTaken = false,
}: NameSlugFieldsProps) {
  const canFollowName = defaultSlug === "";
  const [slug, setSlug] = useState(defaultSlug);
  const [followName, setFollowName] = useState(canFollowName);
  const [prevIsSlugTaken, setPrevIsSlugTaken] = useState(isSlugTaken);
  const [dismissedSlugError, setDismissedSlugError] = useState(false);

  if (isSlugTaken !== prevIsSlugTaken) {
    setPrevIsSlugTaken(isSlugTaken);
    setDismissedSlugError(false);
  }

  const slugHint = defaultSlug
    ? `${SLUG_RULE}. Đổi đường dẫn sẽ làm link cũ không mở được.`
    : `${SLUG_RULE}.`;
  const slugError =
    isSlugTaken && !dismissedSlugError ? "Đường dẫn này đã được dùng." : null;

  function handleNameChange(nextName: string) {
    if (!followName) return;
    setSlug(createSlug(nextName));
    if (isSlugTaken) setDismissedSlugError(true);
  }

  function handleSlugChange(nextSlug: string) {
    setSlug(nextSlug);
    setFollowName(canFollowName && nextSlug === "");
    if (isSlugTaken) setDismissedSlugError(true);
  }

  return (
    <div className="space-y-4">
      <TextField
        label={nameLabel}
        name={`${prefix}name`}
        defaultValue={defaultName}
        maxLength={nameMaxLength}
        required
        onChange={(event) => handleNameChange(event.target.value)}
      />
      <TextField
        label="Đường dẫn"
        name={`${prefix}slug`}
        value={slug}
        required
        pattern={SLUG_PATTERN}
        maxLength={SLUG_MAX_LENGTH}
        title={SLUG_RULE}
        hint={slugHint}
        error={slugError}
        onChange={(event) => handleSlugChange(event.target.value)}
      />
    </div>
  );
}
