import type { FoodEntry, UserProfile } from "@/context/AppContext";

export type InsightSection =
  | "daily"
  | "weekly"
  | "smart"
  | "notification"
  | "health";

export interface DailyAISummary {
  summary: string;
  caloriesConsumed?: number;
  highlights?: string[];
}

export interface WeeklyAIReport {
  report: string;
  daysOnTarget?: number;
  totalDays?: number;
}

export interface SmartRecommendation {
  message: string;
  remainingCalories?: number;
  suggestedFoods?: string[];
}

export interface NotificationSummaryInsight {
  message: string;
  remindersEnabled?: boolean;
}

export interface HealthPatternAnalysis {
  patterns: string[];
  summary: string;
}

export interface AIInsightsBundle {
  dailySummary: DailyAISummary;
  weeklyReport: WeeklyAIReport;
  smartRecommendation: SmartRecommendation;
  notificationSummary: NotificationSummaryInsight;
  healthPatterns: HealthPatternAnalysis;
  generatedAt: string;
  source: "local-ai" | "api";
}

type GenerateInput = {
  entries: FoodEntry[];
  profile: UserProfile | null;
  notificationsEnabled: boolean;
  variationSeed?: number;
  section?: InsightSection;
};

const RECOMMENDATION_POOL = {
  highProtein: [
    "Paneer bhurji with cucumber salad (~380 kcal, high protein)",
    "2 boiled eggs + sauteed spinach (~220 kcal)",
    "Greek yogurt with chia and berries (~280 kcal)",
    "Grilled chicken with mixed vegetables (~420 kcal)",
    "Tofu stir-fry with bell peppers (~340 kcal)",
    "Moong dal cheela with mint chutney (~310 kcal)",
  ],
  balanced: [
    "Moong dal khichdi with curd (~450 kcal)",
    "Oats with nuts and banana (~380 kcal)",
    "2 rotis + mixed sabzi + bowl of curd (~520 kcal)",
    "Brown rice with rajma (~480 kcal)",
    "Quinoa veggie bowl with olive oil (~410 kcal)",
    "Idli (2) with sambar (~320 kcal)",
  ],
  lowCalorie: [
    "Clear vegetable soup (~120 kcal)",
    "Sprout salad with lemon (~180 kcal)",
    "Fruit bowl + buttermilk (~200 kcal)",
    "Paneer tikka salad (~250 kcal)",
    "Roasted makhana (~150 kcal)",
    "Steamed corn + cucumber (~140 kcal)",
  ],
};

function formatDay(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().split("T")[0];
}

function pickVariant<T>(items: T[], seed: number): T {
  return items[Math.abs(seed) % items.length];
}

function pickN(items: string[], seed: number, count: number): string[] {
  const ranked = items
    .map((item, i) => ({ item, score: (seed * 41 + i * 19) % 1000 }))
    .sort((a, b) => a.score - b.score)
    .slice(0, count)
    .map((x) => x.item);
  return ranked;
}

