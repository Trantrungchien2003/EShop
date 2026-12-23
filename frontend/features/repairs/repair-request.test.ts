import { describe, expect, it } from "vitest";

import {
  buildRepairSubmitPayload,
  isFromChatParam,
  mapServerRepairErrors,
  MAX_CUSTOMER_NAME_LENGTH,
  MAX_PROBLEM_LENGTH,
  MAX_PRODUCT_TEXT_LENGTH,
  parseSubmitRepairResponse,
  resolveRepairRequestId,
  validateRepairForm,
  type RepairFormValues,
} from "./repair-request";

function makeValues(
  overrides: Partial<RepairFormValues> = {},
): RepairFormValues {
  return {
    serialNumber: "sn-2026-001",
    productText: "",
    problem: "Máy in không kéo giấy",
    customerName: "Nguyễn Văn A",
    phone: "0912 345 678",
    email: "khach@example.com",
    hasConsented: true,
    website: "",
    ...overrides,
  };
}

describe("isFromChatParam", () => {
  it("recognizes ?from=chat and ignores other values", () => {
    expect(isFromChatParam({ from: "chat" })).toBe(true);
    expect(isFromChatParam({ from: " chat " })).toBe(true);
    expect(isFromChatParam({ from: "home" })).toBe(false);
    expect(isFromChatParam({ from: ["chat"] })).toBe(false);
    expect(isFromChatParam({})).toBe(false);
  });
});

describe("validateRepairForm", () => {
  it("accepts a valid submission with serial number only or product description only", () => {
    expect(validateRepairForm(makeValues())).toEqual({});
    expect(
      validateRepairForm(
        makeValues({
          serialNumber: "",
          productText: "Máy in hóa đơn Xprinter Q200",
          email: "",
        }),
      ),
    ).toEqual({});
    expect(
      validateRepairForm(
        makeValues({
          phone: "+44 7911 123456",
        }),
      ),
    ).toEqual({});
  });

  it("requires either serial number or product description", () => {
    expect(
      validateRepairForm(makeValues({ serialNumber: "  ", productText: "  " })),
    ).toEqual({
      serialNumber: "serialOrProductRequired",
    });
  });

  it("validates serial number format using lib/serial-numbers", () => {
    expect(validateRepairForm(makeValues({ serialNumber: "-BAD" }))).toEqual({
      serialNumber: "serialInvalid",
    });
    expect(validateRepairForm(makeValues({ serialNumber: "SN@123" }))).toEqual({
      serialNumber: "serialInvalid",
    });
  });

  it("checks lengths, contact details, and consent", () => {
    const errors = validateRepairForm(
      makeValues({
        serialNumber: "",
        productText: "a".repeat(MAX_PRODUCT_TEXT_LENGTH + 1),
        problem: "b".repeat(MAX_PROBLEM_LENGTH + 1),
        customerName: "c".repeat(MAX_CUSTOMER_NAME_LENGTH + 1),
        phone: "12345",
        email: "not-an-email",
        hasConsented: false,
      }),
    );

    expect(errors).toEqual({
      productText: "productTextTooLong",
      problem: "problemTooLong",
      customerName: "customerNameTooLong",
      phone: "phoneInvalid",
      email: "emailInvalid",
      hasConsented: "consentRequired",
    });
  });

  it("requires problem, customerName, and phone", () => {
    const errors = validateRepairForm(
      makeValues({
        problem: "   ",
        customerName: "",
        phone: "",
      }),
    );

    expect(errors).toEqual({
      problem: "problemRequired",
      customerName: "customerNameRequired",
      phone: "phoneRequired",
    });
  });
});

describe("buildRepairSubmitPayload & resolveRepairRequestId", () => {
  it("normalizes serial number and trims optional fields", () => {
    const payload = buildRepairSubmitPayload(
      makeValues({
        serialNumber: "  sn-2026-001  ",
        productText: "  ",
        email: "   ",
      }),
      {
        locale: "vi",
        chatSessionId: "11111111-2222-4333-8444-555555555555",
      },
    );

    expect(payload).toEqual({
      language: "vi",
      serialNumber: "SN-2026-001",
      productText: null,
      problem: "Máy in không kéo giấy",
      customerName: "Nguyễn Văn A",
      phone: "0912 345 678",
      email: null,
      hasConsented: true,
      chatSessionId: "11111111-2222-4333-8444-555555555555",
      website: "",
    });
  });

  it("reuses requestId for identical payloads and generates a new one on changes", () => {
    let counter = 0;
    const createId = () => {
      counter += 1;
      return `req-${counter}`;
    };

    const payload = buildRepairSubmitPayload(makeValues(), { locale: "vi" });
    const first = resolveRepairRequestId(null, payload, createId);
    const retry = resolveRepairRequestId(first, payload, createId);
    expect(retry.requestId).toBe(first.requestId);

    const changed = buildRepairSubmitPayload(
      makeValues({ problem: "Không lên nguồn" }),
      { locale: "vi" },
    );
    const second = resolveRepairRequestId(retry, changed, createId);
    expect(second.requestId).not.toBe(first.requestId);
  });
});

describe("mapServerRepairErrors", () => {
  it("maps PascalCase and camelCase server error keys to client codes", () => {
    expect(
      mapServerRepairErrors(
        {
          SerialNumber: ["Invalid"],
          Phone: ["Invalid"],
          HasConsented: ["Required"],
        },
        { hasSerial: true },
      ),
    ).toEqual({
      serialNumber: "serialInvalid",
      phone: "phoneInvalid",
      hasConsented: "consentRequired",
    });

    expect(
      mapServerRepairErrors(
        { serialNumber: ["Missing"] },
        { hasSerial: false },
      ),
    ).toEqual({
      serialNumber: "serialOrProductRequired",
    });
  });
});

describe("parseSubmitRepairResponse", () => {
  it("handles 201 code, 204 honeypot, 400 invalid, 429 rate limit, and 500 failure", () => {
    expect(parseSubmitRepairResponse(201, { code: "RP261223K7QF2" })).toEqual({
      status: "submitted",
      code: "RP261223K7QF2",
    });
    expect(parseSubmitRepairResponse(204, null)).toEqual({
      status: "submitted",
      code: null,
    });
    expect(
      parseSubmitRepairResponse(400, { errors: { phone: ["Invalid"] } }),
    ).toEqual({
      status: "invalid",
      errors: { phone: ["Invalid"] },
    });
    expect(parseSubmitRepairResponse(429, null)).toEqual({
      status: "tooManyRequests",
    });
    expect(parseSubmitRepairResponse(500, null)).toEqual({ status: "failed" });
  });
});
