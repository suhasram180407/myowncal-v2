import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface WeeklyChartProps {
  data: { date: string; calories: number }[];
  goal: number;
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function WeeklyChart({ data, goal }: WeeklyChartProps) {
  const colors = useColors();
  const maxVal = Math.max(...data.map((d) => d.calories), goal, 1);

  return (
    <View style={styles.container}>
      <View style={styles.bars}>
        {data.map((item, i) => {
          const barHeight = Math.max((item.calories / maxVal) * 140, 4);
          const goalHeight = (goal / maxVal) * 140;
          const isOver = item.calories > goal;
          const dayLabel =
            DAY_LABELS[new Date(item.date + "T12:00:00").getDay()];
          const isToday = item.date === new Date().toISOString().split("T")[0];

          return (
            <View key={i} style={styles.barWrapper}>
              <View style={[styles.barContainer, { height: 140 }]}>
                {goal > 0 && (
                  <View
                    style={[
                      styles.goalLine,
                      {
                        bottom: goalHeight,
                        borderColor: colors.mutedForeground,
                      },
                    ]}
                  />
                )}
                <View
                  style={[
                    styles.bar,
                    {
                      height: barHeight,
                      backgroundColor: isOver
                        ? colors.destructive
                        : isToday
                          ? colors.primary
                          : `${colors.primary}60`,
                      borderRadius: 6,
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.dayLabel,
                  {
                    color: isToday ? colors.primary : colors.mutedForeground,
                    fontFamily: isToday
                      ? "Inter_600SemiBold"
                      : "Inter_400Regular",
                  },
                ]}
              >
                {dayLabel}
              </Text>
              {item.calories > 0 && (
                <Text
                  style={[styles.calLabel, { color: colors.mutedForeground }]}
                >
                  {item.calories >= 1000
                    ? `${(item.calories / 1000).toFixed(1)}k`
                    : item.calories}
                </Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 4,
  },
  barWrapper: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  barContainer: {
    width: "100%",
    justifyContent: "flex-end",
    alignItems: "center",
    position: "relative",
  },
  bar: {
    width: "100%",
  },
  goalLine: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: "dashed",
  },
  dayLabel: {
    fontSize: 11,
  },
  calLabel: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
});
