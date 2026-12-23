/** What the API answers to a preview, and to the import itself when it is done. */
export type ProductImport = {
  /** Set when the file as a whole cannot be used. There are no rows then. */
  problem: ImportFileProblem | null;
  /** Headers in the file that mean nothing to the API. These columns are skipped. */
  unknownColumns: string[];
  createdCount: number;
  updatedCount: number;
  unchangedCount: number;
  invalidCount: number;
  rows: ImportRow[];
};

export type ImportFileProblem =
  | "unreadable"
  | "notUtf8"
  | "noSkuColumn"
  | "repeatedColumn"
  | "noRows"
  | "tooManyRows";

export type ImportRow = {
  /** The row number as Excel shows it. */
  number: number;
  sku: string;
  name: string;
  action: "create" | "update" | "unchanged" | "invalid";
  /** Empty for unchanged and invalid rows. */
  changes: ImportChange[];
  /** Only for invalid rows. */
  errors: ImportRowError[];
};

export type ImportChange = {
  /** The Vietnamese header, for example "Giá VND". */
  column: string;
  /** Null for a new product. The values are ready to show. */
  before: string | null;
  after: string;
};

export type ImportRowError = {
  column: string;
  code: ImportErrorCode;
};

export type ImportErrorCode =
  | "required"
  | "invalidNumber"
  | "invalidPrice"
  | "priceTierConflict"
  | "resellerPriceConflict"
  | "invalidYesNo"
  | "invalidSku"
  | "invalidSlug"
  | "invalidSpec"
  | "invalidVideoUrl"
  | "outOfRange"
  | "tooLong"
  | "unreadableCell"
  | "unknownCategory"
  | "unknownBrand"
  | "repeatedSku"
  | "slugTaken"
  | "slugReserved"
  | "priceNotAllowed"
  | "onSale"
  | "stockTracksSerials";
