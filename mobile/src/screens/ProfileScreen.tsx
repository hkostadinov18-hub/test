import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../context/AuthContext";

export default function ProfileScreen() {
  const { user, logout } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Профил</Text>
      {user?.name && <Text style={styles.field}>Име: {user.name}</Text>}
      <Text style={styles.field}>Имейл: {user?.email}</Text>
      <Pressable style={styles.button} onPress={logout}>
        <Text style={styles.buttonText}>Изход</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#111827", padding: 24, paddingTop: 60 },
  title: { fontSize: 26, fontWeight: "700", color: "#F9FAFB", marginBottom: 24 },
  field: { color: "#D1D5DB", fontSize: 16, marginBottom: 12 },
  button: {
    backgroundColor: "#EF4444",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginTop: 24,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
