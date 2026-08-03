import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { api, extractErrorMessage } from "../api/client";
import type { DailySummary, MealEntry } from "../types";

function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function DiaryScreen() {
  const [date, setDate] = useState(todayISODate());
  const [entries, setEntries] = useState<MealEntry[]>([]);
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (forDate: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const [entriesRes, summaryRes] = await Promise.all([
        api.get<MealEntry[]>("/meals", { params: { date: forDate } }),
        api.get<DailySummary>("/meals/summary/daily", { params: { date: forDate } }),
      ]);
      setEntries(entriesRes.data);
      setSummary(summaryRes.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Неуспешно зареждане на дневника"));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(date);
    }, [date, load])
  );

  const shiftDate = (deltaDays: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + deltaDays);
    setDate(next.toISOString().slice(0, 10));
  };

  const deleteEntry = async (id: string) => {
    try {
      await api.delete(`/meals/${id}`);
      load(date);
    } catch (err) {
      setError(extractErrorMessage(err, "Изтриването се провали"));
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.dateNav}>
        <Pressable onPress={() => shiftDate(-1)}>
          <Text style={styles.dateNavButton}>‹</Text>
        </Pressable>
        <Text style={styles.date}>{date === todayISODate() ? "Днес" : date}</Text>
        <Pressable onPress={() => shiftDate(1)}>
          <Text style={styles.dateNavButton}>›</Text>
        </Pressable>
      </View>

      {summary && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCalories}>{Math.round(summary.totals.calories)} kcal</Text>
          <View style={styles.summaryMacros}>
            <Text style={styles.summaryMacro}>Б {Math.round(summary.totals.proteinG)}г</Text>
            <Text style={styles.summaryMacro}>В {Math.round(summary.totals.carbsG)}г</Text>
            <Text style={styles.summaryMacro}>М {Math.round(summary.totals.fatG)}г</Text>
          </View>
        </View>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 24 }} color="#10B981" />
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListEmptyComponent={<Text style={styles.empty}>Няма записани хранения за този ден</Text>}
          renderItem={({ item }) => (
            <View style={styles.entryCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryName}>{item.name}</Text>
                <Text style={styles.entryMacros}>
                  {Math.round(item.calories)} kcal · Б {Math.round(item.proteinG)}г · В{" "}
                  {Math.round(item.carbsG)}г · М {Math.round(item.fatG)}г
                </Text>
              </View>
              <Pressable onPress={() => deleteEntry(item.id)}>
                <Text style={styles.deleteButton}>✕</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#111827", padding: 20 },
  dateNav: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24, marginBottom: 16 },
  dateNavButton: { color: "#10B981", fontSize: 28, fontWeight: "700", paddingHorizontal: 12 },
  date: { color: "#F9FAFB", fontSize: 18, fontWeight: "600" },
  summaryCard: {
    backgroundColor: "#1F2937",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  summaryCalories: { color: "#F9FAFB", fontSize: 32, fontWeight: "700" },
  summaryMacros: { flexDirection: "row", gap: 16, marginTop: 8 },
  summaryMacro: { color: "#9CA3AF", fontSize: 14 },
  entryCard: {
    backgroundColor: "#1F2937",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  entryName: { color: "#F9FAFB", fontSize: 15, fontWeight: "500" },
  entryMacros: { color: "#9CA3AF", fontSize: 13, marginTop: 4 },
  deleteButton: { color: "#F87171", fontSize: 18, paddingLeft: 12 },
  empty: { color: "#6B7280", textAlign: "center", marginTop: 40 },
  error: { color: "#F87171", marginBottom: 12, textAlign: "center" },
});
