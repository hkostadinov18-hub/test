import type { MealAnalysis } from "../types";

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Snap: undefined;
  Diary: undefined;
  Profile: undefined;
};

export type SnapStackParamList = {
  Camera: undefined;
  AnalysisResult: { analysis: MealAnalysis; imageBase64: string };
};
