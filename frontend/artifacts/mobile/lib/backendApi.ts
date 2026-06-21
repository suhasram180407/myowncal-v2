import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "@/lib/api";
import { AUTH_TOKEN_KEY } from "@/lib/storage";
import type { ActivityLevel, FoodEntry, Gender, Goal, MealType, Unit, UserProfile } from "@/context/AppContext";

const TIMEOUT_MS = 30000; // increased to 30s to avoid aborts on slow first requests

export interface BackendProfile {
  id: number;
  username?: string | null;
  name: string;
  email: string;
  age?: number | null;
  gender?: Gender | null;
  weight?: number | null;
  height?: number | null;
  goal?: Goal | null;
  activity_level?: ActivityLevel | null;
  maintenance_calories?: number | null;
  target_calories?: number | null;
}

export interface BackendMeal {
  id: number;
  food_name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  meal_type: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

function mapActivityToApi(level: ActivityLevel): string {
  if (level === "very_active") return "athlete";
  return level;
}

function mapActivityFromApi(level?: string | null): ActivityLevel {
  if (level === "athlete") return "very_active";
  if (level === "sedentary" || level === "light" || level === "moderate" || level === "active") {
    return level;
  }
  return "moderate";
}

function mapMealTypeFromApi(mealType: string): MealType {
  return mealType === "snacks" ? "snack" : (mealType as MealType);
}

function mapMealTypeToApi(mealType: MealType): string {
  return mealType === "snack" ? "snacks" : mealType;
}

export function profileFromBackend(p: BackendProfile): UserProfile {
  const targetCalories = Math.round(p.target_calories ?? 2000);
  const protein = Math.round((targetCalories * 0.3) / 4);
  const fat = Math.round((targetCalories * 0.25) / 9);
  const carbs = Math.round((targetCalories * 0.45) / 4);
  const setupComplete = Boolean(
    p.age && p.weight && p.height && p.gender && p.activity_level && p.goal,
  );

  return {
    id: String(p.id),
    name: p.name,
    email: p.email,
    passwordHash: "",
    gender: (p.gender as Gender) ?? "other",
    age: p.age ?? 25,
    weightKg: p.weight ?? 70,
    heightCm: p.height ?? 170,
    activityLevel: mapActivityFromApi(p.activity_level),
    goal: (p.goal as Goal) ?? "maintain",
    targetCalories,
    targetProteinG: protein,
    targetCarbsG: carbs,
    targetFatG: fat,
    setupComplete,
  };
}

export function mealFromBackend(m: BackendMeal): FoodEntry {
  const date = m.created_at.split("T")[0];
  return {
    id: String(m.id),
    name: m.food_name,
    calories: Math.round(m.calories),
    protein: m.protein ?? 0,
    carbs: m.carbs ?? 0,
    fat: m.fats ?? 0,
    quantity: m.quantity,
    unit: (m.unit as Unit) || "serving",
    mealType: mapMealTypeFromApi(m.meal_type),
    date,
    createdAt: m.created_at,
  };
}

export async function getAuthToken(): Promise<string | null> {
  return AsyncStorage.getItem(AUTH_TOKEN_KEY);
}

export async function setAuthToken(token: string): Promise<void> {
  await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
}

export async function clearAuthToken(): Promise<void> {
  await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
}

async function parseError(res: Response): Promise<string> {
  const text = await res.text().catch(() => "");
  try {
    const json = JSON.parse(text) as { detail?: string | { msg?: string }[] };
    if (typeof json.detail === "string") return json.detail;
    if (Array.isArray(json.detail) && json.detail[0]?.msg) return json.detail[0].msg;
  } catch {
    /* ignore */
  }
  return text || `Request failed (${res.status})`;
}

async function request<T>(
  path: string,
  init?: RequestInit,
  options?: { auth?: boolean },
): Promise<T> {
  const auth = options?.auth !== false;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };

  if (auth) {
    const token = await getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(await parseError(res));
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiRegister(name: string, email: string, password: string): Promise<UserProfile> {
  const data = await request<BackendProfile>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  }, { auth: false });
  return profileFromBackend(data);
}

export async function apiLogin(email: string, password: string): Promise<void> {
  const data = await request<TokenResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }, { auth: false });
  await setAuthToken(data.access_token);
}

export async function apiGetProfile(): Promise<UserProfile> {
  const data = await request<BackendProfile>("/api/users/me");
  return profileFromBackend(data);
}

export async function apiUpdateProfile(body: {
  name?: string;
  age?: number;
  gender?: Gender;
  weightKg?: number;
  heightCm?: number;
  activityLevel?: ActivityLevel;
  goal?: Goal;
}): Promise<UserProfile> {
  const payload: Record<string, unknown> = {};
  if (body.name !== undefined) payload.name = body.name;
  if (body.age !== undefined) payload.age = body.age;
  if (body.gender !== undefined) payload.gender = body.gender;
  if (body.weightKg !== undefined) payload.weight = body.weightKg;
  if (body.heightCm !== undefined) payload.height = body.heightCm;
  if (body.activityLevel !== undefined) payload.activity_level = mapActivityToApi(body.activityLevel);
  if (body.goal !== undefined) payload.goal = body.goal;

  const data = await request<BackendProfile>("/api/users/me", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return profileFromBackend(data);
}

export async function apiLogMeal(entry: {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity: number;
  unit: Unit;
  mealType: MealType;
}): Promise<FoodEntry> {
  const data = await request<BackendMeal>("/api/meals/", {
    method: "POST",
    body: JSON.stringify({
      food_name: entry.name,
      quantity: entry.quantity,
      unit: entry.unit,
      calories: entry.calories,
      protein: entry.protein,
      carbs: entry.carbs,
      fats: entry.fat,
      meal_type: mapMealTypeToApi(entry.mealType),
    }),
  });
  return mealFromBackend(data);
}

export async function apiListMeals(day?: string): Promise<FoodEntry[]> {
  const path = day ? `/api/meals/?day=${day}` : "/api/meals/";
  const data = await request<BackendMeal[]>(path);
  return data.map(mealFromBackend);
}

export async function apiMealHistory(days = 30): Promise<FoodEntry[]> {
  const data = await request<BackendMeal[]>(`/api/meals/history?days=${days}`);
  return data.map(mealFromBackend);
}

export async function apiDeleteMeal(id: string): Promise<void> {
  await request<void>(`/api/meals/${id}`, { method: "DELETE" });
}