function totals(entries: FoodEntry[]) {
  return entries.reduce(
    (acc, e) => ({
      calories: acc.calories + e.calories,
      protein: acc.protein + e.protein,
      carbs: acc.carbs + e.carbs,
      fat: acc.fat + e.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

function mealLogged(entries: FoodEntry[], meal: FoodEntry["mealType"]) {
  return entries.some((e) => e.mealType === meal);
}

function mealNames(entries: FoodEntry[], meal: FoodEntry["mealType"]): string {
  return entries
    .filter((e) => e.mealType === meal)
    .map((e) => e.name)
    .join(", ");
}

function getLast7(entries: FoodEntry[]) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = formatDay(6 - i);
    const dayEntries = entries.filter((e) => e.date === date);
    return { date, entries: dayEntries, totals: totals(dayEntries) };
  });
}

function pct(current: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.round((current / goal) * 100);
}

function buildDailySummary(input: GenerateInput, seed: number): DailyAISummary {
  const today = formatDay(0);
  const todayEntries = input.entries.filter((e) => e.date === today);
  const t = totals(todayEntries);
  const targetCal = input.profile?.targetCalories ?? 2000;
  const targetProtein = input.profile?.targetProteinG ?? 120;
  const targetCarbs = input.profile?.targetCarbsG ?? 220;
  const targetFat = input.profile?.targetFatG ?? 55;

  const hasBreakfast = mealLogged(todayEntries, "breakfast");
  const hasLunch = mealLogged(todayEntries, "lunch");
  const hasDinner = mealLogged(todayEntries, "dinner");
  const missingMeals = [
    !hasBreakfast ? "breakfast" : null,
    !hasLunch ? "lunch" : null,
    !hasDinner ? "dinner" : null,
  ].filter(Boolean) as string[];

  const remaining = targetCal - t.calories;
  const proteinPct = pct(t.protein, targetProtein);
  const carbsPct = pct(t.carbs, targetCarbs);
  const fatPct = pct(t.fat, targetFat);

  if (todayEntries.length === 0) {
    const emptyMsgs = [
      "I checked your log for today and there are no meals saved yet. Once you log breakfast, lunch, and dinner, I can give you a precise calorie and macro breakdown.",
      "Today’s food log is empty on my side. Add your first meal in the Log tab, then tap Generate and I’ll coach you with exact numbers.",
      "No entries found for today. Start logging meals and I’ll tell you exactly how close you are to your daily calorie and protein targets.",
    ];
    return { summary: pickVariant(emptyMsgs, seed), caloriesConsumed: 0, highlights: [] };
  }

  const completeMsgs = [
    `Looking at your full day: you logged ${todayEntries.length} item(s) for ${Math.round(t.calories)} kcal (goal ${targetCal}). Protein is ${Math.round(t.protein)}g (${proteinPct}% of ${targetProtein}g), carbs ${Math.round(t.carbs)}g (${carbsPct}%), fat ${Math.round(t.fat)}g (${fatPct}%). ${
      remaining >= 0
        ? `You still have about ${Math.round(remaining)} kcal room today.`
        : `You are about ${Math.round(Math.abs(remaining))} kcal above target.`
    }`,
    `Here’s your day in numbers: ${Math.round(t.calories)}/${targetCal} kcal, protein ${Math.round(t.protein)}/${targetProtein}g, carbs ${Math.round(t.carbs)}/${targetCarbs}g, fat ${Math.round(t.fat)}/${targetFat}g. ${
      proteinPct < 80
        ? "Protein is the main gap right now."
        : proteinPct >= 100
          ? "Protein target is already met."
          : "Macros are moving in a balanced direction."
    }`,
    `Based on today’s saved meals, your intake is ${Math.round(t.calories)} kcal. Breakfast: ${hasBreakfast ? mealNames(todayEntries, "breakfast") || "logged" : "not logged"}. Lunch: ${hasLunch ? mealNames(todayEntries, "lunch") || "logged" : "not logged"}. Dinner: ${hasDinner ? mealNames(todayEntries, "dinner") || "logged" : "not logged"}.`,
  ];

  const partialMsgs = [
    `So far today you’re at ${Math.round(t.calories)} kcal with ${todayEntries.length} logged meal(s). Missing: ${missingMeals.join(", ")}. Current macros — protein ${Math.round(t.protein)}g, carbs ${Math.round(t.carbs)}g, fat ${Math.round(t.fat)}g.`,
    `Your day is still in progress: ${Math.round(t.calories)} kcal logged, ${Math.round(remaining)} kcal ${remaining >= 0 ? "remaining" : "over target"}. Please log ${missingMeals.join(" and ")} for a complete AI summary.`,
    `I can see partial data today (${Math.round(t.calories)} kcal). Protein is at ${proteinPct}% of goal. Log ${missingMeals.join(", ")} and I’ll refine this coaching instantly.`,
  ];

  const dayComplete = hasBreakfast && hasLunch && hasDinner;
  const highlights: string[] = [];
  if (proteinPct < 75) highlights.push(`Protein behind target (${proteinPct}%)`);
  if (carbsPct > 110) highlights.push(`Carbs above target (${carbsPct}%)`);
  if (remaining < 0) highlights.push(`Calories over by ${Math.round(Math.abs(remaining))} kcal`);
  if (dayComplete) highlights.push("All major meals logged");

  return {
    summary: pickVariant(dayComplete ? completeMsgs : partialMsgs, seed),
    caloriesConsumed: Math.round(t.calories),
    highlights,
  };
}

function buildWeeklyReport(input: GenerateInput, seed: number): WeeklyAIReport {
  const last7 = getLast7(input.entries);
  const loggedDays = last7.filter((d) => d.entries.length > 0);
  const target = input.profile?.targetCalories ?? 2000;
  const onTargetDays = loggedDays.filter((d) => d.totals.calories <= target).length;
  const avg =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((s, d) => s + d.totals.calories, 0) / loggedDays.length)
      : 0;

  if (loggedDays.length < 6) {
    const needMore = [
      `I need more consistency before a true weekly report. You logged ${loggedDays.length}/7 day(s). Keep entering meals for 6–7 days and I’ll analyze habit changes and calorie trends.`,
      `Weekly coaching unlocks after ~6 continuous logging days. Current streak data: ${loggedDays.length} day(s). Continue daily logging and regenerate this card.`,
      `Not enough weekly data yet (${loggedDays.length} logged day(s)). Your weekly AI report becomes specific once your routine is captured across the week.`,
    ];
    return { report: pickVariant(needMore, seed), daysOnTarget: onTargetDays, totalDays: loggedDays.length };
  }

  const firstHalf = loggedDays.slice(0, Math.ceil(loggedDays.length / 2));
  const secondHalf = loggedDays.slice(Math.ceil(loggedDays.length / 2));
  const firstAvg =
    firstHalf.reduce((s, d) => s + d.totals.calories, 0) / Math.max(1, firstHalf.length);
  const secondAvg =
    secondHalf.reduce((s, d) => s + d.totals.calories, 0) / Math.max(1, secondHalf.length);
  const trend = secondAvg - firstAvg;

  const weeklyMsgs = [
    `Over ${loggedDays.length} logged days, you hit your calorie target on ${onTargetDays} day(s). Weekly average: ${avg} kcal/day (goal ${target}). ${
      trend > 80
        ? "Calories trended upward in the second half of the week."
        : trend < -80
          ? "Calories trended downward in the second half of the week."
          : "Your weekly calorie pattern stayed fairly stable."
    }`,
    `Weekly check-in: average intake ${avg} kcal/day, target ${target} kcal. You were on-target ${onTargetDays}/${loggedDays.length} days. ${
      onTargetDays >= 5
        ? "This is strong consistency."
        : "There is room to tighten daily portion control."
    }`,
    `From your saved logs, weekly protein and calorie rhythm shows ${onTargetDays} compliant days. Average calories ${avg}. ${
      trend >= 0 ? `Recent days ran ~${Math.round(Math.abs(trend))} kcal higher than earlier days.` : `Recent days ran ~${Math.round(Math.abs(trend))} kcal lower than earlier days.`
    }`,
  ];

  return {
    report: pickVariant(weeklyMsgs, seed),
    daysOnTarget: onTargetDays,
    totalDays: loggedDays.length,
  };
}

