import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet, TouchableOpacity } from "react-native";
import { useColors } from "@/hooks/useColors";

export function ProfileHeaderButton() {
  const colors = useColors();
  const router = useRouter();

  return (
    <TouchableOpacity
      style={[styles.btn, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={() => router.push("/profile")}
      activeOpacity={0.7}
      accessibilityLabel="Open profile"
    >
      <Ionicons name="person-circle-outline" size={26} color={colors.primary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
