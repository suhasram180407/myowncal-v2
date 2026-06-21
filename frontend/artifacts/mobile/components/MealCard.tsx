import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import type { FoodEntry, MealType } from "@/context/AppContext";

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

const MEAL_ICONS: Record<MealType, keyof typeof Ionicons.glyphMap> = {
  breakfast: "sunny-outline",
  lunch: "restaurant-outline",
  dinner: "moon-outline",
  snack: "cafe-outline",
};

interface MealCardProps {
  entry: FoodEntry;
  onDelete: (id: string) => void;
  mealColor: string;
}

export function MealCard({ entry, onDelete, mealColor }: MealCardProps) {
  const colors = useColors();

  function handleDelete() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      "Delete Entry",
      `Remove "${entry.name}" from your log?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onDelete(entry.id);
          },
        },
      ],
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={[styles.iconWrapper, { backgroundColor: `${mealColor}18` }]}>
        <Ionicons
          name={MEAL_ICONS[entry.mealType]}
          size={18}
          color={mealColor}
        />
      </View>
      <View style={styles.info}>
        <Text
          style={[styles.name, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {entry.name}
        </Text>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>
          {MEAL_LABELS[entry.mealType]} · {entry.quantity}
          {entry.unit}
        </Text>
        <View style={styles.macros}>
          <MacroPill value={entry.protein} label="P" color={colors.protein} />
          <MacroPill value={entry.carbs} label="C" color={colors.carbs} />
          <MacroPill value={entry.fat} label="F" color={colors.fat} />
        </View>
      </View>
      <View style={styles.right}>
        <Text style={[styles.calories, { color: colors.foreground }]}>
          {entry.calories}
        </Text>
        <Text style={[styles.kcal, { color: colors.mutedForeground }]}>
          kcal
        </Text>
        <TouchableOpacity
          onPress={handleDelete}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.deleteBtn}
        >
          <Ionicons
            name="trash-outline"
            size={16}
            color={colors.mutedForeground}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function MacroPill({
  value,
  label,
  color,
}: {
  value: number;
  label: string;
  color: string;
}) {
  return (
    <View style={[styles.pill, { backgroundColor: `${color}18` }]}>
      <Text style={[styles.pillText, { color }]}>
        {label} {Math.round(value)}g
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  meta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  macros: {
    flexDirection: "row",
    gap: 5,
    marginTop: 2,
  },
  pill: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  pillText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  right: {
    alignItems: "flex-end",
    gap: 1,
  },
  calories: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  kcal: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  deleteBtn: {
    marginTop: 6,
  },
});
