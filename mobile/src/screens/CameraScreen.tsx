import React, { useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { api, extractErrorMessage } from "../api/client";
import type { SnapStackParamList } from "../navigation/types";
import type { MealAnalysis } from "../types";

type Props = NativeStackScreenProps<SnapStackParamList, "Camera">;

export default function CameraScreen({ navigation }: Props) {
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyze = async (asset: ImagePicker.ImagePickerAsset) => {
    setError(null);
    setPreviewUri(asset.uri);
    setIsAnalyzing(true);
    try {
      const form = new FormData();
      form.append("photo", {
        uri: asset.uri,
        name: asset.fileName ?? "meal.jpg",
        type: asset.mimeType ?? "image/jpeg",
      } as unknown as Blob);

      const { data } = await api.post<{ analysis: MealAnalysis; imageBase64: string }>(
        "/meals/analyze",
        form,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      navigation.navigate("AnalysisResult", { analysis: data.analysis, imageBase64: data.imageBase64 });
    } catch (err) {
      setError(extractErrorMessage(err, "Разпознаването се провали. Опитай отново."));
    } finally {
      setIsAnalyzing(false);
      setPreviewUri(null);
    }
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Нужен е достъп до камерата");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled) {
      await analyze(result.assets[0]);
    }
  };

  const pickFromLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Нужен е достъп до галерията");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!result.canceled) {
      await analyze(result.assets[0]);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Снимай храна</Text>
      <Text style={styles.subtitle}>
        Направи снимка на храната си и приложението ще изчисли калориите и макронутриентите.
      </Text>

      {previewUri && <Image source={{ uri: previewUri }} style={styles.preview} />}

      {isAnalyzing ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Разпознаване на храната...</Text>
        </View>
      ) : (
        <View style={styles.actions}>
          <Pressable style={styles.button} onPress={takePhoto}>
            <Text style={styles.buttonText}>📷 Направи снимка</Text>
          </Pressable>
          <Pressable style={[styles.button, styles.secondaryButton]} onPress={pickFromLibrary}>
            <Text style={styles.buttonText}>🖼️ Избери от галерията</Text>
          </Pressable>
        </View>
      )}

      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: "#111827", justifyContent: "center" },
  title: { fontSize: 26, fontWeight: "700", color: "#F9FAFB", marginBottom: 8 },
  subtitle: { fontSize: 15, color: "#9CA3AF", marginBottom: 24 },
  preview: { width: "100%", height: 260, borderRadius: 16, marginBottom: 24 },
  actions: { gap: 12 },
  button: {
    backgroundColor: "#10B981",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  secondaryButton: { backgroundColor: "#374151" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  loading: { alignItems: "center", gap: 12 },
  loadingText: { color: "#D1D5DB", fontSize: 15 },
  error: { color: "#F87171", marginTop: 16, textAlign: "center" },
});