function buildSmartRecommendation(input: GenerateInput, seed: number): SmartRecommendation {
  const today = formatDay(0);
  const todayEntries = input.entries.filter((e) => e.date === today);
  const t = totals(todayEntries);
  const target = input.profile?.targetCalories ?? 2000;
  const remaining = target - t.calories;

  const pool =
    remaining > 500
      ? RECOMMENDATION_POOL.balanced
      : remaining > 200
        ? RECOMMENDATION_POOL.highProtein
        : RECOMMENDATION_POOL.lowCalorie;
  const suggestions = pickN(pool, seed, 3);

  const msgs =
    remaining > 0
      ? [
          `You have about ${Math.round(remaining)} kcal left today. Based on your current macros, these options fit well:`,
          `With ${Math.round(remaining)} kcal remaining, I’d prioritize these meals to balance your day without overshooting:`,
          `Your log shows room for ~${Math.round(remaining)} kcal. Try one of these portion-controlled options next:`,
        ]
      : [
          "You are at or above today’s calorie target. If you still want to eat, choose a lighter high-protein option:",
          "Target reached for today. If hungry, keep portions small and protein-focused:",
          "Calorie goal is complete. Prefer low-calorie, high-satiety options if needed:",
        ];

  return {
    message: pickVariant(msgs, seed),
    remainingCalories: Math.round(remaining),
    suggestedFoods: suggestions,
  };
}

