import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface MacroBarProps {
  label: string;
  current: number;
  goal: number;
  color: string;
  unit?: string;
}

export function MacroBar({
  label,
  current,
  goal,
  color,
  unit = "g",
}: MacroBarProps) {
  const colors = useColors();
  const progress = goal > 0 ? Math.min(current / goal, 1) : 0;
  const isOver = current > goal;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
        <Text style={[styles.values, { color: colors.mutedForeground }]}>
          <Text style={{ color: isOver ? colors.destructive : colors.foreground, fontFamily: "Inter_600SemiBold" }}>
            {Math.round(current)}
          </Text>
          {" / "}
          {Math.round(goal)}
          {unit}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.muted }]}>
        <View
          style={[
            styles.fill,
            {
              backgroundColor: isOver ? colors.destructive : color,
              width: `${progress * 100}%`,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  values: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 4,
    minWidth: 4,
  },
});
