import { describe, expect, it } from "vitest";

import {
  applySavedSerialsOverride,
  getSerialAssignmentSnapshotKey,
  resolveItemSerials,
  resolveOrderVersion,
  resolveScopedMessage,
  resolveSerialDraftText,
} from "./serial-assignment-state";

describe("serial assignment draft state", () => {
  it("changes snapshot key when either version or assignedSerials changes", () => {
    const base = getSerialAssignmentSnapshotKey("v1", ["SN-1"]);
    expect(getSerialAssignmentSnapshotKey("v2", ["SN-1"])).not.toBe(base);
    expect(getSerialAssignmentSnapshotKey("v1", ["SN-1", "SN-2"])).not.toBe(
      base,
    );
    expect(getSerialAssignmentSnapshotKey("v1", ["SN-2"])).not.toBe(base);
    expect(getSerialAssignmentSnapshotKey("v1", ["SN-1"])).toBe(base);
  });

  it("keeps the user draft while the server snapshot is unchanged", () => {
    const snapshotKey = getSerialAssignmentSnapshotKey("v1", ["SN-1"]);
    const draft = { snapshotKey, text: "SN-1\nSN-2" };

    expect(resolveSerialDraftText(draft, "v1", ["SN-1"])).toBe("SN-1\nSN-2");
    expect(resolveSerialDraftText(null, "v1", ["SN-1"])).toBe("SN-1");
  });

  it("resets the draft to server serials when order version changes after 412 refresh", () => {
    const oldSnapshotKey = getSerialAssignmentSnapshotKey("v1", ["SN-1"]);
    const staleDraft = { snapshotKey: oldSnapshotKey, text: "SN-1\nSN-OLD" };

    // Another user updated this item's serials (new version + new serials).
    expect(resolveSerialDraftText(staleDraft, "v2", ["SN-1", "SN-NEW"])).toBe(
      "SN-1\nSN-NEW",
    );

    // Another user updated another part of the order (new version, same serials).
    expect(resolveSerialDraftText(staleDraft, "v2", ["SN-1"])).toBe("SN-1");
  });

  it("resets the draft when server serials change even if version string is unchanged", () => {
    const oldSnapshotKey = getSerialAssignmentSnapshotKey("v1", ["SN-1"]);
    const staleDraft = { snapshotKey: oldSnapshotKey, text: "SN-1\nSN-OLD" };

    expect(resolveSerialDraftText(staleDraft, "v1", ["SN-1", "SN-9"])).toBe(
      "SN-1\nSN-9",
    );
  });

  it("scopes field errors and feedback to their snapshot key", () => {
    const v1Key = getSerialAssignmentSnapshotKey("v1", ["SN-1"]);
    const v2Key = getSerialAssignmentSnapshotKey("v2", ["SN-1"]);
    const scoped = { snapshotKey: v1Key, message: "Lỗi cũ" };

    expect(resolveScopedMessage(scoped, v1Key)).toBe("Lỗi cũ");
    expect(resolveScopedMessage(scoped, v2Key)).toBeNull();
    expect(resolveScopedMessage(null, v1Key)).toBeNull();
  });
});

describe("order serials optimistic override", () => {
  it("tracks saved version and per-item serials until server props advance", () => {
    const afterFirstSave = applySavedSerialsOverride(null, "v1", {
      itemId: 10,
      serialNumbers: ["SN-1"],
      version: "v2",
    });

    expect(resolveOrderVersion("v1", afterFirstSave)).toBe("v2");
    expect(resolveItemSerials("v1", 10, [], afterFirstSave)).toEqual(["SN-1"]);
    expect(resolveItemSerials("v1", 20, [], afterFirstSave)).toEqual([]);

    const afterSecondSave = applySavedSerialsOverride(afterFirstSave, "v1", {
      itemId: 20,
      serialNumbers: ["SN-2"],
      version: "v3",
    });

    expect(resolveOrderVersion("v1", afterSecondSave)).toBe("v3");
    expect(resolveItemSerials("v1", 10, [], afterSecondSave)).toEqual(["SN-1"]);
    expect(resolveItemSerials("v1", 20, [], afterSecondSave)).toEqual(["SN-2"]);

    // Once router.refresh() brings the new server version, the override expires automatically.
    expect(resolveOrderVersion("v3", afterSecondSave)).toBe("v3");
    expect(
      resolveItemSerials("v3", 10, ["SN-1", "SN-SERVER"], afterSecondSave),
    ).toEqual(["SN-1", "SN-SERVER"]);
  });

  it("resets previous override when saving against a newer server version", () => {
    const staleOverride = applySavedSerialsOverride(null, "v1", {
      itemId: 10,
      serialNumbers: ["SN-1"],
      version: "v2",
    });

    const nextOverride = applySavedSerialsOverride(staleOverride, "v2", {
      itemId: 20,
      serialNumbers: ["SN-2"],
      version: "v3",
    });

    expect(resolveOrderVersion("v2", nextOverride)).toBe("v3");
    expect(resolveItemSerials("v2", 10, ["SN-1"], nextOverride)).toEqual([
      "SN-1",
    ]);
    expect(resolveItemSerials("v2", 20, [], nextOverride)).toEqual(["SN-2"]);
  });
});
