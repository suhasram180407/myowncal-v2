import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ActivityLevel, Goal } from "@/context/AppContext";
import { useApp } from "@/context/AppContext";
import { useTheme } from "@/context/ThemeContext";
import { useColors } from "@/hooks/useColors";
import {
  applyNotifPrefChange,
  loadNotifPrefs,
  type NotifPrefs,
} from "@/lib/notifications";

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Sedentary",
  light: "Lightly Active",
  moderate: "Moderately Active",
  active: "Active",
  very_active: "Very Active",
};

const GOAL_LABELS: Record<Goal, string> = {
  lose: "Lose Weight",
  maintain: "Maintain Weight",
  gain: "Gain Muscle",
};

const GOAL_ICONS: Record<Goal, keyof typeof Ionicons.glyphMap> = {
  lose: "trending-down-outline",
  maintain: "remove-outline",
  gain: "trending-up-outline",
};

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, logout } = useApp();
  const { isDark, toggleColorScheme } = useTheme();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(true);

  useEffect(() => {
    loadNotifPrefs().then((prefs) => {
      setNotifEnabled(prefs.enabled);
    });
  }, []);

  async function toggleNotifications() {
    Haptics.selectionAsync();
    const next = !notifEnabled;
    setNotifEnabled(next);
    const current = await loadNotifPrefs();
    const updated: NotifPrefs = { ...current, enabled: next };
    await applyNotifPrefChange(updated, "enabled");
  }

  function confirmLogout() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          setIsLoggingOut(true);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  if (!profile) {
    return (
      <View style={[styles.flex, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const initials = profile.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.scroll, { paddingTop: topPad + 16, paddingBottom: bottomPad }]}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => router.back()}
        activeOpacity={0.7}
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={20} color={colors.foreground} />
      </TouchableOpacity>

      <View style={styles.profileHeader}>
        <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
          <Text style={[styles.avatarText, { color: colors.primary }]}>{initials}</Text>
        </View>
        <Text style={[styles.profileName, { color: colors.foreground }]}>{profile.name}</Text>
        <Text style={[styles.profileEmail, { color: colors.mutedForeground }]}>{profile.email}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>Daily Targets</Text>
        <View style={styles.goalsGrid}>
          <GoalItem icon="flame-outline" label="Calories" value={`${profile.targetCalories}`} unit="kcal" color={colors.calories} colors={colors} />
          <GoalItem icon="barbell-outline" label="Protein" value={`${profile.targetProteinG}`} unit="g" color={colors.protein} colors={colors} />
          <GoalItem icon="pizza-outline" label="Carbs" value={`${profile.targetCarbsG}`} unit="g" color={colors.carbs} colors={colors} />
          <GoalItem icon="water-outline" label="Fat" value={`${profile.targetFatG}`} unit="g" color={colors.fat} colors={colors} />
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>Body Stats</Text>
        <InfoRow icon="person-outline" label="Age" value={`${profile.age} years`} colors={colors} />
        <Separator colors={colors} />
        <InfoRow icon="scale-outline" label="Weight" value={`${profile.weightKg} kg`} colors={colors} />
        <Separator colors={colors} />
        <InfoRow icon="resize-outline" label="Height" value={`${profile.heightCm} cm`} colors={colors} />
        <Separator colors={colors} />
        <InfoRow icon="pulse-outline" label="Activity" value={ACTIVITY_LABELS[profile.activityLevel]} colors={colors} />
        <Separator colors={colors} />
        <InfoRow icon={GOAL_ICONS[profile.goal]} label="Goal" value={GOAL_LABELS[profile.goal]} colors={colors} />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>Preferences</Text>
        <View style={styles.prefRow}>
          <View style={[styles.prefIcon, { backgroundColor: isDark ? "#1E293B" : "#F1F5F9" }]}>
            <Ionicons name={isDark ? "moon" : "sunny"} size={18} color={isDark ? "#A78BFA" : "#F59E0B"} />
          </View>
          <View style={styles.prefText}>
            <Text style={[styles.prefLabel, { color: colors.foreground }]}>
              {isDark ? "Dark Mode" : "Light Mode"}
            </Text>
          </View>
          <Switch
            value={isDark}
            onValueChange={async () => { Haptics.selectionAsync(); await toggleColorScheme(); }}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
        <Separator colors={colors} />
        <View style={styles.prefRow}>
          <View style={[styles.prefIcon, { backgroundColor: notifEnabled ? "#FEF3C7" : colors.surface }]}>
            <Ionicons
              name={notifEnabled ? "notifications" : "notifications-off-outline"}
              size={18}
              color={notifEnabled ? "#F59E0B" : colors.mutedForeground}
            />
          </View>
          <View style={styles.prefText}>
            <Text style={[styles.prefLabel, { color: colors.foreground }]}>Notifications</Text>
            <Text style={[styles.prefSub, { color: colors.mutedForeground }]}>
              {notifEnabled ? "On" : "Off"}
            </Text>
          </View>
          <Switch
            value={notifEnabled}
            onValueChange={toggleNotifications}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#fff"
          />
          <TouchableOpacity
            style={[styles.chevronBtn, { backgroundColor: colors.surface }]}
            onPress={() => router.push("/notifications")}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.editBtn, { borderColor: colors.primary, backgroundColor: colors.accent }]}
        onPress={() => router.push("/(auth)/profile-setup")}
        activeOpacity={0.7}
      >
        <Ionicons name="pencil-outline" size={18} color={colors.primary} />
        <Text style={[styles.editBtnText, { color: colors.primary }]}>Edit Profile & Goals</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.logoutBtn, { backgroundColor: `${colors.destructive}12`, borderColor: `${colors.destructive}30` }]}
        onPress={confirmLogout}
        disabled={isLoggingOut}
        activeOpacity={0.7}
      >
        <Ionicons name="log-out-outline" size={18} color={colors.destructive} />
        <Text style={[styles.logoutText, { color: colors.destructive }]}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function GoalItem({ icon, label, value, unit, color, colors }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  unit: string;
  color: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={[styles.goalItem, { backgroundColor: `${color}10` }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.goalValue, { color: colors.foreground }]}>
        {value}<Text style={[styles.goalUnit, { color: colors.mutedForeground }]}> {unit}</Text>
      </Text>
      <Text style={[styles.goalLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value, colors }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color={colors.mutedForeground} />
      <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

function Separator({ colors }: { colors: ReturnType<typeof useColors> }) {
  return <View style={[styles.separator, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 20, gap: 16 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
    marginBottom: 4,
  },
  profileHeader: { alignItems: "center", gap: 6, paddingBottom: 8 },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  avatarText: { fontSize: 28, fontWeight: "700" },
  profileName: { fontSize: 22, fontWeight: "700" },
  profileEmail: { fontSize: 14 },
  card: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 14 },
  cardTitle: { fontSize: 16, fontWeight: "600" },
  goalsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  goalItem: { width: "47%", borderRadius: 14, padding: 14, gap: 4 },
  goalValue: { fontSize: 20, fontWeight: "700" },
  goalUnit: { fontSize: 13 },
  goalLabel: { fontSize: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  infoLabel: { flex: 1, fontSize: 14 },
  infoValue: { fontSize: 14, fontWeight: "500" },
  separator: { height: 1, marginLeft: 30 },
  prefRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  prefIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  prefText: { flex: 1 },
  prefLabel: { fontSize: 15, fontWeight: "500" },
  prefSub: { fontSize: 12, marginTop: 1 },
  chevronBtn: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  editBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 52, borderRadius: 14, borderWidth: 1.5 },
  editBtnText: { fontSize: 15, fontWeight: "600" },
  logoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 52, borderRadius: 14, borderWidth: 1 },
  logoutText: { fontSize: 15, fontWeight: "600" },
});
