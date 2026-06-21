import { useMemo } from "react";
import colors from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";

export function useColors() {
  const { colorScheme } = useTheme();
  return useMemo(() => {
    const palette = colorScheme === "dark" ? colors.dark : colors.light;
    return { ...palette, radius: colors.radius };
  }, [colorScheme]);
}
