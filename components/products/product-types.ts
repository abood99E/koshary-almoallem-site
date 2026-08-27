export interface ProductListItem {
  id: string;
  code: string;
  category: string;
  nameAr: string;
  nameEn: string;
  diameterMm: string | null;
  lengthMm: string | null;
  defaultPriceUSD: string;
  defaultPriceIQD: string | null;
  lowStockThreshold: number;
  isActive: boolean;
  stockOnHand: number;
}

export const PRODUCT_CATEGORIES = [
  "SMOOTH",
  "SMOOTH_LARGE_ABUTMENT",
  "MICROTHREAD_LARGE_ABUTMENT",
  "ROUGH",
  "ROUGH_LARGE_ABUTMENT",
  "ROUGH_B",
  "MOT",
  "ORING",
  "MULTIUNIT",
  "ACCESSORY",
] as const;
