import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { api, extractErrorMessage } from "../api/client";
import type { SnapStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<SnapStackParamList, "AnalysisResult">;

const CONFIDENCE_LABEL: Record<string, string> = {
  low: "Ниска точност — провери ръчно",
  medium: "Средна точност",
  high: "Висока точност",
};

export default function AnalysisResultScreen({ route, navigation }: Props) {
  const { analysis, imageBase64 } = route.params;
  const [name, setName] = useState(analysis.name);
  const [calories, setCalories] = useState(String(Math.round(analysis.calories)));
  const [proteinG, setProteinG] = useState(String(Math.round(analysis.proteinG)));
  const [carbsG, setCarbsG] = useState(String(Math.round(analysis.carbsG)));
  const [fatG, setFatG] = useState(String(Math.round(analysis.fatG)));
  const [isSaving, setIsSaving] = useState(false);

  const save = async () => {
    setIsSaving(true);
    try {
      await api.post("/meals", {
        name,
        calories: Number(calories) || 0,
        proteinG: Number(proteinG) || 0,
        carbsG: Number(carbsG) || 0,
        fatG: Number(fatG) || 0,
        imageBase64,
      });
      Alert.alert("Записано", "Храненето беше добавено в дневника ти.");
      navigation.popToTop();
    } catch (err) {
      Alert.alert("Грешка", extractErrorMessage(err, "Записът се провали"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 24 }}>
      <Image source={{ uri: imageBase64 }} style={styles.image} />

      <Text style={styles.confidence}>{CONFIDENCE_LABEL[analysis.confidence]}</Text>

      <Text style={styles.label}>Наименование</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} />

      <View style={styles.macroRow}>
        <MacroField label="Калории" value={calories} onChangeText={setCalories} />
        <MacroField label="Протеин (г)" value={proteinG} onChangeText={setProteinG} />
      </View>
      <View style={styles.macroRow}>
        <MacroField label="Въглехидрати (г)" value={carbsG} onChangeText={setCarbsG} />
        <MacroField label="Мазнини (г)" value={fatG} onChangeText={setFatG} />
      </View>

      {analysis.items.length > 0 && (
        <View style={styles.itemsSection}>
          <Text style={styles.itemsTitle}>Разпознати продукти</Text>
          {analysis.items.map((item, idx) => (
            <View key={idx} style={styles.itemRow}>
              <Text style={styles.itemName}>
                {item.name} ({item.quantity})
              </Text>
              <Text style={styles.itemMacros}>
                {Math.round(item.calories)} kcal · Б {Math.round(item.proteinG)}г · В{" "}
                {Math.round(item.carbsG)}г · М {Math.round(item.fatG)}г
              </Text>
            </View>
          ))}
        </View>
      )}

      <Pressable style={styles.saveButton} onPress={save} disabled={isSaving}>
        {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Запази в дневника</Text>}
      </Pressable>
    </ScrollView>
  );
}

function MacroField({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
}) {
  return (
    <View style={styles.macroField}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        keyboardType="numeric"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#111827" },
  image: { width: "100%", height: 200, borderRadius: 16, marginBottom: 16 },
  confidence: { color: "#9CA3AF", marginBottom: 16, fontStyle: "italic" },
  label: { color: "#D1D5DB", fontSize: 13, marginBottom: 4 },
  input: {
    backgroundColor: "#1F2937",
    color: "#F9FAFB",
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  macroRow: { flexDirection: "row", gap: 12 },
  macroField: { flex: 1 },
  itemsSection: { marginTop: 8, marginBottom: 24 },
  itemsTitle: { color: "#F9FAFB", fontSize: 16, fontWeight: "600", marginBottom: 8 },
  itemRow: {
    backgroundColor: "#1F2937",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  itemName: { color: "#F9FAFB", fontSize: 14, fontWeight: "500" },
  itemMacros: { color: "#9CA3AF", fontSize: 13, marginTop: 4 },
  saveButton: {
    backgroundColor: "#10B981",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 32,
  },
  saveButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
