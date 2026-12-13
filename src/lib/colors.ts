const SIMPLE_COLOR_HEX_MAP: Record<string, string> = {
  black: "#18181B",
  brown: "#6B4423",
  "dark brown": "#4A2E16",
  "light brown": "#9C6B43",
  peach: "#F4B89A",
  white: "#F5F5F4",
  tan: "#C89D66",
  beige: "#DECBB1",
  cream: "#F3EAD8",
  grey: "#71717A",
  gray: "#71717A",
  navy: "#1E3A5F",
  blue: "#2563EB",
  red: "#B91C1C",
  maroon: "#6B1D2F",
  green: "#2F5D3A",
  olive: "#556B2F",
  pink: "#E899B8",
  yellow: "#EAB308",
  orange: "#EA580C",
  silver: "#CBD5E1",
  gold: "#D4AF37",
  camel: "#C19A6B",
  khaki: "#B5A67D",
};

export const SIMPLE_COLOR_PRESETS = [
  "Black",
  "Brown",
  "White",
  "Peach",
  "Tan",
  "Beige",
  "Cream",
  "Grey",
  "Navy",
  "Red",
] as const;

export function resolveColorHex(name: string, providedHex?: string): string {
  if (providedHex && /^#[0-9a-fA-F]{6}$/.test(providedHex)) {
    return providedHex;
  }
  const normalized = name.trim().toLowerCase();
  return SIMPLE_COLOR_HEX_MAP[normalized] ?? "#A1A1AA";
}

export function formatCurrency(amount: number): string {
  return `Rs. ${new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}
