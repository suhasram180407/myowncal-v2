import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalorieRing } from "@/components/CalorieRing";
import { ProfileHeaderButton } from "@/components/ProfileHeaderButton";
import { MacroBar } from "@/components/MacroBar";
import { MealCard } from "@/components/MealCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, getTodayEntries, deleteEntry } = useApp();
  const router = useRouter();

  const entries = getTodayEntries();

  const totals = useMemo(() => {
    return entries.reduce(
      (acc, e) => ({
        calories: acc.calories + e.calories,
        protein: acc.protein + e.protein,
        carbs: acc.carbs + e.carbs,
        fat: acc.fat + e.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [entries]);

  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const mealGroups = useMemo(() => {
    const groups: Record<string, typeof entries> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: [],
    };
    entries.forEach((e) => {
      if (groups[e.mealType]) groups[e.mealType].push(e);
    });
    return groups;
  }, [entries]);

  const mealColors: Record<string, string> = {
    breakfast: colors.breakfast,
    lunch: colors.lunch,
    dinner: colors.dinner,
    snack: colors.snack,
  };

  const mealLabels: Record<string, string> = {
    breakfast: "Breakfast",
    lunch: "Lunch",
    dinner: "Dinner",
    snack: "Snack",
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.scroll,
        { paddingTop: topPad + 16, paddingBottom: bottomPad },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={() => {}} />
      }
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {greeting}
          </Text>
          <Text style={[styles.name, { color: colors.foreground }]}>
            {profile?.name ?? "there"}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <View
            style={[
              styles.dateChip,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name="calendar-outline"
              size={14}
              color={colors.mutedForeground}
            />
            <Text style={[styles.dateText, { color: colors.mutedForeground }]}>
              {now.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </Text>
          </View>
          <ProfileHeaderButton />
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.ringWrapper}>
          <CalorieRing
            consumed={Math.round(totals.calories)}
            goal={profile?.targetCalories ?? 2000}
            size={200}
          />
        </View>

        <View
          style={[styles.divider, { backgroundColor: colors.border }]}
        />

        <View style={styles.macros}>
          <MacroBar
            label="Protein"
            current={totals.protein}
            goal={profile?.targetProteinG ?? 150}
            color={colors.protein}
          />
          <MacroBar
            label="Carbs"
            current={totals.carbs}
            goal={profile?.targetCarbsG ?? 225}
            color={colors.carbs}
          />
          <MacroBar
            label="Fat"
            current={totals.fat}
            goal={profile?.targetFatG ?? 55}
            color={colors.fat}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.logBtn, { backgroundColor: colors.primary }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push("/(tabs)/log");
        }}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={20} color={colors.primaryForeground} />
        <Text style={[styles.logBtnText, { color: colors.primaryForeground }]}>
          Log Food
        </Text>
      </TouchableOpacity>

      {Object.entries(mealGroups).some(([, g]) => g.length > 0) ? (
        <View style={styles.meals}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Today&apos;s Log
          </Text>
          {Object.entries(mealGroups).map(([type, group]) =>
            group.length > 0 ? (
              <View key={type}>
                <View style={styles.mealHeader}>
                  <View
                    style={[
                      styles.mealDot,
                      { backgroundColor: mealColors[type] },
                    ]}
                  />
                  <Text
                    style={[styles.mealLabel, { color: colors.mutedForeground }]}
                  >
                    {mealLabels[type]}
                  </Text>
                  <Text
                    style={[
                      styles.mealCalTotal,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    {group.reduce((s, e) => s + e.calories, 0)} kcal
                  </Text>
                </View>
                {group.map((entry) => (
                  <MealCard
                    key={entry.id}
                    entry={entry}
                    onDelete={deleteEntry}
                    mealColor={mealColors[entry.mealType]}
                  />
                ))}
              </View>
            ) : null,
          )}
        </View>
      ) : (
        <View style={styles.empty}>
          <Ionicons
            name="restaurant-outline"
            size={40}
            color={colors.mutedForeground}
          />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No meals logged yet
          </Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Tap &quot;Log Food&quot; to add your first meal today
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 20,
    gap: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  greeting: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  name: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  dateChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  dateText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 20,
  },
  ringWrapper: {
    alignItems: "center",
  },
  divider: {
    height: 1,
  },
  macros: {
    gap: 14,
  },
  logBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
    borderRadius: 14,
  },
  logBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  meals: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  mealHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
    marginTop: 4,
  },
  mealDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  mealLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    flex: 1,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  mealCalTotal: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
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
