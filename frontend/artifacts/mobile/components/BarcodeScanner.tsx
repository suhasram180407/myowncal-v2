import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { fetchFoodByBarcode, type ScannedFood } from "./BarcodeScanner.shared";

export type { ScannedFood } from "./BarcodeScanner.shared";

interface Props {
  visible: boolean;
  onClose: () => void;
  onFoodFound: (food: ScannedFood) => void;
}

export function BarcodeScanner({ visible, onClose, onFoodFound }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [manualBarcode, setManualBarcode] = useState("");

  async function handleLookup() {
    const code = manualBarcode.trim();
    if (!code) return;
    setLoading(true);
    setError("");
    try {
      const food = await fetchFoodByBarcode(code);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onFoodFound(food);
      onClose();
      setManualBarcode("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch product.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 16 }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Barcode Lookup</Text>
          <View style={styles.closeBtn} />
        </View>

        <View style={styles.content}>
          <View style={[styles.iconBox, { backgroundColor: colors.accent }]}>
            <Ionicons name="barcode-outline" size={56} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Enter Barcode Number
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Type the barcode from the product packaging to look up its nutrition info from the Open Food Facts database.
          </Text>

          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
            value={manualBarcode}
            onChangeText={setManualBarcode}
            placeholder="e.g. 0012000001086"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="number-pad"
            returnKeyType="search"
            onSubmitEditing={handleLookup}
            autoFocus
          />

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: `${colors.destructive}15` }]}>
              <Ionicons name="alert-circle-outline" size={16} color={colors.destructive} />
              <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[
              styles.btn,
              { backgroundColor: loading || !manualBarcode.trim() ? `${colors.primary}60` : colors.primary },
            ]}
            onPress={handleLookup}
            disabled={loading || !manualBarcode.trim()}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="search" size={18} color="#fff" />
                <Text style={styles.btnText}>Look Up Nutrition</Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={[styles.hint, { color: colors.mutedForeground }]}>
            On your phone with Expo Go, the scanner uses your camera to scan barcodes automatically.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: "600" },
  closeBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 32,
    alignItems: "center",
    gap: 18,
  },
  iconBox: {
    width: 96,
    height: 96,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  subtitle: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  input: {
    width: "100%",
    height: 56,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 18,
    fontSize: 20,
    letterSpacing: 2,
    textAlign: "center",
  },
  errorBox: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  errorText: { flex: 1, fontSize: 13 },
  btn: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  hint: { fontSize: 12, textAlign: "center", lineHeight: 18, marginTop: 8 },
});
