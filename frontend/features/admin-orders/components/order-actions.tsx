"use client";

import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  RefreshCwIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPrice, fromApiCurrency } from "@/lib/format-price";

import {
  formatMoneyForInput,
  formatMoneyPreview,
  parseMoneyInput,
} from "../money-input";
import {
  addOrderNote,
  changeOrderStatus,
  updateOrderPayment,
  updateOrderShippingFee,
} from "../order-api";
import {
  readOrderActionErrors,
  type OrderActionErrorState,
} from "../order-messages";
import type { OrderDetail } from "../types";

type OrderActionsProps = {
  order: OrderDetail;
};

type ActivePanel =
  | null
  | "confirm"
  | "shipping"
  | "completed"
  | "cancel"
  | "shippingFee"
  | "payment";

const EMPTY_ERROR_STATE: OrderActionErrorState = {
  general: null,
  outdated: false,
  insufficientStock: [],
  missingSerials: [],
  fields: {},
};

export function OrderActions({ order }: OrderActionsProps) {
  const router = useRouter();

  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorState, setErrorState] =
    useState<OrderActionErrorState>(EMPTY_ERROR_STATE);

  const [shippingFeeInput, setShippingFeeInput] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);

  const canConfirm = order.allowedStatuses.includes("confirmed");
  const canStartShipping = order.allowedStatuses.includes("shipping");
  const canComplete = order.allowedStatuses.includes("completed");
  const canCancel = order.allowedStatuses.includes("cancelled");
  const canEditShippingFee = order.status === "confirmed";
  const isPaid = order.paymentStatus === "paid";
  const canTogglePayment = isPaid || order.status !== "cancelled";

  const lowStockItems =
    order.status === "new"
      ? order.items.filter((item) => item.stock < item.quantity)
      : [];

  const shippingFeePreview = formatMoneyPreview(
    shippingFeeInput,
    fromApiCurrency(order.currency),
    { allowZero: true },
  );

  function openPanel(panel: ActivePanel) {
    setFeedback(null);
    setErrorState(EMPTY_ERROR_STATE);
    if (panel === "confirm") {
      // Starts empty, so a fee is always typed: 0 has to be entered on purpose for free shipping.
      setShippingFeeInput(
        order.shippingFee !== null
          ? formatMoneyForInput(
              order.shippingFee,
              fromApiCurrency(order.currency),
            )
          : "",
      );
    } else if (panel === "shippingFee") {
      setShippingFeeInput(
        formatMoneyForInput(
          order.shippingFee ?? 0,
          fromApiCurrency(order.currency),
        ),
      );
    } else if (panel === "cancel") {
      setCancelReason("");
    }
    setActivePanel(panel);
  }

  function closePanel() {
    if (busy) return;
    setActivePanel(null);
    setErrorState(EMPTY_ERROR_STATE);
  }

  function handleReload() {
    setErrorState(EMPTY_ERROR_STATE);
    setFeedback(null);
    setActivePanel(null);
    router.refresh();
  }

  async function handleConfirmSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const parsed = parseMoneyInput(
      shippingFeeInput,
      fromApiCurrency(order.currency),
      {
        allowZero: true,
      },
    );
    if (!parsed.ok) {
      setErrorState({
        ...EMPTY_ERROR_STATE,
        fields: { shippingFee: parsed.error },
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    setErrorState(EMPTY_ERROR_STATE);

    const result = await changeOrderStatus(order.id, {
      status: "confirmed",
      version: order.version,
      shippingFee: parsed.value,
      note: null,
    });

    setBusy(false);

    if (result.status === "saved") {
      setActivePanel(null);
      setFeedback("Đã xác nhận đơn hàng.");
      router.refresh();
      return;
    }

    setErrorState(readOrderActionErrors(result));
  }

  async function handleAdvanceStatus(nextStatus: "shipping" | "completed") {
    if (busy) return;

    setBusy(true);
    setFeedback(null);
    setErrorState(EMPTY_ERROR_STATE);

    const result = await changeOrderStatus(order.id, {
      status: nextStatus,
      version: order.version,
      shippingFee: null,
      note: null,
    });

    setBusy(false);

    if (result.status === "saved") {
      setActivePanel(null);
      setFeedback(
        nextStatus === "shipping"
          ? "Đã chuyển đơn hàng sang Đang giao."
          : "Đã đánh dấu đơn hàng hoàn thành.",
      );
      router.refresh();
      return;
    }

    setErrorState(readOrderActionErrors(result));
  }

  async function handleCancelSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmedReason = cancelReason.trim();
    if (!trimmedReason) {
      setErrorState({
        ...EMPTY_ERROR_STATE,
        fields: { note: "Vui lòng nhập lý do hủy đơn." },
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    setErrorState(EMPTY_ERROR_STATE);

    const result = await changeOrderStatus(order.id, {
      status: "cancelled",
      version: order.version,
      shippingFee: null,
      note: trimmedReason,
    });

    setBusy(false);

    if (result.status === "saved") {
      setActivePanel(null);
      setCancelReason("");
      setFeedback("Đã hủy đơn hàng.");
      router.refresh();
      return;
    }

    setErrorState(readOrderActionErrors(result));
  }

  async function handleShippingFeeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const parsed = parseMoneyInput(
      shippingFeeInput,
      fromApiCurrency(order.currency),
      {
        allowZero: true,
      },
    );
    if (!parsed.ok) {
      setErrorState({
        ...EMPTY_ERROR_STATE,
        fields: { shippingFee: parsed.error },
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    setErrorState(EMPTY_ERROR_STATE);

    const result = await updateOrderShippingFee(order.id, {
      shippingFee: parsed.value,
      version: order.version,
    });

    setBusy(false);

    if (result.status === "saved") {
      setActivePanel(null);
      setFeedback("Đã cập nhật phí vận chuyển.");
      router.refresh();
      return;
    }

    setErrorState(readOrderActionErrors(result));
  }

  async function handlePaymentConfirm() {
    if (busy) return;

    setBusy(true);
    setFeedback(null);
    setErrorState(EMPTY_ERROR_STATE);

    const nextIsPaid = !isPaid;
    const result = await updateOrderPayment(order.id, {
      isPaid: nextIsPaid,
      version: order.version,
    });

    setBusy(false);

    if (result.status === "saved") {
      setActivePanel(null);
      setFeedback(
        nextIsPaid
          ? "Đã đánh dấu đơn hàng đã nhận tiền."
          : "Đã bỏ đánh dấu đã nhận tiền.",
      );
      router.refresh();
      return;
    }

    setErrorState(readOrderActionErrors(result));
  }

  async function handleNoteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmed = noteInput.trim();
    if (!trimmed) {
      setNoteError("Vui lòng nhập nội dung ghi chú.");
      return;
    }

    setBusy(true);
    setFeedback(null);
    setNoteError(null);
    setErrorState(EMPTY_ERROR_STATE);

    const result = await addOrderNote(order.id, { note: trimmed });
    setBusy(false);

    if (result.status === "saved") {
      setNoteInput("");
      setFeedback("Đã thêm ghi chú.");
      router.refresh();
      return;
    }

    const mapped = readOrderActionErrors(result);
    if (mapped.fields.note) {
      setNoteError(mapped.fields.note);
    } else {
      setErrorState(mapped);
    }
  }

  const shippingFeeHint =
    shippingFeePreview !== null
      ? `Sẽ lưu: ${shippingFeePreview}`
      : fromApiCurrency(order.currency) === "VND"
        ? "Nhập số nguyên VND (nhập 0 nếu miễn phí vận chuyển)."
        : "Nhập số tiền USD, tối đa 2 chữ số thập phân (ví dụ 12.50; nhập 0 nếu miễn phí).";

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Xử lý đơn hàng</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <CheckCircle2Icon
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{feedback}</span>
            </p>
          )}

          {errorState.outdated && (
            <div
              role="alert"
              className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
            >
              <p className="font-medium">{errorState.general}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReload}
                className="min-h-10 gap-1.5 sm:min-h-8"
              >
                <RefreshCwIcon className="size-4" aria-hidden="true" />
                Tải lại đơn hàng
              </Button>
            </div>
          )}

          {!errorState.outdated && errorState.general && (
            <div
              role="alert"
              className="space-y-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
            >
              <p className="font-medium">{errorState.general}</p>
              {errorState.insufficientStock.length > 0 && (
                <ul className="list-disc space-y-1 pl-5">
                  {errorState.insufficientStock.map((item) => (
                    <li key={item.productId}>
                      <span className="font-medium">{item.sku}</span> —{" "}
                      {item.name}: cần {item.quantity}, tồn kho hiện tại{" "}
                      {item.stock}.
                    </li>
                  ))}
                </ul>
              )}
              {errorState.missingSerials.length > 0 && (
                <ul className="list-disc space-y-1 pl-5">
                  {errorState.missingSerials.map((item) => (
                    <li key={item.itemId}>
                      <span className="font-mono font-medium">{item.sku}</span>{" "}
                      — {item.name}: đã gán {item.assigned}/{item.quantity}.
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {canConfirm && (
              <Button
                type="button"
                disabled={busy}
                onClick={() => openPanel("confirm")}
                className="min-h-10 px-4 sm:min-h-8"
              >
                Xác nhận đơn
              </Button>
            )}

            {canStartShipping && (
              <Button
                type="button"
                disabled={busy}
                onClick={() => openPanel("shipping")}
                className="min-h-10 px-4 sm:min-h-8"
              >
                Bắt đầu giao
              </Button>
            )}

            {canComplete && (
              <Button
                type="button"
                disabled={busy}
                onClick={() => openPanel("completed")}
                className="min-h-10 px-4 sm:min-h-8"
              >
                Hoàn thành
              </Button>
            )}

            {canEditShippingFee && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => openPanel("shippingFee")}
                className="min-h-10 px-4 sm:min-h-8"
              >
                Sửa phí vận chuyển
              </Button>
            )}

            {canTogglePayment && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => openPanel("payment")}
                className="min-h-10 px-4 sm:min-h-8"
              >
                {isPaid ? "Bỏ đánh dấu đã nhận tiền" : "Đã nhận tiền"}
              </Button>
            )}

            {canCancel && (
              <Button
                type="button"
                variant="destructive"
                disabled={busy}
                onClick={() => openPanel("cancel")}
                className="min-h-10 px-4 sm:min-h-8"
              >
                Hủy đơn
              </Button>
            )}
          </div>

          {activePanel === "confirm" && (
            <form
              onSubmit={handleConfirmSubmit}
              noValidate
              className="space-y-4 rounded-lg border border-border bg-muted/30 p-4"
            >
              <div className="space-y-1">
                <h3 className="font-medium">Xác nhận đơn hàng</h3>
                <p className="text-sm text-muted-foreground">
                  Nhập phí vận chuyển đã thỏa thuận với khách. Tồn kho sẽ được
                  trừ khi xác nhận.
                </p>
              </div>

              {lowStockItems.length > 0 && (
                <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                  <AlertTriangleIcon
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Có {lowStockItems.length} sản phẩm không đủ tồn kho hiện
                    tại. Hệ thống sẽ từ chối xác nhận nếu chưa bổ sung kho.
                  </span>
                </div>
              )}

              <TextField
                label={`Phí vận chuyển (${fromApiCurrency(order.currency)})`}
                name="shippingFee"
                type="text"
                inputMode={
                  fromApiCurrency(order.currency) === "VND"
                    ? "numeric"
                    : "decimal"
                }
                required
                disabled={busy}
                value={shippingFeeInput}
                hint={shippingFeeHint}
                error={errorState.fields.shippingFee}
                onChange={(event) => {
                  setShippingFeeInput(event.target.value);
                  if (errorState.fields.shippingFee) {
                    setErrorState(EMPTY_ERROR_STATE);
                  }
                }}
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  disabled={busy}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  {busy ? "Đang xử lý…" : "Xác nhận đơn hàng"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={closePanel}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  Đóng
                </Button>
              </div>
            </form>
          )}

          {activePanel === "shipping" && (
            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-sm">
                Chuyển đơn hàng{" "}
                <span className="font-mono font-medium">{order.code}</span> sang
                trạng thái <span className="font-medium">Đang giao</span>? Sau
                khi bắt đầu giao, không thể hủy đơn hoặc sửa phí vận chuyển.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAdvanceStatus("shipping")}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  {busy ? "Đang xử lý…" : "Xác nhận bắt đầu giao"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={closePanel}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  Đóng
                </Button>
              </div>
            </div>
          )}

          {activePanel === "completed" && (
            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-sm">
                Đánh dấu đơn hàng{" "}
                <span className="font-mono font-medium">{order.code}</span> đã{" "}
                <span className="font-medium">Hoàn thành</span>?
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAdvanceStatus("completed")}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  {busy ? "Đang xử lý…" : "Xác nhận hoàn thành"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={closePanel}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  Đóng
                </Button>
              </div>
            </div>
          )}

          {activePanel === "shippingFee" && (
            <form
              onSubmit={handleShippingFeeSubmit}
              noValidate
              className="space-y-4 rounded-lg border border-border bg-muted/30 p-4"
            >
              <h3 className="font-medium">Sửa phí vận chuyển</h3>
              <TextField
                label={`Phí vận chuyển mới (${fromApiCurrency(order.currency)})`}
                name="shippingFee"
                type="text"
                inputMode={
                  fromApiCurrency(order.currency) === "VND"
                    ? "numeric"
                    : "decimal"
                }
                required
                disabled={busy}
                value={shippingFeeInput}
                hint={shippingFeeHint}
                error={errorState.fields.shippingFee}
                onChange={(event) => {
                  setShippingFeeInput(event.target.value);
                  if (errorState.fields.shippingFee) {
                    setErrorState(EMPTY_ERROR_STATE);
                  }
                }}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  disabled={busy}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  {busy ? "Đang lưu…" : "Lưu phí vận chuyển"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={closePanel}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  Đóng
                </Button>
              </div>
            </form>
          )}

          {activePanel === "payment" && (
            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
              <h3 className="font-medium">
                {isPaid ? "Bỏ đánh dấu đã nhận tiền" : "Xác nhận đã nhận tiền"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {isPaid
                  ? `Bỏ đánh dấu đã thanh toán cho đơn ${order.code}? Số tiền đã thu sẽ trở về ${formatPrice(0, fromApiCurrency(order.currency))}.`
                  : `Xác nhận đã nhận đủ ${formatPrice(order.total, fromApiCurrency(order.currency))} cho đơn ${order.code}?`}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePaymentConfirm()}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  {busy
                    ? "Đang xử lý…"
                    : isPaid
                      ? "Xác nhận bỏ đánh dấu"
                      : "Xác nhận đã nhận tiền"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={closePanel}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  Đóng
                </Button>
              </div>
            </div>
          )}

          {activePanel === "cancel" && (
            <form
              onSubmit={handleCancelSubmit}
              noValidate
              className="space-y-4 rounded-lg border border-destructive/40 bg-destructive/5 p-4"
            >
              <div className="space-y-1">
                <h3 className="font-medium text-destructive">Hủy đơn hàng</h3>
                {order.status === "confirmed" && (
                  <p className="text-sm text-muted-foreground">
                    {order.items.some(
                      (item) =>
                        item.tracksSerials && item.serialNumbers.length > 0,
                    )
                      ? "Tồn kho và các số serial đã gán sẽ được hoàn lại kho."
                      : "Tồn kho đã trừ khi xác nhận sẽ được hoàn lại kho."}
                  </p>
                )}
              </div>

              {(isPaid || order.paidAmount > 0) && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                >
                  <AlertTriangleIcon
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Đơn hàng này đã nhận thanh toán (
                    {formatPrice(
                      order.paidAmount,
                      fromApiCurrency(order.currency),
                    )}
                    ). Sau khi hủy đơn, cần hoàn lại tiền cho khách hàng và bỏ
                    đánh dấu đã nhận tiền khi hoàn tất.
                  </span>
                </div>
              )}

              <TextareaField
                label="Lý do hủy đơn"
                name="cancelReason"
                required
                rows={3}
                maxLength={1000}
                disabled={busy}
                placeholder="Nhập lý do hủy đơn…"
                value={cancelReason}
                error={errorState.fields.note}
                onChange={(event) => {
                  setCancelReason(event.target.value);
                  if (errorState.fields.note) {
                    setErrorState(EMPTY_ERROR_STATE);
                  }
                }}
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={busy}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  {busy ? "Đang hủy…" : "Xác nhận hủy đơn"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={closePanel}
                  className="min-h-10 px-4 sm:min-h-8"
                >
                  Đóng
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thêm ghi chú nội bộ</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleNoteSubmit} noValidate className="space-y-3">
            <TextareaField
              label="Ghi chú"
              name="note"
              rows={3}
              maxLength={1000}
              disabled={busy}
              placeholder="Ghi chú xử lý đơn hàng (chỉ nhân viên thấy)…"
              value={noteInput}
              error={noteError}
              onChange={(event) => {
                setNoteInput(event.target.value);
                if (noteError) setNoteError(null);
              }}
            />
            <Button
              type="submit"
              variant="outline"
              disabled={busy}
              className="min-h-10 px-4 sm:min-h-8"
            >
              {busy ? "Đang lưu…" : "Thêm ghi chú"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
