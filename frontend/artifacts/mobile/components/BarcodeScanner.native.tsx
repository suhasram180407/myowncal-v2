import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fetchFoodByBarcode, type ScannedFood } from "./BarcodeScanner.shared";
import { useColors } from "@/hooks/useColors";

interface Props {
  visible: boolean;
  onClose: () => void;
  onFoodFound: (food: ScannedFood) => void;
}

export type { ScannedFood } from "./BarcodeScanner.shared";

export function BarcodeScanner({ visible, onClose, onFoodFound }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const lastScannedRef = useRef<string | null>(null);

  async function handleBarcode(data: string) {
    if (loading || data === lastScannedRef.current) return;
    lastScannedRef.current = data;
    setScanning(false);
    setLoading(true);
    setError("");
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const food = await fetchFoodByBarcode(data);
      onFoodFound(food);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch product.");
      setScanning(true);
      lastScannedRef.current = null;
    } finally {
      setLoading(false);
    }
  }

  function handleRetry() {
    setError("");
    setScanning(true);
    lastScannedRef.current = null;
  }

  function handleClose() {
    handleRetry();
    onClose();
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { backgroundColor: "#000" }]}>
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan Barcode</Text>
          <View style={styles.closeBtn} />
        </View>

        {!permission ? (
          <View style={styles.center}>
            <ActivityIndicator color="#fff" size="large" />
          </View>
        ) : !permission.granted ? (
          <View style={styles.center}>
            <View style={[styles.permCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="camera-outline" size={48} color={colors.primary} />
              <Text style={[styles.permTitle, { color: colors.foreground }]}>Camera Access Needed</Text>
              <Text style={[styles.permText, { color: colors.mutedForeground }]}>
                Allow camera access to scan product barcodes and auto-fill nutrition info.
              </Text>
              <TouchableOpacity
                style={[styles.permBtn, { backgroundColor: colors.primary }]}
                onPress={requestPermission}
                activeOpacity={0.8}
              >
                <Text style={styles.permBtnText}>Grant Permission</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              barcodeScannerSettings={{
                barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "qr"],
              }}
              onBarcodeScanned={scanning ? (e) => handleBarcode(e.data) : undefined}
            />

            <View style={styles.overlay} pointerEvents="none">
              <View style={styles.overlayTop} />
              <View style={styles.overlayMiddle}>
                <View style={styles.overlaySide} />
                <View style={styles.viewfinder}>
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />
                  {loading ? (
                    <View style={styles.scanOverlay}>
                      <ActivityIndicator color="#fff" size="large" />
                      <Text style={styles.scanningText}>Looking up product…</Text>
                    </View>
                  ) : null}
                </View>
                <View style={styles.overlaySide} />
              </View>
              <View style={styles.overlayBottom} />
            </View>

            <View style={[styles.hintBox, { bottom: insets.bottom + 100 }]}>
              {error ? (
                <>
                  <View style={styles.errorPill}>
                    <Ionicons name="alert-circle-outline" size={16} color="#fff" />
                    <Text style={styles.errorPillText}>{error}</Text>
                  </View>
                  <TouchableOpacity style={styles.retryBtn} onPress={handleRetry}>
                    <Text style={styles.retryText}>Try Again</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <Text style={styles.hintText}>
                  {loading ? "" : "Point camera at a product barcode"}
                </Text>
              )}
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const C = 24;
const T = 3;

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 10,
  },
  headerTitle: { fontSize: 17, fontWeight: "600", color: "#fff" },
  closeBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  overlay: { ...StyleSheet.absoluteFillObject },
  overlayTop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  overlayMiddle: { flexDirection: "row", height: 240 },
  overlaySide: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  overlayBottom: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  viewfinder: { width: 280, height: 240, position: "relative" },
  corner: { position: "absolute", width: C, height: C, borderColor: "#22C55E" },
  cornerTL: { top: 0, left: 0, borderTopWidth: T, borderLeftWidth: T, borderTopLeftRadius: 4 },
  cornerTR: { top: 0, right: 0, borderTopWidth: T, borderRightWidth: T, borderTopRightRadius: 4 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: T, borderLeftWidth: T, borderBottomLeftRadius: 4 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: T, borderRightWidth: T, borderBottomRightRadius: 4 },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    gap: 12,
  },
  scanningText: { color: "#fff", fontSize: 14, fontWeight: "500" },
  hintBox: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 24,
  },
  hintText: { color: "rgba(255,255,255,0.8)", fontSize: 14, textAlign: "center" },
  errorPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(239,68,68,0.9)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  errorPillText: { color: "#fff", fontSize: 13, fontWeight: "500", flexShrink: 1 },
  retryBtn: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
  },
  retryText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  permCard: {
    width: "100%",
    maxWidth: 320,
    padding: 28,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    gap: 14,
  },
  permTitle: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  permText: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  permBtn: { width: "100%", height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 4 },
  permBtnText: { color: "#fff", fontSize: 15, fontWeight: "600" },
});
