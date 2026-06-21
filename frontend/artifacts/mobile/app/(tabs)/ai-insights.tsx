import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProfileHeaderButton } from "@/components/ProfileHeaderButton";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import {
  generateAIInsights,
  generateInsightSection,
  type AIInsightsBundle,
  type InsightSection,
} from "@/lib/ai";
import { loadNotifPrefs } from "@/lib/notifications";

function emptyInsights(): AIInsightsBundle {
  return generateAIInsights({
    entries: [],
    profile: null,
    notificationsEnabled: true,
    variationSeed: 1,
  });
}

export default function AIInsightsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { entries, profile, clearAllEntries, refreshEntries } = useApp();
  const [insights, setInsights] = useState<AIInsightsBundle>(() => emptyInsights());
  const [seeds, setSeeds] = useState<Record<InsightSection, number>>({
    daily: 1,
    weekly: 1,
    smart: 1,
    notification: 1,
    health: 1,
  });
  const [loadingSection, setLoadingSection] = useState<InsightSection | null>(null);
  const [notifEnabled, setNotifEnabled] = useState(true);
  useEffect(() => {
    loadNotifPrefs().then((p) => setNotifEnabled(p.enabled));
  }, []);

  const baseInput = useCallback(
    () => ({
      entries,
      profile,
      notificationsEnabled: notifEnabled,
    }),
    [entries, profile, notifEnabled],
  );

  useEffect(() => {
    setInsights(generateAIInsights(baseInput(), seeds));
  }, [entries, profile, notifEnabled, baseInput, seeds]);

  const regenerateSection = async (section: InsightSection) => {
    setLoadingSection(section);
    const nextSeed = seeds[section] + 1;
    setSeeds((prev) => ({ ...prev, [section]: nextSeed }));

    const generated = generateInsightSection(section, {
      ...baseInput(),
      variationSeed: nextSeed,
    });

    setInsights((prev) => {
      if (section === "daily") return { ...prev, dailySummary: generated as AIInsightsBundle["dailySummary"] };
      if (section === "weekly") return { ...prev, weeklyReport: generated as AIInsightsBundle["weeklyReport"] };
      if (section === "smart") {
        return { ...prev, smartRecommendation: generated as AIInsightsBundle["smartRecommendation"] };
      }
      if (section === "notification") {
        return { ...prev, notificationSummary: generated as AIInsightsBundle["notificationSummary"] };
      }
      return { ...prev, healthPatterns: generated as AIInsightsBundle["healthPatterns"] };
    });

    setLoadingSection(null);
  };

  const confirmClearData = () => {
    Alert.alert(
      "Clear meal logs?",
      "This removes all saved food entries from this device.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            await clearAllEntries();
            await refreshEntries();
            setInsights(
              generateAIInsights({
                entries: [],
                profile,
                notificationsEnabled: notifEnabled,
                variationSeed: 1,
              }),
            );
          },
        },
      ],
    );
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
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.foreground }]}>AI Insights</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Your AI coach talks to you using your saved meal data
          </Text>
        </View>
        <ProfileHeaderButton />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardBody, { color: colors.mutedForeground }]}>
          Log meals in the Log tab, then tap Generate on any card. Each tap rewrites guidance in different words using your latest calories, macros, and habits.
        </Text>
        <TouchableOpacity
          style={[styles.clearBtn, { borderColor: `${colors.destructive}55` }]}
          onPress={confirmClearData}
          activeOpacity={0.8}
        >
          <Ionicons name="trash-outline" size={16} color={colors.destructive} />
          <Text style={[styles.clearText, { color: colors.destructive }]}>Clear all meal data</Text>
        </TouchableOpacity>
      </View>

      <InsightCard
        icon="sunny-outline"
        iconColor="#F59E0B"
        title="Daily AI Summary"
        body={insights.dailySummary.summary}
        footer={insights.dailySummary.highlights?.join("\n")}
        loading={loadingSection === "daily"}
        onGenerate={() => regenerateSection("daily")}
        colors={colors}
      />

      <InsightCard
        icon="calendar-outline"
        iconColor="#6366F1"
        title="Weekly AI Report"
        body={insights.weeklyReport.report}
        loading={loadingSection === "weekly"}
        onGenerate={() => regenerateSection("weekly")}
        colors={colors}
      />

      <InsightCard
        icon="restaurant-outline"
        iconColor="#10B981"
        title="Smart Recommendation"
        body={insights.smartRecommendation.message}
        footer={
          insights.smartRecommendation.suggestedFoods?.length
            ? insights.smartRecommendation.suggestedFoods.map((f) => `• ${f}`).join("\n")
            : undefined
        }
        loading={loadingSection === "smart"}
        onGenerate={() => regenerateSection("smart")}
        colors={colors}
      />

      <InsightCard
        icon="notifications-outline"
        iconColor="#3B82F6"
        title="Notification Summary"
        body={insights.notificationSummary.message}
        loading={loadingSection === "notification"}
        onGenerate={() => regenerateSection("notification")}
        colors={colors}
      />

      <InsightCard
        icon="pulse-outline"
        iconColor="#8B5CF6"
        title="Health Pattern Analysis"
        body={insights.healthPatterns.summary}
        footer={insights.healthPatterns.patterns.map((p) => `• ${p}`).join("\n")}
        loading={loadingSection === "health"}
        onGenerate={() => regenerateSection("health")}
        colors={colors}
      />

      <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>
        Notification ON/OFF does not affect AI insights. Coaching is based only on saved food logs.
      </Text>
    </ScrollView>
  );
}

function InsightCard({
  icon,
  iconColor,
  title,
  body,
  footer,
  loading,
  onGenerate,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  body: string;
  footer?: string;
  loading?: boolean;
  onGenerate: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconBox, { backgroundColor: `${iconColor}18` }]}>
          <Ionicons name={icon} size={20} color={iconColor} />
        </View>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>{title}</Text>
        <TouchableOpacity
          style={[styles.smallBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={onGenerate}
          activeOpacity={0.8}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <>
              <Ionicons name="sparkles" size={14} color={colors.primary} />
              <Text style={[styles.smallBtnText, { color: colors.primary }]}>Generate</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
      <Text style={[styles.coachText, { color: colors.foreground }]}>{body}</Text>
      {footer ? (
        <Text style={[styles.cardFooter, { color: colors.mutedForeground }]}>{footer}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 14 },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  title: { fontSize: 26, fontWeight: "700" },
  subtitle: { fontSize: 14, marginTop: 2, lineHeight: 20 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 10,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 16, fontWeight: "600", flex: 1 },
  cardBody: { fontSize: 13, lineHeight: 20 },
  coachText: { fontSize: 14, lineHeight: 22 },
  cardFooter: { fontSize: 13, lineHeight: 20, marginTop: 4 },
  clearBtn: {
    borderWidth: 1,
    borderRadius: 12,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  clearText: { fontSize: 13, fontWeight: "600" },
  smallBtn: {
    borderWidth: 1,
    borderRadius: 10,
    height: 30,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 4,
    minWidth: 92,
  },
  smallBtnText: { fontSize: 11, fontWeight: "600" },
  disclaimer: { fontSize: 12, textAlign: "center", lineHeight: 18, marginTop: 8 },
});
