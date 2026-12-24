"use client";

import { CheckCircle2Icon, EyeIcon, EyeOffIcon } from "lucide-react";
import { useId, useRef, useState, type FormEvent, type RefObject } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";

import { changePassword } from "../api/auth-api";
import {
  CHANGE_PASSWORD_FIELD_ORDER,
  MAX_PASSWORD_LENGTH,
  readChangePasswordErrors,
  validateChangePassword,
  type ChangePasswordFieldErrors,
  type ChangePasswordFieldName,
  type ChangePasswordValues,
} from "../change-password-validation";

type ChangePasswordFormProps = {
  email: string;
  roles: Role[];
};

const EMPTY_VALUES: ChangePasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

type PasswordInputFieldProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  label: string;
  name: ChangePasswordFieldName;
  autoComplete: string;
  value: string;
  visible: boolean;
  disabled: boolean;
  hint?: string;
  error?: string;
  onChange: (value: string) => void;
  onToggleVisibility: () => void;
};

function PasswordInputField({
  inputRef,
  label,
  name,
  autoComplete,
  value,
  visible,
  disabled,
  hint,
  error,
  onChange,
  onToggleVisibility,
}: PasswordInputFieldProps) {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className="space-y-2">
      <Label htmlFor={fieldId}>{label}</Label>
      <div className="relative">
        <Input
          ref={inputRef}
          id={fieldId}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          maxLength={MAX_PASSWORD_LENGTH}
          disabled={disabled}
          value={value}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className="min-h-10 pr-11 sm:min-h-8 sm:pr-10"
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={
            visible
              ? `Ẩn ${label.toLowerCase()}`
              : `Hiện ${label.toLowerCase()}`
          }
          aria-pressed={visible}
          onClick={onToggleVisibility}
          className="absolute top-1/2 right-0.5 flex min-h-10 min-w-10 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 sm:min-h-7 sm:min-w-8"
        >
          {visible ? (
            <EyeOffIcon className="size-4" aria-hidden="true" />
          ) : (
            <EyeIcon className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {hint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function ChangePasswordForm({ email, roles }: ChangePasswordFormProps) {
  const [values, setValues] = useState<ChangePasswordValues>(EMPTY_VALUES);
  const [visible, setVisible] = useState<
    Record<ChangePasswordFieldName, boolean>
  >({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [fieldErrors, setFieldErrors] = useState<ChangePasswordFieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const currentRef = useRef<HTMLInputElement>(null);
  const newRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const roleLabels = roles.map((role) => ROLE_LABELS[role]).join(", ");

  function focusFirstError(errors: ChangePasswordFieldErrors) {
    const refs: Record<ChangePasswordFieldName, HTMLInputElement | null> = {
      currentPassword: currentRef.current,
      newPassword: newRef.current,
      confirmPassword: confirmRef.current,
    };

    for (const fieldName of CHANGE_PASSWORD_FIELD_ORDER) {
      if (errors[fieldName]) {
        refs[fieldName]?.focus();
        return;
      }
    }
  }

  function handleFieldChange(
    fieldName: ChangePasswordFieldName,
    value: string,
  ) {
    setValues((previous) => ({ ...previous, [fieldName]: value }));
    if (saved) setSaved(false);
    if (generalError) setGeneralError(null);
    if (fieldErrors[fieldName]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[fieldName];
        return next;
      });
    }
  }

  function toggleVisibility(fieldName: ChangePasswordFieldName) {
    setVisible((previous) => ({
      ...previous,
      [fieldName]: !previous[fieldName],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const validationErrors = validateChangePassword(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setGeneralError(null);
      setSaved(false);
      focusFirstError(validationErrors);
      return;
    }

    setSaving(true);
    setFieldErrors({});
    setGeneralError(null);
    setSaved(false);

    const result = await changePassword(
      values.currentPassword,
      values.newPassword,
    );
    setSaving(false);

    if (result.status === "saved") {
      setValues(EMPTY_VALUES);
      setVisible({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
      });
      setSaved(true);
      return;
    }

    const mapped = readChangePasswordErrors(result);
    setGeneralError(mapped.general);
    setFieldErrors(mapped.fields);
    focusFirstError(mapped.fields);
  }

  return (
    <div className="max-w-lg space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">
          Tài khoản của tôi
        </h1>
        <p className="text-sm break-all text-muted-foreground">
          {email}
          {roleLabels ? ` · ${roleLabels}` : ""}
        </p>
      </div>

      <section className="rounded-lg border border-border p-4 sm:p-6">
        <h2 className="mb-4 text-base font-semibold">Đổi mật khẩu</h2>

        <form
          method="post"
          noValidate
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <PasswordInputField
            inputRef={currentRef}
            label="Mật khẩu hiện tại"
            name="currentPassword"
            autoComplete="current-password"
            value={values.currentPassword}
            visible={visible.currentPassword}
            disabled={saving}
            error={fieldErrors.currentPassword}
            onChange={(value) => handleFieldChange("currentPassword", value)}
            onToggleVisibility={() => toggleVisibility("currentPassword")}
          />

          <PasswordInputField
            inputRef={newRef}
            label="Mật khẩu mới"
            name="newPassword"
            autoComplete="new-password"
            value={values.newPassword}
            visible={visible.newPassword}
            disabled={saving}
            hint="Ít nhất 12 ký tự."
            error={fieldErrors.newPassword}
            onChange={(value) => handleFieldChange("newPassword", value)}
            onToggleVisibility={() => toggleVisibility("newPassword")}
          />

          <PasswordInputField
            inputRef={confirmRef}
            label="Nhập lại mật khẩu mới"
            name="confirmPassword"
            autoComplete="new-password"
            value={values.confirmPassword}
            visible={visible.confirmPassword}
            disabled={saving}
            error={fieldErrors.confirmPassword}
            onChange={(value) => handleFieldChange("confirmPassword", value)}
            onToggleVisibility={() => toggleVisibility("confirmPassword")}
          />

          {generalError && (
            <p role="alert" className="text-sm text-destructive">
              {generalError}
            </p>
          )}

          {saved && (
            <p
              role="status"
              aria-live="polite"
              className="flex items-start gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400"
            >
              <CheckCircle2Icon
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                Đã đổi mật khẩu. Các phiên đăng nhập khác đã được đăng xuất.
              </span>
            </p>
          )}

          <div className="pt-2">
            <Button
              type="submit"
              disabled={saving}
              className="min-h-10 w-full cursor-pointer px-5 sm:min-h-8 sm:w-auto"
            >
              {saving ? "Đang lưu…" : "Đổi mật khẩu"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
