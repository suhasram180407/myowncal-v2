import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

import { NOTIF_PREFS_CACHE_KEY } from "@/lib/storage";

/**
 * expo-notifications push/remote APIs were removed from Expo Go in SDK 53.
 * We detect Expo Go via Constants.executionEnvironment and skip the import
 * entirely so the native module never initialises and the warning never fires.
 */
const IS_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Only load the module when NOT running inside Expo Go
let Notifications: typeof import("expo-notifications") | null = null;
if (!IS_EXPO_GO) {
  try {
    Notifications = require("expo-notifications");
  } catch {
    // module unavailable — silently skip
  }
}

export type NotifPrefs = {
  enabled: boolean;
  breakfastReminder: boolean;
  lunchReminder: boolean;
  dinnerReminder: boolean;
  dailySummary: boolean;
  goalAlerts: boolean;
  weeklyReport: boolean;
};

export const DEFAULT_NOTIF_PREFS: NotifPrefs = {
  enabled: true,
  breakfastReminder: true,
  lunchReminder: true,
  dinnerReminder: true,
  dailySummary: true,
  goalAlerts: true,
  weeklyReport: false,
};

/** Stable identifiers — one schedule per type, prevents duplicates. */
export const NOTIF_IDENTIFIERS = {
  breakfast: "meal-reminder-breakfast",
  lunch: "meal-reminder-lunch",
  dinner: "meal-reminder-dinner",
  dailySummary: "daily-summary",
} as const;

const ANDROID_CHANNEL_ID = "meal-reminders";

const REMINDER_COPY = {
  breakfast: {
    title: "Breakfast Reminder",
    body: "Good morning! Time to log your breakfast 🍳",
    hour: 8,
    minute: 0,
  },
  lunch: {
    title: "Lunch Reminder",
    body: "Don't forget to track your lunch 🍛",
    hour: 13,
    minute: 0,
  },
  dinner: {
    title: "Dinner Reminder",
    body: "Track your dinner calories 🍽️",
    hour: 20,
    minute: 0,
  },
  dailySummary: {
    title: "Daily Summary",
    body: "Check your calorie summary for today.",
    hour: 21,
    minute: 0,
  },
} as const;

type SchedulableKey = keyof typeof NOTIF_IDENTIFIERS;

let handlerConfigured = false;

function isNativePlatform(): boolean {
  return Platform.OS === "ios" || Platform.OS === "android";
}

function isNotificationsAvailable(): boolean {
  return Notifications !== null && isNativePlatform();
}

export function configureNotificationHandler(): void {
  if (!isNotificationsAvailable() || handlerConfigured) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
  handlerConfigured = true;
}

export async function setupAndroidChannel(): Promise<void> {
  if (!isNotificationsAvailable() || Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: "Meal Reminders",
    importance: Notifications.AndroidImportance.HIGH,
    sound: "default",
    vibrationPattern: [0, 250, 250, 250],
  });
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (!isNotificationsAvailable()) return false;
  configureNotificationHandler();
  await setupAndroidChannel();

  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;

  const requested = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: false, allowSound: true },
  });
  return requested.granted;
}

async function cancelByIdentifier(identifier: string): Promise<void> {
  if (!isNotificationsAvailable()) return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const matches = scheduled.filter(
    (n) => n.identifier === identifier || n.content?.data?.identifier === identifier,
  );
  for (const n of matches) {
    await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
}

async function scheduleDaily(
  key: SchedulableKey,
  prefs: NotifPrefs,
): Promise<void> {
  if (!isNotificationsAvailable()) return;
  const id = NOTIF_IDENTIFIERS[key];
  const copy = REMINDER_COPY[key];

  const enabledMap: Record<SchedulableKey, boolean> = {
    breakfast: prefs.enabled && prefs.breakfastReminder,
    lunch: prefs.enabled && prefs.lunchReminder,
    dinner: prefs.enabled && prefs.dinnerReminder,
    dailySummary: prefs.enabled && prefs.dailySummary,
  };

  await cancelByIdentifier(id);
  if (!enabledMap[key]) return;

  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: {
      title: copy.title,
      body: copy.body,
      sound: true,
      data: { identifier: id, type: key },
      ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: copy.hour,
      minute: copy.minute,
    },
  });
}

export async function scheduleAllReminders(prefs: NotifPrefs): Promise<void> {
  if (!isNotificationsAvailable()) return;
  configureNotificationHandler();
  const granted = await requestNotificationPermissions();
  if (!granted) return;

  const keys = Object.keys(NOTIF_IDENTIFIERS) as SchedulableKey[];
  for (const key of keys) {
    await scheduleDaily(key, prefs);
  }
}

export async function cancelAllReminders(): Promise<void> {
  if (!isNotificationsAvailable()) return;
  for (const id of Object.values(NOTIF_IDENTIFIERS)) {
    await cancelByIdentifier(id);
  }
}

export async function loadNotifPrefs(): Promise<NotifPrefs> {
  const raw = await AsyncStorage.getItem(NOTIF_PREFS_CACHE_KEY);
  if (!raw) return { ...DEFAULT_NOTIF_PREFS };
  try {
    return { ...DEFAULT_NOTIF_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_NOTIF_PREFS };
  }
}

export async function saveNotifPrefs(prefs: NotifPrefs): Promise<void> {
  await AsyncStorage.setItem(NOTIF_PREFS_CACHE_KEY, JSON.stringify(prefs));
}

/** Call on app launch — reload prefs and sync schedules (no duplicates). */
export async function restoreNotificationsOnLaunch(): Promise<void> {
  if (!isNotificationsAvailable()) return;
  configureNotificationHandler();
  const prefs = await loadNotifPrefs();
  if (!prefs.enabled) {
    await cancelAllReminders();
    return;
  }
  const granted = await Notifications.getPermissionsAsync();
  if (!granted.granted) return;
  await scheduleAllReminders(prefs);
}

export async function applyNotifPrefChange(
  prefs: NotifPrefs,
  changedKey?: keyof NotifPrefs,
): Promise<void> {
  await saveNotifPrefs(prefs);
  if (!prefs.enabled) {
    await cancelAllReminders();
    return;
  }
  const granted = await requestNotificationPermissions();
  if (!granted) return;

  if (changedKey === "enabled" || !changedKey) {
    await scheduleAllReminders(prefs);
    return;
  }

  const map: Partial<Record<keyof NotifPrefs, SchedulableKey>> = {
    breakfastReminder: "breakfast",
    lunchReminder: "lunch",
    dinnerReminder: "dinner",
    dailySummary: "dailySummary",
  };
  const schedKey = changedKey ? map[changedKey] : undefined;
  if (schedKey) {
    await scheduleDaily(schedKey, prefs);
  } else {
    await scheduleAllReminders(prefs);
  }
}

/** Future AI/smart notifications — extend here (backend-driven). */
export type SmartNotificationPayload = {
  type: "calorie_warning" | "meal_reminder" | "recommendation" | "motivation";
  title: string;
  body: string;
  triggerAt?: Date;
};

export async function scheduleSmartNotification(
  _payload: SmartNotificationPayload,
): Promise<string | null> {
  // Placeholder for future AI-powered local notifications from backend analytics.
  return null;
}
