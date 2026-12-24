"use client";

import { useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon, CheckCircle2Icon } from "lucide-react";

import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Button } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { saveToApi } from "@/lib/api/save-to-api";

import {
  buildStoreSettingsPayload,
  readStoreSettingsSaveErrors,
  STORE_SETTINGS_FIELD_ORDER,
  toFormValues,
  validateStoreSettings,
  type StoreSettingsFieldErrors,
  type StoreSettingsFieldName,
  type StoreSettingsFormValues,
} from "../store-settings-validation";
import type { AdminStoreSettings } from "../types";
import { findVietnameseBankByBin, VIETNAMESE_BANKS } from "../vietnamese-banks";

type StoreSettingsFormProps = {
  initialSettings: AdminStoreSettings;
};

export function StoreSettingsForm({ initialSettings }: StoreSettingsFormProps) {
  const [values, setValues] = useState<StoreSettingsFormValues>(() =>
    toFormValues(initialSettings),
  );
  const [fieldErrors, setFieldErrors] = useState<StoreSettingsFieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const storeNameRef = useRef<HTMLInputElement>(null);
  const addressViRef = useRef<HTMLTextAreaElement>(null);
  const addressEnRef = useRef<HTMLTextAreaElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const zaloPhoneRef = useRef<HTMLInputElement>(null);
  const whatsAppPhoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const taxCodeRef = useRef<HTMLInputElement>(null);
  const bankBinRef = useRef<HTMLSelectElement>(null);
  const bankAccountNumberRef = useRef<HTMLInputElement>(null);
  const bankAccountNameRef = useRef<HTMLInputElement>(null);
  const notificationEmailRef = useRef<HTMLInputElement>(null);

  const customSavedBank =
    values.bankBin && !findVietnameseBankByBin(values.bankBin)
      ? {
          bin: values.bankBin,
          name: values.bankName || values.bankBin,
        }
      : null;

  function focusFirstError(errors: StoreSettingsFieldErrors) {
    const refs: Record<StoreSettingsFieldName, HTMLElement | null> = {
      storeName: storeNameRef.current,
      addressVi: addressViRef.current,
      addressEn: addressEnRef.current,
      phone: phoneRef.current,
      zaloPhone: zaloPhoneRef.current,
      whatsAppPhone: whatsAppPhoneRef.current,
      email: emailRef.current,
      taxCode: taxCodeRef.current,
      bankBin: bankBinRef.current,
      bankAccountNumber: bankAccountNumberRef.current,
      bankAccountName: bankAccountNameRef.current,
      notificationEmail: notificationEmailRef.current,
    };

    for (const fieldName of STORE_SETTINGS_FIELD_ORDER) {
      if (errors[fieldName]) {
        refs[fieldName]?.focus();
        return;
      }
    }
  }

  function clearFeedback(fieldName: StoreSettingsFieldName) {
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

  function handleTextChange(fieldName: StoreSettingsFieldName, value: string) {
    setValues((previous) => ({ ...previous, [fieldName]: value }));
    clearFeedback(fieldName);
  }

  function handleBankChange(selectedBin: string) {
    const bank = findVietnameseBankByBin(selectedBin);
    setValues((previous) => ({
      ...previous,
      bankBin: selectedBin,
      bankName: selectedBin ? (bank?.name ?? previous.bankName) : "",
    }));
    clearFeedback("bankBin");
    if (!selectedBin) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next.bankBin;
        delete next.bankAccountNumber;
        delete next.bankAccountName;
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const validationErrors = validateStoreSettings(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setGeneralError("Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.");
      setSaved(false);
      focusFirstError(validationErrors);
      return;
    }

    setSaving(true);
    setFieldErrors({});
    setGeneralError(null);
    setSaved(false);

    const payload = buildStoreSettingsPayload(values);
    const result = await saveToApi("PUT", "/api/admin/store", payload);
    setSaving(false);

    if (result.status === "saved") {
      setValues(toFormValues(payload));
      setSaved(true);
      return;
    }

    const mapped = readStoreSettingsSaveErrors(result);
    setGeneralError(mapped.general);
    setFieldErrors(mapped.fields);
    focusFirstError(mapped.fields);
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">
          Thông tin cửa hàng
        </h1>
        <p className="text-sm text-muted-foreground">
          Ô để trống sẽ không hiện trên trang bán hàng.
        </p>
      </div>

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Liên hệ</legend>

          <TextField
            ref={storeNameRef}
            label="Tên cửa hàng"
            name="storeName"
            type="text"
            maxLength={200}
            disabled={saving}
            value={values.storeName}
            error={fieldErrors.storeName}
            onChange={(event) =>
              handleTextChange("storeName", event.target.value)
            }
          />

          <TextareaField
            ref={addressViRef}
            label="Địa chỉ tiếng Việt"
            name="addressVi"
            rows={2}
            maxLength={500}
            disabled={saving}
            value={values.addressVi}
            error={fieldErrors.addressVi}
            onChange={(event) =>
              handleTextChange("addressVi", event.target.value)
            }
          />

          <TextareaField
            ref={addressEnRef}
            label="Địa chỉ tiếng Anh"
            name="addressEn"
            rows={2}
            maxLength={500}
            disabled={saving}
            value={values.addressEn}
            error={fieldErrors.addressEn}
            onChange={(event) =>
              handleTextChange("addressEn", event.target.value)
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              ref={phoneRef}
              label="Số điện thoại"
              name="phone"
              type="tel"
              inputMode="tel"
              maxLength={30}
              disabled={saving}
              value={values.phone}
              error={fieldErrors.phone}
              onChange={(event) =>
                handleTextChange("phone", event.target.value)
              }
            />

            <TextField
              ref={zaloPhoneRef}
              label="Zalo"
              name="zaloPhone"
              type="tel"
              inputMode="tel"
              maxLength={30}
              disabled={saving}
              value={values.zaloPhone}
              error={fieldErrors.zaloPhone}
              onChange={(event) =>
                handleTextChange("zaloPhone", event.target.value)
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              ref={whatsAppPhoneRef}
              label="WhatsApp"
              name="whatsAppPhone"
              type="tel"
              inputMode="tel"
              maxLength={30}
              disabled={saving}
              value={values.whatsAppPhone}
              error={fieldErrors.whatsAppPhone}
              onChange={(event) =>
                handleTextChange("whatsAppPhone", event.target.value)
              }
            />

            <TextField
              ref={emailRef}
              label="Email"
              name="email"
              type="email"
              maxLength={150}
              disabled={saving}
              value={values.email}
              error={fieldErrors.email}
              onChange={(event) =>
                handleTextChange("email", event.target.value)
              }
            />
          </div>

          <TextField
            ref={taxCodeRef}
            label="Mã số thuế"
            name="taxCode"
            type="text"
            maxLength={50}
            disabled={saving}
            value={values.taxCode}
            error={fieldErrors.taxCode}
            onChange={(event) =>
              handleTextChange("taxCode", event.target.value)
            }
          />
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">
            Tài khoản nhận chuyển khoản
          </legend>

          <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
            <AlertTriangleIcon
              className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <span>Kiểm tra kỹ: khách chuyển tiền vào tài khoản này.</span>
          </p>

          <SelectField
            ref={bankBinRef}
            label="Ngân hàng"
            name="bankBin"
            disabled={saving}
            value={values.bankBin}
            error={fieldErrors.bankBin}
            className="[&_select]:min-h-10 [&_select]:text-base sm:[&_select]:min-h-8 md:[&_select]:text-sm"
            onChange={(event) => handleBankChange(event.target.value)}
          >
            <NativeSelectOption value="">
              Chưa chọn ngân hàng
            </NativeSelectOption>
            {customSavedBank && (
              <NativeSelectOption value={customSavedBank.bin}>
                {customSavedBank.name} ({customSavedBank.bin})
              </NativeSelectOption>
            )}
            {VIETNAMESE_BANKS.map((bank) => (
              <NativeSelectOption key={bank.bin} value={bank.bin}>
                {bank.name} ({bank.bin})
              </NativeSelectOption>
            ))}
          </SelectField>

          <TextField
            ref={bankAccountNumberRef}
            label="Số tài khoản"
            name="bankAccountNumber"
            type="text"
            inputMode="numeric"
            maxLength={50}
            disabled={saving}
            value={values.bankAccountNumber}
            error={fieldErrors.bankAccountNumber}
            onChange={(event) =>
              handleTextChange("bankAccountNumber", event.target.value)
            }
          />

          <TextField
            ref={bankAccountNameRef}
            label="Tên chủ tài khoản"
            name="bankAccountName"
            type="text"
            maxLength={150}
            disabled={saving}
            hint="Nhập đúng tên chủ tài khoản ngân hàng (thường viết hoa không dấu)."
            value={values.bankAccountName}
            error={fieldErrors.bankAccountName}
            onChange={(event) =>
              handleTextChange("bankAccountName", event.target.value)
            }
          />
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Thông báo</legend>

          <TextField
            ref={notificationEmailRef}
            label="Email nhận thông báo đơn hàng mới"
            name="notificationEmail"
            type="email"
            maxLength={150}
            disabled={saving}
            value={values.notificationEmail}
            error={fieldErrors.notificationEmail}
            onChange={(event) =>
              handleTextChange("notificationEmail", event.target.value)
            }
          />
        </fieldset>

        <div className="space-y-3 pt-2">
          {generalError && (
            <p role="alert" className="text-sm text-destructive">
              {generalError}
            </p>
          )}
          {saved && (
            <p
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400"
            >
              <CheckCircle2Icon
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span>Đã lưu</span>
            </p>
          )}
          <div>
            <Button
              type="submit"
              disabled={saving}
              className="min-h-10 cursor-pointer px-5 sm:min-h-8"
            >
              {saving ? "Đang lưu…" : "Lưu"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
