import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";

const BG = "#111318";
const LINE = "rgba(255,255,255,0.15)";
const MUTED = "rgba(255,255,255,0.45)";
const WHITE = "#FFFFFF";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useApp();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please fill in all fields");
      return;
    }
    if (!trimmedEmail.includes("@")) {
      setError("Please enter a valid email address");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      await login(trimmedEmail, password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/");
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  }

  const topPad = Platform.OS === "web" ? 60 : insets.top + 20;
  const bottomPad = Platform.OS === "web" ? 40 : insets.bottom + 24;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: BG }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPad, paddingBottom: bottomPad },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.tabContainer}>
          <View style={styles.tabPill}>
            <View style={styles.tabActive}>
              <Text style={styles.tabActiveText}>Login</Text>
            </View>
            <TouchableOpacity
              style={styles.tabInactive}
              onPress={() => router.replace("/(auth)/register")}
              activeOpacity={0.7}
            >
              <Text style={styles.tabInactiveText}>Sign up</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              placeholderTextColor={MUTED}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              returnKeyType="next"
              selectionColor={WHITE}
            />
            <View style={styles.underline} />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, styles.flex]}
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
                placeholderTextColor={MUTED}
                secureTextEntry={!showPassword}
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                selectionColor={WHITE}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((p) => !p)}
                style={styles.eyeBtn}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={MUTED}
                />
              </TouchableOpacity>
            </View>
            <View style={styles.underline} />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={15} color="#FF6B6B" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
        </View>

        <TouchableOpacity
          style={[styles.btn, isLoading && styles.btnDisabled]}
          onPress={handleLogin}
          disabled={isLoading}
          activeOpacity={0.9}
        >
          {isLoading ? (
            <ActivityIndicator color={BG} />
          ) : (
            <Text style={styles.btnText}>Log in</Text>
          )}
        </TouchableOpacity>

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>Don&apos;t have an account? </Text>
          <TouchableOpacity onPress={() => router.replace("/(auth)/register")}>
            <Text style={styles.switchLink}>Sign up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 28,
  },
  tabContainer: {
    alignItems: "center",
    marginBottom: 52,
  },
  tabPill: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.10)",
    borderRadius: 40,
    padding: 4,
  },
  tabActive: {
    paddingHorizontal: 32,
    paddingVertical: 10,
    borderRadius: 36,
    backgroundColor: WHITE,
  },
  tabActiveText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111318",
  },
  tabInactive: {
    paddingHorizontal: 32,
    paddingVertical: 10,
    borderRadius: 36,
  },
  tabInactiveText: {
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(255,255,255,0.55)",
  },
  form: {
    gap: 32,
    marginBottom: 40,
  },
  field: {
    gap: 0,
  },
  fieldLabel: {
    fontSize: 15,
    fontWeight: "500",
    color: WHITE,
    marginBottom: 10,
  },
  input: {
    fontSize: 16,
    color: WHITE,
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  passwordRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  eyeBtn: {
    paddingLeft: 10,
    paddingVertical: 8,
  },
  underline: {
    height: 1,
    backgroundColor: LINE,
    marginTop: 4,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,107,107,0.12)",
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: "#FF6B6B",
  },
  btn: {
    height: 56,
    borderRadius: 28,
    backgroundColor: WHITE,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  btnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111318",
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  switchText: {
    fontSize: 14,
    color: MUTED,
  },
  switchLink: {
    fontSize: 14,
    fontWeight: "600",
    color: WHITE,
  },
});
