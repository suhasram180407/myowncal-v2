import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useColors } from "@/hooks/useColors";

interface CalorieRingProps {
  consumed: number;
  goal: number;
  size?: number;
}

export function CalorieRing({ consumed, goal, size = 200 }: CalorieRingProps) {
  const colors = useColors();
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = goal > 0 ? Math.min(consumed / goal, 1) : 0;
  const strokeDashoffset = circumference * (1 - progress);
  const remaining = Math.max(goal - consumed, 0);
  const isOver = consumed > goal;

  const ringColor = isOver ? colors.destructive : colors.primary;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.border}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.inner}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>
          {isOver ? "Over by" : "Remaining"}
        </Text>
        <Text style={[styles.value, { color: isOver ? colors.destructive : colors.foreground }]}>
          {isOver ? consumed - goal : remaining}
        </Text>
        <Text style={[styles.unit, { color: colors.mutedForeground }]}>kcal</Text>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Text style={[styles.goalText, { color: colors.mutedForeground }]}>
          {consumed} / {goal}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  inner: {
    alignItems: "center",
    gap: 2,
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 48,
    fontFamily: "Inter_700Bold",
    lineHeight: 54,
  },
  unit: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  divider: {
    width: 40,
    height: 1,
    marginVertical: 6,
  },
  goalText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
});
