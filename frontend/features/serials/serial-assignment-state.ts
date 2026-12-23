import type { AssignSerialsResponse } from "./types";

export type SerialDraft = {
  /** Snapshot key of the server state (order version + item serials) this draft was edited on. */
  snapshotKey: string;
  text: string;
};

export type ScopedMessage = {
  snapshotKey: string;
  message: string;
};

export type OrderSerialsOverride = {
  baseVersion: string;
  version: string;
  serialsByItemId: Record<number, string[]>;
};

/** Builds a collision-free key for an order item's server serial assignment state. */
export function getSerialAssignmentSnapshotKey(
  version: string,
  assignedSerials: readonly string[],
): string {
  return JSON.stringify([version, assignedSerials]);
}

/**
 * Returns the user's draft only when it was edited on the current server snapshot;
 * otherwise resets to the server's assigned serial list so a stale draft can never
 * be submitted with a newer order version.
 */
export function resolveSerialDraftText(
  draft: SerialDraft | null,
  version: string,
  assignedSerials: readonly string[],
): string {
  const snapshotKey = getSerialAssignmentSnapshotKey(version, assignedSerials);
  if (draft && draft.snapshotKey === snapshotKey) {
    return draft.text;
  }
  return assignedSerials.join("\n");
}

/** Returns a snapshot-scoped message only while the form is still on that snapshot. */
export function resolveScopedMessage(
  scoped: ScopedMessage | null,
  snapshotKey: string,
): string | null {
  if (!scoped || scoped.snapshotKey !== snapshotKey) {
    return null;
  }
  return scoped.message;
}

/** Records a saved item's new order version and serial list until the server props catch up. */
export function applySavedSerialsOverride(
  previous: OrderSerialsOverride | null,
  baseVersion: string,
  saved: AssignSerialsResponse,
): OrderSerialsOverride {
  const previousItems =
    previous && previous.baseVersion === baseVersion
      ? previous.serialsByItemId
      : {};
  return {
    baseVersion,
    version: saved.version,
    serialsByItemId: {
      ...previousItems,
      [saved.itemId]: saved.serialNumbers,
    },
  };
}

/** Resolves the effective order version, discarding any override once server props advance. */
export function resolveOrderVersion(
  serverVersion: string,
  override: OrderSerialsOverride | null,
): string {
  return override && override.baseVersion === serverVersion
    ? override.version
    : serverVersion;
}

/** Resolves an item's assigned serials, discarding any override once server props advance. */
export function resolveItemSerials(
  serverVersion: string,
  itemId: number,
  serverSerials: string[],
  override: OrderSerialsOverride | null,
): string[] {
  if (
    override &&
    override.baseVersion === serverVersion &&
    Object.prototype.hasOwnProperty.call(override.serialsByItemId, itemId)
  ) {
    return override.serialsByItemId[itemId];
  }
  return serverSerials;
}
