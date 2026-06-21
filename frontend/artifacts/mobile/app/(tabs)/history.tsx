import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MealCard } from "@/components/MealCard";
import { ProfileHeaderButton } from "@/components/ProfileHeaderButton";
import { WeeklyChart } from "@/components/WeeklyChart";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function getLast7Days(): { date: string; label: string; short: string }[] {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const label = d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    const short = i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" });
    days.push({ date: dateStr, label, short });
  }
  return days;
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { getEntriesForDate, deleteEntry, profile, getWeeklyData } = useApp();

  const days = useMemo(() => getLast7Days(), []);
  const today = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState(today);

  const weeklyData = getWeeklyData();
  const selectedEntries = getEntriesForDate(selectedDate);

  const totals = useMemo(() => {
    return selectedEntries.reduce(
      (acc, e) => ({
        calories: acc.calories + e.calories,
        protein: acc.protein + e.protein,
        carbs: acc.carbs + e.carbs,
        fat: acc.fat + e.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [selectedEntries]);

  const mealColors: Record<string, string> = {
    breakfast: colors.breakfast,
    lunch: colors.lunch,
    dinner: colors.dinner,
    snack: colors.snack,
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  const selectedDay = days.find((d) => d.date === selectedDate);

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.scroll,
        { paddingTop: topPad + 16, paddingBottom: bottomPad },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.foreground }]}>History</Text>
        <ProfileHeaderButton />
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>
          Weekly Overview
        </Text>
        <WeeklyChart data={weeklyData} goal={profile?.targetCalories ?? 2000} />
      </View>

      <View>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          SELECT DAY
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayScroll}
        >
          {days.map((day) => {
            const dayEntries = getEntriesForDate(day.date);
            const dayCals = dayEntries.reduce((s, e) => s + e.calories, 0);
            const isSelected = day.date === selectedDate;
            return (
              <TouchableOpacity
                key={day.date}
                style={[
                  styles.dayChip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setSelectedDate(day.date)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dayShort,
                    {
                      color: isSelected ? colors.primaryForeground : colors.mutedForeground,
                    },
                  ]}
                >
                  {day.short}
                </Text>
                {dayCals > 0 && (
                  <Text
                    style={[
                      styles.dayCals,
                      {
                        color: isSelected
                          ? `${colors.primaryForeground}cc`
                          : colors.mutedForeground,
                      },
                    ]}
                  >
                    {dayCals}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {selectedDay && (
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.summaryDate, { color: colors.foreground }]}>
            {selectedDay.label}
          </Text>
          <View style={styles.summaryRow}>
            <StatBadge
              label="Calories"
              value={`${Math.round(totals.calories)}`}
              unit="kcal"
              color={colors.calories}
              colors={colors}
            />
            <StatBadge
              label="Protein"
              value={`${Math.round(totals.protein)}`}
              unit="g"
              color={colors.protein}
              colors={colors}
            />
            <StatBadge
              label="Carbs"
              value={`${Math.round(totals.carbs)}`}
              unit="g"
              color={colors.carbs}
              colors={colors}
            />
            <StatBadge
              label="Fat"
              value={`${Math.round(totals.fat)}`}
              unit="g"
              color={colors.fat}
              colors={colors}
            />
          </View>
          {profile && (
            <View style={styles.goalRow}>
              <Ionicons
                name="flag-outline"
                size={13}
                color={colors.mutedForeground}
              />
              <Text
                style={[styles.goalText, { color: colors.mutedForeground }]}
              >
                Goal: {profile.targetCalories} kcal
              </Text>
              {totals.calories > 0 && (
                <Text
                  style={[
                    styles.goalDiff,
                    {
                      color:
                        totals.calories > profile.targetCalories
                          ? colors.destructive
                          : colors.primary,
                    },
                  ]}
                >
                  {totals.calories > profile.targetCalories
                    ? `+${Math.round(totals.calories - profile.targetCalories)} over`
                    : `${Math.round(profile.targetCalories - totals.calories)} remaining`}
                </Text>
              )}
            </View>
          )}
        </View>
      )}

      {selectedEntries.length > 0 ? (
        <View style={styles.entriesList}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Food Log
          </Text>
          {selectedEntries.map((entry) => (
            <MealCard
              key={entry.id}
              entry={entry}
              onDelete={deleteEntry}
              mealColor={mealColors[entry.mealType]}
            />
          ))}
        </View>
      ) : (
        <View style={styles.empty}>
          <Ionicons
            name="calendar-outline"
            size={40}
            color={colors.mutedForeground}
          />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No entries
          </Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            No food was logged for this day
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function StatBadge({
  label,
  value,
  unit,
  color,
  colors,
}: {
  label: string;
  value: string;
  unit: string;
  color: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={[styles.statBadge, { backgroundColor: `${color}12` }]}>
      <Text style={[styles.statValue, { color }]}>
        {value}
        <Text style={styles.statUnit}>{unit}</Text>
      </Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 20,
    gap: 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 10,
  },
  dayScroll: {
    gap: 8,
    paddingRight: 4,
  },
  dayChip: {
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    minWidth: 60,
    gap: 2,
  },
  dayShort: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  dayCals: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  summaryCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  summaryDate: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  summaryRow: {
    flexDirection: "row",
    gap: 8,
  },
  statBadge: {
    flex: 1,
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
    gap: 2,
  },
  statValue: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  statUnit: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  goalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  goalText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  goalDiff: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  entriesList: {
    gap: 10,
  },
  empty: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