function buildNotificationSummary(input: GenerateInput, seed: number): NotificationSummaryInsight {
  const msgs = input.notificationsEnabled
    ? [
        "Reminders are ON (breakfast, lunch, dinner, daily summary). This only helps you log on time — your AI insights are calculated from saved meals, not notification status.",
        "Notification reminders are active. They do not change AI calculations; I still analyze only the food entries you save.",
        "Your reminders are enabled. Think of notifications as logging prompts. AI coaching below is independent and based on your meal history.",
      ]
    : [
        "Reminders are OFF, and that is fine. AI insights still work from your saved meal data only.",
        "You turned notifications off. I can still coach you using logged calories/macros — reminders are optional.",
        "No reminder alerts right now. AI Insights remains fully active from your food log data.",
      ];
  return {
    message: pickVariant(msgs, seed),
    remindersEnabled: input.notificationsEnabled,
  };
}

function buildHealthPatterns(input: GenerateInput, seed: number): HealthPatternAnalysis {
  const last7 = getLast7(input.entries);
  const logged = last7.filter((d) => d.entries.length > 0);

  if (logged.length === 0) {
    return {
      summary: pickVariant(
        [
          "I do not have enough logged meals yet to detect habits.",
          "No meal history found for pattern analysis. Start logging and regenerate.",
        ],
        seed,
      ),
      patterns: ["Log at least 3–4 days to unlock pattern detection."],
    };
  }

  const breakfastSkips = logged.filter((d) => !mealLogged(d.entries, "breakfast")).length;
  const lunchSkips = logged.filter((d) => !mealLogged(d.entries, "lunch")).length;
  const dinnerHeavy = logged.filter((d) => {
    const dinnerCals = d.entries
      .filter((e) => e.mealType === "dinner")
      .reduce((s, e) => s + e.calories, 0);
    return dinnerCals > d.totals.calories * 0.5 && d.totals.calories > 0;
  }).length;
  const snackHeavy = logged.filter((d) =>
    d.entries.some((e) => e.mealType === "snack" && e.calories > 250),
  ).length;

  const patterns: string[] = [];
  if (breakfastSkips > 0) {
    patterns.push(`Breakfast skipped or missing on ${breakfastSkips}/${logged.length} logged day(s).`);
  }
  if (lunchSkips > 0) {
    patterns.push(`Lunch was missing on ${lunchSkips}/${logged.length} logged day(s).`);
  }
  if (dinnerHeavy > 0) {
    patterns.push(`Dinner contributed >50% of daily calories on ${dinnerHeavy} day(s).`);
  }
  if (snackHeavy > 0) {
    patterns.push(`High-calorie snacks (>250 kcal) appeared on ${snackHeavy} day(s).`);
  }
  if (patterns.length === 0) {
    patterns.push("Meal timing and distribution look consistent across your recent logs.");
  }

  const summaries = [
    "Here’s what your recent eating pattern tells me:",
    "I analyzed your saved meals for habit signals:",
    "From your last logged days, these behavior patterns stand out:",
  ];

  return {
    summary: pickVariant(summaries, seed),
    patterns,
  };
}

export function generateInsightSection(
  section: InsightSection,
  input: GenerateInput,
): AIInsightsBundle[keyof AIInsightsBundle] | DailyAISummary | WeeklyAIReport | SmartRecommendation | NotificationSummaryInsight | HealthPatternAnalysis {
  const seed = input.variationSeed ?? 1;
  switch (section) {
    case "daily":
      return buildDailySummary(input, seed);
    case "weekly":
      return buildWeeklyReport(input, seed);
    case "smart":
      return buildSmartRecommendation(input, seed);
    case "notification":
      return buildNotificationSummary(input, seed);
    case "health":
      return buildHealthPatterns(input, seed);
  }
}

export function generateAIInsights(
  input: GenerateInput,
  sectionSeeds?: Partial<Record<InsightSection, number>>,
): AIInsightsBundle {
  const fallback = input.variationSeed ?? 1;
  const s = (key: InsightSection) => sectionSeeds?.[key] ?? fallback;
  const base = { ...input };
  return {
    source: "local-ai",
    generatedAt: new Date().toISOString(),
    dailySummary: buildDailySummary({ ...base, variationSeed: s("daily") }, s("daily")),
    weeklyReport: buildWeeklyReport({ ...base, variationSeed: s("weekly") }, s("weekly")),
    smartRecommendation: buildSmartRecommendation(
      { ...base, variationSeed: s("smart") },
      s("smart"),
    ),
    notificationSummary: buildNotificationSummary(
      { ...base, variationSeed: s("notification") },
      s("notification"),
    ),
    healthPatterns: buildHealthPatterns({ ...base, variationSeed: s("health") }, s("health")),
  };
}
