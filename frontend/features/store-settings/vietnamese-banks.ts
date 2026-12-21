export type VietnameseBank = {
  bin: string;
  name: string;
};

/** Common Vietnamese banks with their 6-digit NAPAS BIN and short display name for VietQR. */
export const VIETNAMESE_BANKS: readonly VietnameseBank[] = [
  { name: "Vietcombank", bin: "970436" },
  { name: "VietinBank", bin: "970415" },
  { name: "BIDV", bin: "970418" },
  { name: "Agribank", bin: "970405" },
  { name: "MB Bank", bin: "970422" },
  { name: "Techcombank", bin: "970407" },
  { name: "ACB", bin: "970416" },
  { name: "VPBank", bin: "970432" },
  { name: "TPBank", bin: "970423" },
  { name: "Sacombank", bin: "970403" },
  { name: "HDBank", bin: "970437" },
  { name: "VIB", bin: "970441" },
  { name: "SHB", bin: "970443" },
  { name: "Eximbank", bin: "970431" },
  { name: "MSB", bin: "970426" },
  { name: "OCB", bin: "970448" },
  { name: "SeABank", bin: "970440" },
  { name: "LPBank", bin: "970449" },
  { name: "Nam A Bank", bin: "970428" },
  { name: "Bac A Bank", bin: "970409" },
  { name: "PVcomBank", bin: "970412" },
  { name: "ABBANK", bin: "970425" },
  { name: "VietABank", bin: "970427" },
  { name: "BVBank", bin: "970454" },
  { name: "KienlongBank", bin: "970452" },
  { name: "NCB", bin: "970419" },
  { name: "PGBank", bin: "970430" },
  { name: "BaoViet Bank", bin: "970438" },
  { name: "Shinhan Bank", bin: "970424" },
] as const;

export function findVietnameseBankByBin(
  bin: string | null | undefined,
): VietnameseBank | undefined {
  if (!bin) return undefined;
  const trimmed = bin.trim();
  return VIETNAMESE_BANKS.find((bank) => bank.bin === trimmed);
}
