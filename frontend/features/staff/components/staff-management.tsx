"use client";

import {
  CheckCircle2Icon,
  CheckIcon,
  CopyIcon,
  KeyRoundIcon,
  LockIcon,
  LockOpenIcon,
  UserPlusIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useRef, useState, type FormEvent } from "react";

import { StaffAccountActions } from "./staff-account-actions";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Role } from "@/lib/auth/roles";

import {
  changeStaffRole,
  createStaffAccount,
  lockStaffAccount,
  resetStaffPassword,
  unlockStaffAccount,
} from "../api/staff-api";
import {
  formatStaffStatus,
  getStaffConfirmationCopy,
  ONE_TIME_PASSWORD_NOTICE,
  readCreateStaffErrors,
  readStaffActionError,
  STAFF_ROLE_OPTIONS,
  validateCreateStaff,
  type CreateStaffFieldErrors,
  type StaffConfirmationKind,
} from "../staff-helpers";
import type { StaffAccount } from "../types";

type OneTimePasswordBanner = {
  title: string;
  email: string;
  password: string;
};

type PendingConfirmation = {
  accountId: number;
  email: string;
  kind: StaffConfirmationKind;
};

type ConfirmationPanelProps = {
  pending: PendingConfirmation;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

function ConfirmationPanel({
  pending,
  busy,
  onConfirm,
  onCancel,
}: ConfirmationPanelProps) {
  const copy = getStaffConfirmationCopy(pending.kind, pending.email);

  return (
    <div
      role="region"
      aria-label="Xác nhận thao tác"
      className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
    >
      <p className="break-words">{copy.message}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={copy.destructive ? "destructive" : "default"}
          disabled={busy}
          className="min-h-10 cursor-pointer sm:min-h-8"
          onClick={onConfirm}
        >
          {busy ? "Đang xử lý…" : copy.confirmLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          className="min-h-10 cursor-pointer bg-background sm:min-h-8"
          onClick={onCancel}
        >
          Hủy
        </Button>
      </div>
    </div>
  );
}

export function StaffManagement({ accounts }: { accounts: StaffAccount[] }) {
  const router = useRouter();

  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<Role>("Sales");
  const [createErrors, setCreateErrors] = useState<CreateStaffFieldErrors>({});
  const [createGeneralError, setCreateGeneralError] = useState<string | null>(
    null,
  );
  const [creating, setCreating] = useState(false);

  const [busyAccountId, setBusyAccountId] = useState<number | null>(null);
  const [pendingAction, setPendingAction] =
    useState<PendingConfirmation | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const [oneTimePassword, setOneTimePassword] =
    useState<OneTimePasswordBanner | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const emailInputRef = useRef<HTMLInputElement>(null);

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;

    const validationErrors = validateCreateStaff({
      email: newEmail,
      role: newRole,
    });
    if (Object.keys(validationErrors).length > 0) {
      setCreateErrors(validationErrors);
      setCreateGeneralError(null);
      if (validationErrors.email) {
        emailInputRef.current?.focus();
      }
      return;
    }

    setCreating(true);
    setCreateErrors({});
    setCreateGeneralError(null);
    setActionError(null);
    setActionSuccess(null);

    const result = await createStaffAccount(newEmail.trim(), newRole);
    setCreating(false);

    if (result.status === "saved") {
      setNewEmail("");
      setOneTimePassword({
        title: "Đã tạo tài khoản nhân viên",
        email: result.data.email,
        password: result.data.password,
      });
      setCopied(false);
      setCopyFailed(false);
      router.refresh();
      return;
    }

    const mapped = readCreateStaffErrors(result);
    setCreateErrors(mapped.fields);
    setCreateGeneralError(mapped.general);
    if (mapped.fields.email) {
      emailInputRef.current?.focus();
    }
  }

  async function handleRoleChange(account: StaffAccount, nextRole: Role) {
    if (account.isCurrentUser || nextRole === account.role) return;

    setBusyAccountId(account.id);
    setPendingAction(null);
    setActionError(null);
    setActionSuccess(null);

    const result = await changeStaffRole(account.id, nextRole);
    setBusyAccountId(null);

    if (result.status === "saved") {
      setActionSuccess(
        `Đã đổi vai trò của ${account.email}. Các phiên đăng nhập cũ của tài khoản này đã được đăng xuất.`,
      );
      router.refresh();
      return;
    }

    setActionError(readStaffActionError(result));
  }

  async function handleConfirmAction() {
    if (!pendingAction) return;

    const { accountId, email, kind } = pendingAction;
    setBusyAccountId(accountId);
    setActionError(null);
    setActionSuccess(null);

    if (kind === "lock") {
      const result = await lockStaffAccount(accountId);
      setBusyAccountId(null);
      setPendingAction(null);
      if (result.status === "saved") {
        setActionSuccess(`Đã khóa tài khoản ${email}.`);
        router.refresh();
        return;
      }
      setActionError(readStaffActionError(result));
      return;
    }

    if (kind === "unlock") {
      const result = await unlockStaffAccount(accountId);
      setBusyAccountId(null);
      setPendingAction(null);
      if (result.status === "saved") {
        setActionSuccess(`Đã mở khóa tài khoản ${email}.`);
        router.refresh();
        return;
      }
      setActionError(readStaffActionError(result));
      return;
    }

    const result = await resetStaffPassword(accountId);
    setBusyAccountId(null);
    setPendingAction(null);
    if (result.status === "saved") {
      setOneTimePassword({
        title: "Đã đặt lại mật khẩu",
        email,
        password: result.data.password,
      });
      setCopied(false);
      setCopyFailed(false);
      return;
    }

    setActionError(readStaffActionError(result));
  }

  async function handleCopyPassword() {
    if (!oneTimePassword) return;
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(oneTimePassword.password);
      setCopied(true);
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">Nhân viên</h1>
        <p className="text-sm text-muted-foreground">
          Quản lý tài khoản nhân viên, phân quyền, khóa tài khoản và đặt lại mật
          khẩu.
        </p>
      </div>

      <section
        aria-label="Giải thích vai trò"
        className="rounded-lg border border-border bg-muted/30 p-4"
      >
        <h2 className="mb-2 text-sm font-semibold">Quyền theo vai trò</h2>
        <ul className="space-y-1 text-sm text-muted-foreground">
          {STAFF_ROLE_OPTIONS.map((option) => (
            <li key={option.value}>
              <span className="font-medium text-foreground">
                {option.label}
              </span>
              : {option.description}
            </li>
          ))}
        </ul>
      </section>

      {oneTimePassword && (
        <section
          role="region"
          aria-live="polite"
          aria-label="Mật khẩu mới"
          className="space-y-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
        >
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <CheckCircle2Icon
                className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>{oneTimePassword.title}</span>
            </h2>
            <p className="text-sm break-all">
              Tài khoản:{" "}
              <span className="font-medium">{oneTimePassword.email}</span>
            </p>
          </div>

          <div className="rounded-md border border-emerald-300 bg-background px-3 py-2 font-mono text-base break-all select-all dark:border-emerald-800">
            {oneTimePassword.password}
          </div>

          <p className="text-sm font-medium">{ONE_TIME_PASSWORD_NOTICE}</p>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="default"
              className="min-h-10 cursor-pointer sm:min-h-8"
              onClick={handleCopyPassword}
            >
              {copied ? (
                <CheckIcon className="size-4" aria-hidden="true" />
              ) : (
                <CopyIcon className="size-4" aria-hidden="true" />
              )}
              {copied ? "Đã sao chép" : "Sao chép mật khẩu"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-10 cursor-pointer bg-background sm:min-h-8"
              onClick={() => {
                setOneTimePassword(null);
                setCopied(false);
                setCopyFailed(false);
              }}
            >
              Ẩn mật khẩu
            </Button>
          </div>

          {copyFailed && (
            <p role="alert" className="text-sm text-destructive">
              Trình duyệt không cho phép tự sao chép. Hãy chọn và sao chép mật
              khẩu thủ công.
            </p>
          )}
        </section>
      )}

      {actionError && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {actionError}
        </p>
      )}

      {actionSuccess && (
        <p
          role="status"
          aria-live="polite"
          className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
        >
          <CheckCircle2Icon
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400"
            aria-hidden="true"
          />
          <span className="break-words">{actionSuccess}</span>
        </p>
      )}

      {accounts.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Chưa có tài khoản nhân viên nào.
        </p>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {accounts.map((account) => {
              const busy = busyAccountId === account.id;
              const isConfirming = pendingAction?.accountId === account.id;

              return (
                <article
                  key={account.id}
                  className="space-y-3 rounded-lg border border-border p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="min-w-0 font-medium break-all">
                        {account.email}
                      </p>
                      {account.isCurrentUser && (
                        <Badge variant="secondary">Bạn</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {account.isLocked ? (
                        <Badge variant="destructive">Đã khóa</Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                        >
                          Đang hoạt động
                        </Badge>
                      )}
                      {account.isLocked && (
                        <span className="text-xs text-muted-foreground">
                          {formatStaffStatus(account)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={`mobile-role-${account.id}`}
                      className="block text-xs font-medium text-muted-foreground"
                    >
                      Vai trò
                    </label>
                    <NativeSelect
                      id={`mobile-role-${account.id}`}
                      value={account.role}
                      disabled={account.isCurrentUser || busy}
                      aria-label={`Vai trò của ${account.email}`}
                      className="w-full [&_select]:min-h-10 [&_select]:text-base"
                      onChange={(event) =>
                        handleRoleChange(account, event.target.value as Role)
                      }
                    >
                      {STAFF_ROLE_OPTIONS.map((option) => (
                        <NativeSelectOption
                          key={option.value}
                          value={option.value}
                        >
                          {option.label}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {account.isLocked ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        className="min-h-10 flex-1 cursor-pointer"
                        onClick={() => {
                          setActionError(null);
                          setActionSuccess(null);
                          setPendingAction({
                            accountId: account.id,
                            email: account.email,
                            kind: "unlock",
                          });
                        }}
                      >
                        <LockOpenIcon className="size-4" aria-hidden="true" />
                        Mở khóa
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={account.isCurrentUser || busy}
                        className="min-h-10 flex-1 cursor-pointer"
                        onClick={() => {
                          setActionError(null);
                          setActionSuccess(null);
                          setPendingAction({
                            accountId: account.id,
                            email: account.email,
                            kind: "lock",
                          });
                        }}
                      >
                        <LockIcon className="size-4" aria-hidden="true" />
                        Khóa
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      className="min-h-10 flex-1 cursor-pointer"
                      onClick={() => {
                        setActionError(null);
                        setActionSuccess(null);
                        setPendingAction({
                          accountId: account.id,
                          email: account.email,
                          kind: "resetPassword",
                        });
                      }}
                    >
                      <KeyRoundIcon className="size-4" aria-hidden="true" />
                      Đặt lại mật khẩu
                    </Button>
                    <StaffAccountActions account={account} />
                  </div>

                  {isConfirming && pendingAction && (
                    <ConfirmationPanel
                      pending={pendingAction}
                      busy={busy}
                      onConfirm={handleConfirmAction}
                      onCancel={() => setPendingAction(null)}
                    />
                  )}
                </article>
              );
            })}
          </div>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Vai trò</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => {
                  const busy = busyAccountId === account.id;
                  const isConfirming = pendingAction?.accountId === account.id;

                  return (
                    <Fragment key={account.id}>
                      <TableRow>
                        <TableCell className="whitespace-normal">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium break-all">
                              {account.email}
                            </span>
                            {account.isCurrentUser && (
                              <Badge variant="secondary">Bạn</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <NativeSelect
                            value={account.role}
                            disabled={account.isCurrentUser || busy}
                            aria-label={`Vai trò của ${account.email}`}
                            className="w-40"
                            onChange={(event) =>
                              handleRoleChange(
                                account,
                                event.target.value as Role,
                              )
                            }
                          >
                            {STAFF_ROLE_OPTIONS.map((option) => (
                              <NativeSelectOption
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </NativeSelectOption>
                            ))}
                          </NativeSelect>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="space-y-1">
                            {account.isLocked ? (
                              <Badge variant="destructive">Đã khóa</Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                              >
                                Đang hoạt động
                              </Badge>
                            )}
                            {account.isLocked && (
                              <p className="text-xs text-muted-foreground">
                                {formatStaffStatus(account)}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex flex-wrap justify-end gap-2">
                            {account.isLocked ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={busy}
                                className="cursor-pointer"
                                onClick={() => {
                                  setActionError(null);
                                  setActionSuccess(null);
                                  setPendingAction({
                                    accountId: account.id,
                                    email: account.email,
                                    kind: "unlock",
                                  });
                                }}
                              >
                                <LockOpenIcon
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                Mở khóa
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={account.isCurrentUser || busy}
                                className="cursor-pointer"
                                onClick={() => {
                                  setActionError(null);
                                  setActionSuccess(null);
                                  setPendingAction({
                                    accountId: account.id,
                                    email: account.email,
                                    kind: "lock",
                                  });
                                }}
                              >
                                <LockIcon
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                Khóa
                              </Button>
                            )}

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              className="cursor-pointer"
                              onClick={() => {
                                setActionError(null);
                                setActionSuccess(null);
                                setPendingAction({
                                  accountId: account.id,
                                  email: account.email,
                                  kind: "resetPassword",
                                });
                              }}
                            >
                              <KeyRoundIcon
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Đặt lại mật khẩu
                            </Button>
                            <StaffAccountActions account={account} />
                          </div>
                        </TableCell>
                      </TableRow>
                      {isConfirming && pendingAction && (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={4} className="whitespace-normal">
                            <ConfirmationPanel
                              pending={pendingAction}
                              busy={busy}
                              onConfirm={handleConfirmAction}
                              onCancel={() => setPendingAction(null)}
                            />
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <section className="max-w-lg rounded-lg border border-border p-4 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
          <UserPlusIcon className="size-4" aria-hidden="true" />
          <span>Thêm nhân viên</span>
        </h2>

        <form
          method="post"
          noValidate
          onSubmit={handleCreateSubmit}
          className="space-y-4"
        >
          <TextField
            ref={emailInputRef}
            label="Email"
            name="email"
            type="email"
            maxLength={256}
            disabled={creating}
            value={newEmail}
            error={createErrors.email}
            className="min-h-10 sm:min-h-8"
            onChange={(event) => {
              setNewEmail(event.target.value);
              if (createErrors.email) {
                setCreateErrors((previous) => ({
                  ...previous,
                  email: undefined,
                }));
              }
              if (createGeneralError) setCreateGeneralError(null);
            }}
          />

          <SelectField
            label="Vai trò"
            name="role"
            disabled={creating}
            value={newRole}
            error={createErrors.role}
            className="[&_select]:min-h-10 [&_select]:text-base sm:[&_select]:min-h-8 md:[&_select]:text-sm"
            onChange={(event) => {
              setNewRole(event.target.value as Role);
              if (createErrors.role) {
                setCreateErrors((previous) => ({
                  ...previous,
                  role: undefined,
                }));
              }
              if (createGeneralError) setCreateGeneralError(null);
            }}
          >
            {STAFF_ROLE_OPTIONS.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </SelectField>

          {createGeneralError && (
            <p role="alert" className="text-sm text-destructive">
              {createGeneralError}
            </p>
          )}

          <div className="pt-1">
            <Button
              type="submit"
              disabled={creating}
              className="min-h-10 w-full cursor-pointer px-5 sm:min-h-8 sm:w-auto"
            >
              {creating ? "Đang tạo…" : "Thêm nhân viên"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
