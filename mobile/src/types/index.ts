export interface User {
  id: string;
  email: string;
  name?: string | null;
}

export interface MealItem {
  name: string;
  quantity: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface MealAnalysis {
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  items: MealItem[];
  confidence: "low" | "medium" | "high";
}

export interface MealEntry {
  id: string;
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  imageBase64: string | null;
  eatenAt: string;
  createdAt: string;
}

export interface DailySummary {
  date: string;
  totals: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
  mealCount: number;
}
