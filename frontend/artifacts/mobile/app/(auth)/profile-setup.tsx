import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ActivityLevel, Gender, Goal } from "@/context/AppContext";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const GENDERS: { value: Gender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; desc: string }[] =
  [
    { value: "sedentary", label: "Sedentary", desc: "Little or no exercise" },
    { value: "light", label: "Light", desc: "Exercise 1-3 days/week" },
    { value: "moderate", label: "Moderate", desc: "Exercise 3-5 days/week" },
    { value: "active", label: "Active", desc: "Exercise 6-7 days/week" },
    { value: "very_active", label: "Very Active", desc: "Hard exercise daily" },
  ];

const GOALS: { value: Goal; label: string; desc: string; icon: string }[] = [
  { value: "lose", label: "Lose Weight", desc: "-500 kcal deficit", icon: "trending-down-outline" },
  { value: "maintain", label: "Maintain", desc: "Balanced intake", icon: "remove-outline" },
  { value: "gain", label: "Gain Muscle", desc: "+300 kcal surplus", icon: "trending-up-outline" },
];

export default function ProfileSetupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setupProfile } = useApp();
  const router = useRouter();

  const [gender, setGender] = useState<Gender>("male");
  const [age, setAge] = useState("25");
  const [weight, setWeight] = useState("70");
  const [height, setHeight] = useState("170");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("moderate");
  const [goal, setGoal] = useState<Goal>("maintain");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    const ageNum = parseInt(age, 10);
    const weightNum = parseFloat(weight);
    const heightNum = parseFloat(height);

    if (
      isNaN(ageNum) ||
      isNaN(weightNum) ||
      isNaN(heightNum) ||
      ageNum < 10 ||
      ageNum > 120 ||
      weightNum < 20 ||
      weightNum > 400 ||
      heightNum < 50 ||
      heightNum > 300
    ) {
      setError("Please enter valid values for age, weight, and height");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      await setupProfile({
        gender,
        age: ageNum,
        weightKg: weightNum,
        heightCm: heightNum,
        activityLevel,
        goal,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch {
      setError("Failed to save profile. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.scroll,
        {
          paddingTop: topPad + 24,
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 32,
        },
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: colors.foreground }]}>
        Tell us about you
      </Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        We&apos;ll calculate your daily calorie goal
      </Text>

      <Section label="Biological Sex">
        <View style={styles.row}>
          {GENDERS.map((g) => (
            <ChoiceChip
              key={g.value}
              label={g.label}
              selected={gender === g.value}
              onPress={() => setGender(g.value)}
              colors={colors}
            />
          ))}
        </View>
      </Section>

      <Section label="Age, Weight & Height">
        <View style={styles.row}>
          <NumberInput
            label="Age (yrs)"
            value={age}
            onChangeText={setAge}
            colors={colors}
          />
          <NumberInput
            label="Weight (kg)"
            value={weight}
            onChangeText={setWeight}
            colors={colors}
            decimal
          />
          <NumberInput
            label="Height (cm)"
            value={height}
            onChangeText={setHeight}
            colors={colors}
            decimal
          />
        </View>
      </Section>

      <Section label="Activity Level">
        <View style={styles.stack}>
          {ACTIVITY_LEVELS.map((a) => (
            <TouchableOpacity
              key={a.value}
              style={[
                styles.activityItem,
                {
                  backgroundColor:
                    activityLevel === a.value ? colors.accent : colors.surface,
                  borderColor:
                    activityLevel === a.value ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setActivityLevel(a.value)}
              activeOpacity={0.7}
            >
              <View style={styles.activityText}>
                <Text
                  style={[
                    styles.activityLabel,
                    {
                      color:
                        activityLevel === a.value
                          ? colors.accentForeground
                          : colors.foreground,
                    },
                  ]}
                >
                  {a.label}
                </Text>
                <Text
                  style={[
                    styles.activityDesc,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {a.desc}
                </Text>
              </View>
              {activityLevel === a.value && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={colors.primary}
                />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </Section>

      <Section label="Your Goal">
        <View style={styles.row}>
          {GOALS.map((g) => (
            <TouchableOpacity
              key={g.value}
              style={[
                styles.goalItem,
                {
                  backgroundColor:
                    goal === g.value ? colors.accent : colors.surface,
                  borderColor:
                    goal === g.value ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setGoal(g.value)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={g.icon as keyof typeof Ionicons.glyphMap}
                size={22}
                color={goal === g.value ? colors.primary : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.goalLabel,
                  {
                    color:
                      goal === g.value
                        ? colors.accentForeground
                        : colors.foreground,
                  },
                ]}
              >
                {g.label}
              </Text>
              <Text
                style={[styles.goalDesc, { color: colors.mutedForeground }]}
              >
                {g.desc}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Section>

      {error ? (
        <View
          style={[
            styles.errorBox,
            { backgroundColor: `${colors.destructive}15` },
          ]}
        >
          <Ionicons
            name="alert-circle-outline"
            size={16}
            color={colors.destructive}
          />
          <Text style={[styles.errorText, { color: colors.destructive }]}>
            {error}
          </Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={[
          styles.btn,
          {
            backgroundColor: isLoading
              ? `${colors.primary}80`
              : colors.primary,
          },
        ]}
        onPress={handleSave}
        disabled={isLoading}
        activeOpacity={0.8}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <Text style={[styles.btnText, { color: colors.primaryForeground }]}>
            Calculate My Goals
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
        {label.toUpperCase()}
      </Text>
      {children}
    </View>
  );
}

function ChoiceChip({
  label,
  selected,
  onPress,
  colors,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text
        style={[
          styles.chipText,
          { color: selected ? colors.primaryForeground : colors.foreground },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function NumberInput({
  label,
  value,
  onChangeText,
  colors,
  decimal,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  colors: ReturnType<typeof useColors>;
  decimal?: boolean;
}) {
  return (
    <View style={styles.numInputWrapper}>
      <Text style={[styles.numLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      <TextInput
        style={[
          styles.numInput,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            color: colors.foreground,
          },
        ]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={decimal ? "decimal-pad" : "number-pad"}
        returnKeyType="done"
        textAlign="center"
        placeholderTextColor={colors.mutedForeground}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginBottom: 32,
  },
  section: {
    gap: 12,
    marginBottom: 28,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  stack: {
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  numInputWrapper: {
    flex: 1,
    gap: 6,
  },
  numLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  numInput: {
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  activityItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  activityText: {
    gap: 2,
  },
  activityLabel: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  activityDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  goalItem: {
    flex: 1,
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 6,
  },
  goalLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  goalDesc: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  btn: {
    height: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
