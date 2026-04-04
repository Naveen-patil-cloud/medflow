import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export const getGeminiResponse = async (prompt: string) => {
  if (!apiKey) throw new Error("Gemini API key is missing");
  const ai = new GoogleGenAI({ apiKey });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: "You are a helpful medical assistant for a healthcare booking app. Analyze symptoms and suggest possible conditions and the type of doctor to see. Be concise and professional. Always include a disclaimer that this is not a professional diagnosis.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          analysis: { type: Type.STRING },
          suggestedSpecialization: { type: Type.STRING },
          urgency: { type: Type.STRING, enum: ["low", "medium", "high", "emergency"] }
        },
        required: ["analysis", "suggestedSpecialization", "urgency"]
      }
    }
  });

  return JSON.parse(response.text);
};
