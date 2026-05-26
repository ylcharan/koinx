export function formatINR(
  value: number,
  opts?: { maximumFractionDigits?: number },
) {
  const nf = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: opts?.maximumFractionDigits ?? 0,
  });
  return nf.format(value);
}

export function formatNumber(
  value: number,
  opts?: { maximumFractionDigits?: number },
) {
  const nf = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: opts?.maximumFractionDigits ?? 6,
  });
  return nf.format(value);
}

export function formatSignedINR(
  value: number,
  opts?: { maximumFractionDigits?: number },
) {
  const abs = Math.abs(value);
  const formatted = formatINR(abs, opts);
  return value < 0 ? `- ${formatted}` : formatted;
}
