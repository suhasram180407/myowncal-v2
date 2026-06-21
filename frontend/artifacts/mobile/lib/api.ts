/**
 * Backend API client — FastAPI + dataset + ML.
 * Set EXPO_PUBLIC_API_URL in .env (required for Expo Go on physical device).
 */
const ENV_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");

const DEFAULT_API_URL = "http://172.31.220.97:8000";

function resolveBaseUrl(): string {
  return ENV_URL || DEFAULT_API_URL;
}

export const BASE_URL = resolveBaseUrl();

export interface FoodSearchResult {
  food_name: string;
  display_name?: string;
  category: string | null;
  serving_size: string;
  quantity_unit?: string;
  default_quantity?: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence_score: number;
  source: string;
}

export interface FoodLogResult {
  food_name: string;
  display_name: string;
  meal_type: string;
  quantity: number;
  serving_size: string;
  quantity_unit: string;
  category: string | null;
  source: string;
  confidence_score: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MLPrediction {
  predicted_calories: number;
  predicted_category: string;
  category_probabilities: Record<string, number>;
  input_features: Record<string, number>;
}

const DEFAULT_TIMEOUT_MS = 8000;

function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

/** Check backend connectivity */
export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${BASE_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

/** Fuzzy search — GET /foods/search?q= */
export async function searchFoods(
  query: string,
  signal?: AbortSignal,
): Promise<FoodSearchResult[]> {
  if (!query.trim()) return [];
  const res = await fetchWithTimeout(
    `${BASE_URL}/foods/search?q=${encodeURIComponent(query.trim())}`,
    { signal },
  );
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(err || `Search failed (${res.status})`);
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

/** Food details — GET /foods/details/{name} */
export async function getFoodDetails(
  foodName: string,
  signal?: AbortSignal,
): Promise<FoodSearchResult | null> {
  if (!foodName.trim()) return null;
  const encoded = encodeURIComponent(foodName.trim());
  const res = await fetchWithTimeout(`${BASE_URL}/foods/details/${encoded}`, { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Details failed (${res.status})`);
  return (await res.json()) as FoodSearchResult;
}

/** ML fallback — POST /foods/predict */
export async function predictFood(
  foodName: string,
  nutrition?: { protein: number; carbs: number; fat: number },
): Promise<FoodSearchResult> {
  const res = await fetchWithTimeout(`${BASE_URL}/foods/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ food_name: foodName, ...nutrition }),
  });
  if (!res.ok) throw new Error(`Predict failed (${res.status})`);
  return (await res.json()) as FoodSearchResult;
}

/** Scaled log entry — POST /foods/log */
export async function logFoodToBackend(
  foodName: string,
  quantity: number,
  mealType: string,
): Promise<FoodLogResult> {
  const res = await fetchWithTimeout(`${BASE_URL}/foods/log`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ food_name: foodName, quantity, meal_type: mealType }),
  });
  if (!res.ok) throw new Error(`Log failed (${res.status})`);
  return (await res.json()) as FoodLogResult;
}

/** Legacy ML predict from macros — POST /api/predict/ */
export async function predictNutrition(nutrition: {
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
}): Promise<MLPrediction | null> {
  try {
    const res = await fetchWithTimeout(`${BASE_URL}/api/predict/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nutrition),
    });
    if (!res.ok) return null;
    return (await res.json()) as MLPrediction;
  } catch {
    return null;
  }
}

/** Scale nutrition: final = base × quantity */
export function scaleNutrition(
  base: { calories: number; protein: number; carbs: number; fat: number },
  quantity: number,
): { calories: number; protein: number; carbs: number; fat: number } {
  const q = quantity > 0 ? quantity : 1;
  return {
    calories: Math.round(base.calories * q),
    protein: Math.round(base.protein * q * 10) / 10,
    carbs: Math.round(base.carbs * q * 10) / 10,
    fat: Math.round(base.fat * q * 10) / 10,
  };
}

export function getApiInfo(): string {
  return `API: ${BASE_URL}`;
}

/** Generic JSON fetch for future AI/analytics endpoints. */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetchWithTimeout(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}
