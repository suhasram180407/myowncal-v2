import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useColorScheme } from "react-native";

type ColorScheme = "light" | "dark";

interface ThemeContextType {
  colorScheme: ColorScheme;
  isDark: boolean;
  toggleColorScheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

const THEME_KEY = "nt_color_scheme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [override, setOverride] = useState<ColorScheme | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then((val) => {
      if (val === "light" || val === "dark") setOverride(val);
    });
  }, []);

  const colorScheme: ColorScheme =
    override ?? (system === "dark" ? "dark" : "light");

  const toggleColorScheme = useCallback(async () => {
    const next: ColorScheme = colorScheme === "dark" ? "light" : "dark";
    setOverride(next);
    await AsyncStorage.setItem(THEME_KEY, next);
  }, [colorScheme]);

  const value = useMemo(
    () => ({
      colorScheme,
      isDark: colorScheme === "dark",
      toggleColorScheme,
    }),
    [colorScheme, toggleColorScheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
