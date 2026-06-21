export interface ScannedFood {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity: number;
  unit: "g" | "serving";
}

interface OpenFoodProduct {
  product_name?: string;
  nutriments?: {
    "energy-kcal_100g"?: number;
    "energy-kcal"?: number;
    proteins_100g?: number;
    proteins?: number;
    carbohydrates_100g?: number;
    carbohydrates?: number;
    fat_100g?: number;
    fat?: number;
  };
}

export async function fetchFoodByBarcode(barcode: string): Promise<ScannedFood> {
  const response = await fetch(
    `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`,
    { headers: { "User-Agent": "NutriTrack-App/1.0" } },
  );
  if (!response.ok) throw new Error("Network error. Please try again.");
  const data = (await response.json()) as {
    status: number;
    product?: OpenFoodProduct;
  };
  if (data.status !== 1 || !data.product) {
    throw new Error("Product not found. Try entering nutrition info manually.");
  }
  const p = data.product;
  const n = p.nutriments ?? {};
  return {
    name: p.product_name?.trim() || "Unknown Product",
    calories: Math.round(n["energy-kcal_100g"] ?? n["energy-kcal"] ?? 0),
    protein: Math.round((n["proteins_100g"] ?? n["proteins"] ?? 0) * 10) / 10,
    carbs: Math.round((n["carbohydrates_100g"] ?? n["carbohydrates"] ?? 0) * 10) / 10,
    fat: Math.round((n["fat_100g"] ?? n["fat"] ?? 0) * 10) / 10,
    quantity: 100,
    unit: "g",
  };
}
