


import { GoogleGenAI } from "@google/genai";
import { EditingMode } from "../types";

export const processImage = async (
  base64Image: string,
  prompt: string,
  mode: EditingMode = EditingMode.STANDARD
): Promise<string> => {
  // Use the API key directly from environment variables.
  // Create a new GoogleGenAI instance right before making an API call to ensure it always uses the most up-to-date API key.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: mode,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image.split(',')[1],
              mimeType: 'image/png'
            }
          },
          {
            text: prompt
          }
        ]
      },
      config: {
        imageConfig: {
          // Set aspect ratio to 3:4 for both modes as it best fits the requested professional print dimensions (23.5 x 29.5 cm).
          aspectRatio: "3:4",
          // Upgrade to 4K resolution only when using the professional model (gemini-3-pro-image-preview) for high-end print quality.
          ...(mode === EditingMode.PROFESSIONAL ? { imageSize: "4K" } : {})
        }
      }
    });

    const candidate = response.candidates?.[0];
    if (!candidate) throw new Error("No response from AI model");

    // Iterate through all parts to find the image part, do not assume it is the first part.
    for (const part of candidate.content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("No image data found in AI response");
  } catch (error: any) {
    console.error("Gemini Service Error:", error);
    // If the request fails with "Requested entity was not found", signal that an API key selection is required.
    if (error.message?.includes("Requested entity was not found") || error.status === 404) {
      throw new Error("AUTH_REQUIRED");
    }
    throw error;
  }
};