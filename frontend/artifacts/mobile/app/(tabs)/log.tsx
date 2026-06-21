import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BarcodeScanner } from "@/components/BarcodeScanner";
import { ProfileHeaderButton } from "@/components/ProfileHeaderButton";
import type { FoodEntry, MealType, Unit } from "@/context/AppContext";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import {
  scaleNutrition,
  searchFoods,
  type FoodSearchResult,
} from "@/lib/api";

const MEAL_TYPES: { value: MealType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: "breakfast", label: "Breakfast", icon: "sunny-outline" },
  { value: "lunch", label: "Lunch", icon: "restaurant-outline" },
  { value: "dinner", label: "Dinner", icon: "moon-outline" },
  { value: "snack", label: "Snack", icon: "cafe-outline" },
];

const UNITS: Unit[] = ["g", "ml", "oz", "serving"];

const MEAL_COLORS: Record<MealType, string> = {
  breakfast: "#F59E0B",
  lunch: "#3B82F6",
  dinner: "#8B5CF6",
  snack: "#10B981",
};

interface BaseNutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: string;
  quantityUnit: string;
  defaultQuantity: number;
}

export default function LogScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addEntry, deleteEntry, getTodayEntries } = useApp();

  const [mealType, setMealType] = useState<MealType>("lunch");
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState<Unit>("serving");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [success, setSuccess] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [scannedBadge, setScannedBadge] = useState("");
  const [suggestions, setSuggestions] = useState<FoodSearchResult[]>([]);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const [baseNutrition, setBaseNutrition] = useState<BaseNutrition | null>(null);
  const [servingHint, setServingHint] = useState("");

  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastQueryRef = useRef("");

  const todayEntries = getTodayEntries();

  const applyScaledNutrition = useCallback(
    (base: BaseNutrition, qty: number) => {
      const scaled = scaleNutrition(base, qty);
      setCalories(String(scaled.calories));
      setProtein(String(scaled.protein));
      setCarbs(String(scaled.carbs));
      setFat(String(scaled.fat));
    },
    [],
  );

  useEffect(() => {
    if (!baseNutrition) return;
    const qty = parseFloat(quantity);
    if (!isNaN(qty) && qty > 0) {
      applyScaledNutrition(baseNutrition, qty);
    }
  }, [quantity, baseNutrition, applyScaledNutrition]);

  const handleNameChange = useCallback((text: string) => {
    setName(text);
    setScannedBadge("");
    setSearchError("");
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (abortRef.current) abortRef.current.abort();

    if (!text.trim()) {
      setSuggestions([]);
      return;
    }

    searchTimeout.current = setTimeout(async () => {
      const query = text.trim();
      lastQueryRef.current = query;
      const controller = new AbortController();
      abortRef.current = controller;
      setIsFetchingSuggestions(true);
      try {
        const results = await searchFoods(query, controller.signal);
        if (lastQueryRef.current !== query) return;
        setSuggestions(results);
        if (results.length === 0) {
          setSearchError("No foods found. Try another spelling.");
        }
      } catch (e) {
        if (controller.signal.aborted) return;
        setSuggestions([]);
        setSearchError(
          e instanceof Error ? e.message : "Could not reach server. Check API URL.",
        );
      } finally {
        if (lastQueryRef.current === query) {
          setIsFetchingSuggestions(false);
        }
      }
    }, 300);
  }, []);

  useEffect(() => {
    return () => {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  function fillFromSuggestion(food: FoodSearchResult) {
    Haptics.selectionAsync();
    const label = food.display_name ?? food.food_name;
    const base: BaseNutrition = {
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      servingSize: food.serving_size,
      quantityUnit: food.quantity_unit ?? "serving",
      defaultQuantity: food.default_quantity ?? 1,
    };
    const qty = base.defaultQuantity;
    setName(label);
    setBaseNutrition(base);
    setQuantity(String(qty));
    setUnit("serving");
    setServingHint(food.serving_size);
    applyScaledNutrition(base, qty);
    setSuggestions([]);
    setSearchError("");
  }

  function handleQuantityChange(text: string) {
    setQuantity(text);
  }

  function handleScannedFood(food: {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    quantity: number;
    unit: "g" | "serving";
  }) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setName(food.name);
    setBaseNutrition({
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      servingSize: "100g",
      quantityUnit: food.unit,
      defaultQuantity: food.quantity,
    });
    setQuantity(String(food.quantity));
    setUnit(food.unit);
    setServingHint("per 100g (scanned)");
    setCalories(String(food.calories));
    setProtein(String(food.protein));
    setCarbs(String(food.carbs));
    setFat(String(food.fat));
    setScannedBadge(food.name);
    setError("");
  }

  async function handleLog() {
    const trimmedName = name.trim();
    const cal = parseFloat(calories);
    const pro = parseFloat(protein || "0");
    const car = parseFloat(carbs || "0");
    const f = parseFloat(fat || "0");
    const qty = parseFloat(quantity || "1");

    if (!trimmedName) {
      setError("Please enter a food name");
      return;
    }
    if (isNaN(cal) || cal < 0) {
      setError("Please enter valid calories");
      return;
    }
    if (isNaN(qty) || qty <= 0) {
      setError("Please enter a valid quantity");
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      await addEntry({
        name: trimmedName,
        calories: Math.round(cal),
        protein: isNaN(pro) ? 0 : pro,
        carbs: isNaN(car) ? 0 : car,
        fat: isNaN(f) ? 0 : f,
        quantity: qty,
        unit,
        mealType,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        resetForm();
      }, 1200);
    } catch {
      setError("Failed to log food. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function confirmDelete(entry: FoodEntry) {
    if (Platform.OS === "web") {
      deleteEntry(entry.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    Alert.alert(
      "Remove Entry",
      `Remove "${entry.name}" from today's log?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await deleteEntry(entry.id);
          },
        },
      ],
    );
  }

  function resetForm() {
    setName("");
    setCalories("");
    setProtein("");
    setCarbs("");
    setFat("");
    setQuantity("1");
    setUnit("serving");
    setError("");
    setSearchError("");
    setScannedBadge("");
    setBaseNutrition(null);
    setServingHint("");
    setSuggestions([]);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  const mealColors: Record<MealType, string> = {
    breakfast: colors.breakfast,
    lunch: colors.lunch,
    dinner: colors.dinner,
    snack: colors.snack,
  };

  return (
    <>
      <ScrollView
        style={[styles.flex, { backgroundColor: colors.background }]}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPad + 16, paddingBottom: bottomPad },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.foreground }]}>Log Food</Text>
          <View style={styles.titleActions}>
            <ProfileHeaderButton />
          <TouchableOpacity
            style={[styles.scanBtn, { backgroundColor: colors.primary }]}
            onPress={() => setScannerVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="barcode-outline" size={20} color="#fff" />
            <Text style={styles.scanBtnText}>Scan</Text>
          </TouchableOpacity>
          </View>
        </View>

        {scannedBadge ? (
          <View style={[styles.scannedBadge, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}30` }]}>
            <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
            <Text style={[styles.scannedBadgeText, { color: colors.primary }]}>
              Found: {scannedBadge}
            </Text>
            <TouchableOpacity onPress={() => setScannedBadge("")}>
              <Ionicons name="close-circle" size={16} color={`${colors.primary}80`} />
            </TouchableOpacity>
          </View>
        ) : null}

        <View>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>MEAL</Text>
          <View style={styles.mealRow}>
            {MEAL_TYPES.map((m) => (
              <TouchableOpacity
                key={m.value}
                style={[
                  styles.mealChip,
                  {
                    backgroundColor: mealType === m.value ? mealColors[m.value] : colors.surface,
                    borderColor: mealType === m.value ? mealColors[m.value] : colors.border,
                  },
                ]}
                onPress={() => { Haptics.selectionAsync(); setMealType(m.value); }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={m.icon}
                  size={16}
                  color={mealType === m.value ? "#fff" : colors.mutedForeground}
                />
                <Text style={[styles.mealChipText, { color: mealType === m.value ? "#fff" : colors.foreground }]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>FOOD DETAILS</Text>

          <View>
            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Food Name</Text>
            <View style={styles.nameRow}>
              <TextInput
                style={[styles.inputFull, styles.nameInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }]}
                value={name}
                onChangeText={handleNameChange}
                placeholder="Search foods…"
                placeholderTextColor={colors.mutedForeground}
                returnKeyType="done"
                onSubmitEditing={handleLog}
              />
              {isFetchingSuggestions
                ? <ActivityIndicator size="small" color={colors.primary} style={styles.enterBtn} />
                : <TouchableOpacity
                    style={[styles.enterBtn, { backgroundColor: name.trim() ? colors.primary : colors.surface, borderColor: colors.border }]}
                    onPress={handleLog}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="arrow-forward" size={18} color={name.trim() ? "#fff" : colors.mutedForeground} />
                  </TouchableOpacity>
              }
            </View>
            {searchError && suggestions.length === 0 && !isFetchingSuggestions ? (
              <Text style={[styles.searchErrorText, { color: colors.mutedForeground }]}>{searchError}</Text>
            ) : null}
            {suggestions.length > 0 && (
              <View style={[styles.suggestionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <FlatList
                  data={suggestions}
                  keyExtractor={(item, i) => item.food_name + i}
                  scrollEnabled={false}
                  ItemSeparatorComponent={() => <View style={[styles.suggDivider, { backgroundColor: colors.border }]} />}
                  renderItem={({ item }) => {
                    const label = item.display_name ?? item.food_name;
                    return (
                      <TouchableOpacity
                        style={styles.suggRow}
                        onPress={() => fillFromSuggestion(item)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.suggInfo}>
                          <Text style={[styles.suggName, { color: colors.foreground }]} numberOfLines={1}>{label}</Text>
                          <Text style={[styles.suggCat, { color: colors.mutedForeground }]}>
                            {[item.category, item.serving_size].filter(Boolean).join(" · ")}
                          </Text>
                        </View>
                        <Text style={[styles.suggCal, { color: colors.primary }]}>{Math.round(item.calories)} kcal</Text>
                      </TouchableOpacity>
                    );
                  }}
                />
              </View>
            )}
          </View>

          <View style={styles.row}>
            <View style={styles.flex1}>
              <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Calories</Text>
              <TextInput
                style={[styles.inputFull, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }]}
                value={calories}
                onChangeText={(t) => { setCalories(t); setBaseNutrition(null); }}
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="decimal-pad"
                returnKeyType="next"
              />
            </View>
            <View style={styles.flex1}>
              <Text style={[styles.fieldLabel, { color: colors.foreground }]}>
                Quantity{servingHint ? ` (${servingHint})` : ""}
              </Text>
              <View style={styles.qtyRow}>
                <TextInput
                  style={[styles.qtyInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }]}
                  value={quantity}
                  onChangeText={handleQuantityChange}
                  keyboardType="decimal-pad"
                  returnKeyType="next"
                />
                <TouchableOpacity
                  style={[styles.unitBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
                  onPress={() => {
                    const idx = UNITS.indexOf(unit);
                    setUnit(UNITS[(idx + 1) % UNITS.length]);
                  }}
                >
                  <Text style={[styles.unitText, { color: colors.foreground }]}>{unit}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <Text style={[styles.macroLabel, { color: colors.mutedForeground }]}>MACROS (OPTIONAL)</Text>
          <View style={styles.row}>
            <MacroInput label="Protein" color={colors.protein} value={protein} onChangeText={(t) => { setProtein(t); setBaseNutrition(null); }} colors={colors} />
            <MacroInput label="Carbs" color={colors.carbs} value={carbs} onChangeText={(t) => { setCarbs(t); setBaseNutrition(null); }} colors={colors} />
            <MacroInput label="Fat" color={colors.fat} value={fat} onChangeText={(t) => { setFat(t); setBaseNutrition(null); }} colors={colors} />
          </View>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: `${colors.destructive}15` }]}>
              <Ionicons name="alert-circle-outline" size={16} color={colors.destructive} />
              <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
            </View>
          ) : null}

          {success ? (
            <View style={[styles.successBox, { backgroundColor: `${colors.primary}15` }]}>
              <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
              <Text style={[styles.successText, { color: colors.primary }]}>Food logged successfully!</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.logBtn, { backgroundColor: isLoading ? `${colors.primary}80` : colors.primary }]}
            onPress={handleLog}
            disabled={isLoading || success}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : success ? (
              <>
                <Ionicons name="checkmark" size={20} color="#fff" />
                <Text style={styles.logBtnText}>Logged!</Text>
              </>
            ) : (
              <>
                <Ionicons name="add" size={20} color="#fff" />
                <Text style={styles.logBtnText}>Log Food</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {todayEntries.length > 0 ? (
          <View>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              TODAY&apos;S LOG · {todayEntries.length} {todayEntries.length === 1 ? "item" : "items"}
            </Text>
            <View style={[styles.logList, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {todayEntries.map((entry, idx) => (
                <React.Fragment key={entry.id}>
                  {idx > 0 ? (
                    <View style={[styles.entryDivider, { backgroundColor: colors.border }]} />
                  ) : null}
                  <View style={styles.entryRow}>
                    <View style={[styles.entryDot, { backgroundColor: MEAL_COLORS[entry.mealType] }]} />
                    <View style={styles.entryInfo}>
                      <Text style={[styles.entryName, { color: colors.foreground }]} numberOfLines={1}>
                        {entry.name}
                      </Text>
                      <Text style={[styles.entrySub, { color: colors.mutedForeground }]}>
                        {entry.calories} kcal · {entry.quantity}{entry.unit} · {entry.mealType}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.deleteBtn, { backgroundColor: `${colors.destructive}12` }]}
                      onPress={() => confirmDelete(entry)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.destructive} />
                    </TouchableOpacity>
                  </View>
                </React.Fragment>
              ))}
            </View>
            <View style={[styles.totalRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.totalLabel, { color: colors.mutedForeground }]}>Total today</Text>
              <Text style={[styles.totalCal, { color: colors.primary }]}>
                {todayEntries.reduce((s, e) => s + e.calories, 0)} kcal
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>

      <BarcodeScanner
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onFoodFound={handleScannedFood}
      />
    </>
  );
}

function MacroInput({ label, color, value, onChangeText, colors }: {
  label: string;
  color: string;
  value: string;
  onChangeText: (t: string) => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.flex1}>
      <Text style={[styles.macroFieldLabel, { color }]}>{label}</Text>
      <TextInput
        style={[styles.inputFull, { backgroundColor: colors.surface, borderColor: `${color}40`, color: colors.foreground }]}
        value={value}
        onChangeText={onChangeText}
        placeholder="0"
        placeholderTextColor={colors.mutedForeground}
        keyboardType="decimal-pad"
        returnKeyType="next"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flex1: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 20 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  titleActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 24, fontWeight: "700" },
  scanBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 22 },
  scanBtnText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  scannedBadge: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  scannedBadgeText: { flex: 1, fontSize: 13, fontWeight: "500" },
  sectionLabel: { fontSize: 11, fontWeight: "600", letterSpacing: 1, marginBottom: 10 },
  mealRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  mealChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5 },
  mealChipText: { fontSize: 13, fontWeight: "500" },
  suggestionBox: { borderRadius: 14, borderWidth: 1, marginTop: 6, overflow: "hidden" },
  searchErrorText: { fontSize: 12, marginTop: 6, paddingHorizontal: 4 },
  suggRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  suggDivider: { height: 1 },
  suggInfo: { flex: 1 },
  suggName: { fontSize: 14, fontWeight: "500" },
  suggCat: { fontSize: 11, marginTop: 1 },
  suggCal: { fontSize: 13, fontWeight: "600" },
  formCard: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 16 },
  fieldLabel: { fontSize: 13, fontWeight: "500", marginBottom: 8 },
  nameRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  nameInput: { flex: 1 },
  enterBtn: { width: 48, height: 48, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  inputFull: { height: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 15 },
  row: { flexDirection: "row", gap: 10 },
  qtyRow: { flexDirection: "row", gap: 6 },
  qtyInput: { flex: 1, height: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 15, textAlign: "center" },
  unitBtn: { height: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  unitText: { fontSize: 13, fontWeight: "600" },
  macroLabel: { fontSize: 11, fontWeight: "600", letterSpacing: 1 },
  macroFieldLabel: { fontSize: 12, fontWeight: "600", marginBottom: 8 },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10 },
  errorText: { flex: 1, fontSize: 13 },
  successBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10 },
  successText: { flex: 1, fontSize: 13, fontWeight: "500" },
  logBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 52, borderRadius: 14, marginTop: 4 },
  logBtnText: { fontSize: 16, fontWeight: "600", color: "#fff" },
  logList: { borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  entryRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  entryDivider: { height: 1, marginLeft: 44 },
  entryDot: { width: 10, height: 10, borderRadius: 5 },
  entryInfo: { flex: 1 },
  entryName: { fontSize: 14, fontWeight: "500" },
  entrySub: { fontSize: 12, marginTop: 2 },
  deleteBtn: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  totalRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, borderWidth: 1 },
  totalLabel: { fontSize: 13 },
  totalCal: { fontSize: 15, fontWeight: "700" },
});
