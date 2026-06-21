import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ActivityIndicator, View } from "react-native";
import {
  apiDeleteMeal,
  apiGetProfile,
  apiLogin,
  apiLogMeal,
  apiMealHistory,
  apiRegister,
  apiUpdateProfile,
  clearAuthToken,
  getAuthToken,
  profileFromBackend,
} from "@/lib/backendApi";

export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";
export type Goal = "lose" | "maintain" | "gain";
export type Gender = "male" | "female" | "other";
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type Unit = "g" | "ml" | "oz" | "serving";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  gender: Gender;
  age: number;
  weightKg: number;
  heightCm: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  targetCalories: number;
  targetProteinG: number;
  targetCarbsG: number;
  targetFatG: number;
  setupComplete: boolean;
}

export interface FoodEntry {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity: number;
  unit: Unit;
  mealType: MealType;
  date: string;
  createdAt: string;
}

function getTodayString(): string {
  return new Date().toISOString().split("T")[0];
}

interface AppContextType {
  isAuthenticated: boolean;
  profile: UserProfile | null;
  entries: FoodEntry[];
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setupProfile: (data: {
    gender: Gender;
    age: number;
    weightKg: number;
    heightCm: number;
    activityLevel: ActivityLevel;
    goal: Goal;
  }) => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  addEntry: (
    entry: Omit<FoodEntry, "id" | "createdAt" | "date"> & { date?: string },
  ) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  clearAllEntries: () => Promise<void>;
  refreshEntries: () => Promise<void>;
  getEntriesForDate: (date: string) => FoodEntry[];
  getTodayEntries: () => FoodEntry[];
  getWeeklyData: () => { date: string; calories: number }[];
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [entries, setEntries] = useState<FoodEntry[]>([]);

  const loadMeals = useCallback(async () => {
    const meals = await apiMealHistory(30);
    setEntries(meals);
  }, []);

  const restoreSession = useCallback(async () => {
    const token = await getAuthToken();
    if (!token) {
      setIsAuthenticated(false);
      setProfile(null);
      setEntries([]);
      return;
    }
    const p = await apiGetProfile();
    setProfile(p);
    setIsAuthenticated(true);
    await loadMeals();
  }, [loadMeals]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await restoreSession();
      } catch (e) {
        console.warn("Session restore failed:", e);
        await clearAuthToken();
        setIsAuthenticated(false);
        setProfile(null);
        setEntries([]);
      } finally {
        if (!cancelled) setIsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [restoreSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      await apiLogin(email, password);
      const p = await apiGetProfile();
      setProfile(p);
      setIsAuthenticated(true);
      await loadMeals();
    },
    [loadMeals],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await apiRegister(name, email, password);
      await apiLogin(email, password);
      const p = await apiGetProfile();
      setProfile(p);
      setIsAuthenticated(true);
      setEntries([]);
    },
    [],
  );

  const logout = useCallback(async () => {
    await clearAuthToken();
    setProfile(null);
    setIsAuthenticated(false);
    setEntries([]);
  }, []);

  const setupProfile = useCallback(
    async (data: {
      gender: Gender;
      age: number;
      weightKg: number;
      heightCm: number;
      activityLevel: ActivityLevel;
      goal: Goal;
    }) => {
      const updated = await apiUpdateProfile(data);
      setProfile(updated);
    },
    [],
  );

  const updateProfile = useCallback(async (data: Partial<UserProfile>) => {
    const updated = await apiUpdateProfile({
      name: data.name,
      age: data.age,
      gender: data.gender,
      weightKg: data.weightKg,
      heightCm: data.heightCm,
      activityLevel: data.activityLevel,
      goal: data.goal,
    });
    setProfile(updated);
  }, []);

  const addEntry = useCallback(
    async (
      entry: Omit<FoodEntry, "id" | "createdAt" | "date"> & { date?: string },
    ) => {
      const saved = await apiLogMeal({
        name: entry.name,
        calories: entry.calories,
        protein: entry.protein,
        carbs: entry.carbs,
        fat: entry.fat,
        quantity: entry.quantity,
        unit: entry.unit,
        mealType: entry.mealType,
      });
      setEntries((prev) => [...prev.filter((e) => e.id !== saved.id), saved]);
    },
    [],
  );

  const deleteEntry = useCallback(async (id: string) => {
    await apiDeleteMeal(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const clearAllEntries = useCallback(async () => {
    const ids = [...entries];
    for (const e of ids) {
      await apiDeleteMeal(e.id);
    }
    setEntries([]);
  }, [entries]);

  const refreshEntries = useCallback(async () => {
    await loadMeals();
  }, [loadMeals]);

  const getEntriesForDate = useCallback(
    (date: string) => entries.filter((e) => e.date === date),
    [entries],
  );

  const getTodayEntries = useCallback(() => {
    return entries.filter((e) => e.date === getTodayString());
  }, [entries]);

  const getWeeklyData = useCallback(() => {
    const result: { date: string; calories: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const dayEntries = entries.filter((e) => e.date === dateStr);
      const calories = dayEntries.reduce((sum, e) => sum + e.calories, 0);
      result.push({ date: dateStr, calories });
    }
    return result;
  }, [entries]);

  const contextValue = useMemo(
    () => ({
      isAuthenticated,
      profile,
      entries,
      login,
      register,
      logout,
      setupProfile,
      updateProfile,
      addEntry,
      deleteEntry,
      clearAllEntries,
      refreshEntries,
      getEntriesForDate,
      getTodayEntries,
      getWeeklyData,
    }),
    [
      isAuthenticated,
      profile,
      entries,
      login,
      register,
      logout,
      setupProfile,
      updateProfile,
      addEntry,
      deleteEntry,
      clearAllEntries,
      refreshEntries,
      getEntriesForDate,
      getTodayEntries,
      getWeeklyData,
    ],
  );

  if (!isReady) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#22C55E" />
      </View>
    );
  }

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
