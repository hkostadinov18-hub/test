import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface MealAnalysis {
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  items: Array<{
    name: string;
    quantity: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }>;
  confidence: "low" | "medium" | "high";
}

const NUTRITION_TOOL = {
  name: "log_nutrition",
  description: "Записва разпознатите хранителни продукти от снимката и техните макронутриенти.",
  input_schema: {
    type: "object" as const,
    properties: {
      name: { type: "string", description: "Кратко описание на цялото хранене, напр. '4 варени яйца'" },
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            quantity: { type: "string", description: "напр. '4 броя' или '150 г'" },
            calories: { type: "number" },
            proteinG: { type: "number" },
            carbsG: { type: "number" },
            fatG: { type: "number" },
          },
          required: ["name", "quantity", "calories", "proteinG", "carbsG", "fatG"],
        },
      },
      totalCalories: { type: "number" },
      totalProteinG: { type: "number" },
      totalCarbsG: { type: "number" },
      totalFatG: { type: "number" },
      confidence: { type: "string", enum: ["low", "medium", "high"] },
    },
    required: [
      "name",
      "items",
      "totalCalories",
      "totalProteinG",
      "totalCarbsG",
      "totalFatG",
      "confidence",
    ],
  },
};

export async function analyzeMealPhoto(imageBase64: string, mediaType: string): Promise<MealAnalysis> {
  const message = await anthropic.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 1024,
    tools: [NUTRITION_TOOL],
    tool_choice: { type: "tool", name: "log_nutrition" },
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mediaType as "image/jpeg" | "image/png" | "image/webp",
              data: imageBase64,
            },
          },
          {
            type: "text",
            text:
              "Разгледай снимката на храна. Идентифицирай всеки хранителен продукт и приблизителното му количество (брой или грамове), " +
              "след което оцени калории, протеин, въглехидрати и мазнини за всеки продукт въз основа на стандартни хранителни таблици. " +
              "Ако количеството не е ясно от снимката, направи разумна оценка (напр. стандартен размер яйце ~50г). " +
              "Отговори само чрез извикване на инструмента log_nutrition.",
          },
        ],
      },
    ],
  });

  const toolUse = message.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
  );
  if (!toolUse) {
    throw new Error("Claude did not return a structured nutrition analysis");
  }

  const data = toolUse.input as {
    name: string;
    items: MealAnalysis["items"];
    totalCalories: number;
    totalProteinG: number;
    totalCarbsG: number;
    totalFatG: number;
    confidence: MealAnalysis["confidence"];
  };

  return {
    name: data.name,
    calories: data.totalCalories,
    proteinG: data.totalProteinG,
    carbsG: data.totalCarbsG,
    fatG: data.totalFatG,
    items: data.items,
    confidence: data.confidence,
  };
}
