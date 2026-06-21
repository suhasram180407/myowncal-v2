import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import {
  applyNotifPrefChange,
  DEFAULT_NOTIF_PREFS,
  loadNotifPrefs,
  type NotifPrefs,
} from "@/lib/notifications";

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_NOTIF_PREFS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifPrefs().then((p) => {
      setPrefs(p);
      setLoading(false);
    });
  }, []);

  async function toggle<K extends keyof NotifPrefs>(key: K) {
    Haptics.selectionAsync();
    const updated = { ...prefs, [key]: !prefs[key] };
    if (key === "enabled" && !updated.enabled) {
      (Object.keys(updated) as (keyof NotifPrefs)[]).forEach((k) => {
        if (k !== "enabled") (updated[k] as boolean) = false;
      });
    }
    setPrefs(updated);
    await applyNotifPrefChange(updated, key);
  }

  const topPad = Platform.OS === "web" ? 60 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom + 24;

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.scroll,
        { paddingTop: topPad, paddingBottom: bottomPad },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Notifications</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.masterRow}>
          <View style={[styles.iconBox, { backgroundColor: `${colors.primary}18` }]}>
            <Ionicons name="notifications" size={22} color={colors.primary} />
          </View>
          <View style={styles.masterText}>
            <Text style={[styles.masterLabel, { color: colors.foreground }]}>All Notifications</Text>
            <Text style={[styles.masterSub, { color: colors.mutedForeground }]}>
              {prefs.enabled ? "Notifications are on" : "All notifications silenced"}
            </Text>
          </View>
          <Switch
            value={prefs.enabled}
            onValueChange={() => toggle("enabled")}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>MEAL REMINDERS</Text>

        <NotifRow
          icon="sunny-outline"
          iconColor="#F59E0B"
          label="Breakfast Reminder"
          sub="8:00 AM daily"
          value={prefs.enabled && prefs.breakfastReminder}
          disabled={!prefs.enabled}
          onToggle={() => toggle("breakfastReminder")}
          colors={colors}
        />
        <Divider colors={colors} />
        <NotifRow
          icon="restaurant-outline"
          iconColor="#3B82F6"
          label="Lunch Reminder"
          sub="1:00 PM daily"
          value={prefs.enabled && prefs.lunchReminder}
          disabled={!prefs.enabled}
          onToggle={() => toggle("lunchReminder")}
          colors={colors}
        />
        <Divider colors={colors} />
        <NotifRow
          icon="moon-outline"
          iconColor="#8B5CF6"
          label="Dinner Reminder"
          sub="8:00 PM daily"
          value={prefs.enabled && prefs.dinnerReminder}
          disabled={!prefs.enabled}
          onToggle={() => toggle("dinnerReminder")}
          colors={colors}
        />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>INSIGHTS</Text>

        <NotifRow
          icon="flame-outline"
          iconColor="#EF4444"
          label="Calorie Goal Alerts"
          sub="Coming soon — AI-powered warnings"
          value={prefs.enabled && prefs.goalAlerts}
          disabled={!prefs.enabled}
          onToggle={() => toggle("goalAlerts")}
          colors={colors}
        />
        <Divider colors={colors} />
        <NotifRow
          icon="stats-chart-outline"
          iconColor="#10B981"
          label="Daily Summary"
          sub="9:00 PM daily"
          value={prefs.enabled && prefs.dailySummary}
          disabled={!prefs.enabled}
          onToggle={() => toggle("dailySummary")}
          colors={colors}
        />
        <Divider colors={colors} />
        <NotifRow
          icon="calendar-outline"
          iconColor="#6366F1"
          label="Weekly Report"
          sub="Coming soon — Sunday recap"
          value={prefs.enabled && prefs.weeklyReport}
          disabled={!prefs.enabled}
          onToggle={() => toggle("weeklyReport")}
          colors={colors}
        />
      </View>

      <Text style={[styles.footer, { color: colors.mutedForeground }]}>
        Local reminders use your device timezone. Grant notification permission when prompted.
      </Text>
    </ScrollView>
  );
}

function NotifRow({
  icon,
  iconColor,
  label,
  sub,
  value,
  disabled,
  onToggle,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  label: string;
  sub: string;
  value: boolean;
  disabled: boolean;
  onToggle: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={[styles.notifRow, disabled && styles.notifRowDisabled]}>
      <View style={[styles.rowIconBox, { backgroundColor: `${iconColor}18` }]}>
        <Ionicons name={icon} size={18} color={disabled ? colors.mutedForeground : iconColor} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, { color: disabled ? colors.mutedForeground : colors.foreground }]}>
          {label}
        </Text>
        <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>{sub}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        disabled={disabled}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#fff"
      />
    </View>
  );
}

function Divider({ colors }: { colors: ReturnType<typeof useColors> }) {
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 20, gap: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  card: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 16 },
  masterRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  iconBox: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  masterText: { flex: 1 },
  masterLabel: { fontSize: 16, fontWeight: "600" },
  masterSub: { fontSize: 13, marginTop: 2 },
  sectionTitle: { fontSize: 11, fontWeight: "600", letterSpacing: 1, marginBottom: -4 },
  notifRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  notifRowDisabled: { opacity: 0.5 },
  rowIconBox: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1 },
  rowLabel: { fontSize: 14, fontWeight: "500" },
  rowSub: { fontSize: 12, marginTop: 2 },
  divider: { height: 1, marginLeft: 48 },
  footer: { fontSize: 12, textAlign: "center", lineHeight: 18, paddingHorizontal: 8 },
});
