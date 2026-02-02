
import { GoogleGenAI } from "@google/genai";
import { EditingMode } from "../types";

export const processImage = async (
  base64Image: string,
  prompt: string,
  mode: EditingMode = EditingMode.STANDARD
): Promise<string> => {
  // Always obtain the API key from process.env.API_KEY as per guidelines.
  const apiKey = process.env.API_KEY;

  if (!apiKey || apiKey === 'undefined' || apiKey === 'null') {
    console.error("Critical: API_KEY is missing from environment variables.");
    throw new Error("AUTH_REQUIRED");
  }

  // Initialize the GenAI client with the API key from the environment.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    // Extract base64 data and identify MIME type.
    const mimeMatch = base64Image.match(/^data:([^;]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
    const cleanBase64 = base64Image.replace(/^data:image\/[a-z]+;base64,/, "");

    // Using gemini-3-pro-image-preview for high-end tasks if requested
    const modelToUse = mode === EditingMode.PROFESSIONAL ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';

    const response = await ai.models.generateContent({
      model: modelToUse,
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: mimeType
            }
          },
          {
            text: prompt
          }
        ]
      },
      config: {
        imageConfig: {
          aspectRatio: "3:4",
          ...(mode === EditingMode.PROFESSIONAL ? { imageSize: "4K" } : { imageSize: "1K" })
        }
      }
    });

    const candidate = response.candidates?.[0];
    if (!candidate) throw new Error("لم يتم استلام رد من نموذج الذكاء الاصطناعي.");

    for (const part of candidate.content.parts) {
      // Return the generated image data in base64 format.
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("لا توجد بيانات صورة في رد النموذج.");
  } catch (error: any) {
    console.error("Gemini Service Error Details:", error);
    
    if (error.message?.includes("xhr error") || error.message?.includes("ProxyUnaryCall")) {
      throw new Error("حدث خطأ في الاتصال بخوادم Google (500). يرجى التأكد من صلاحية مفتاح API وسلامة الاتصال.");
    }
    
    // Trigger re-selection of API key if authentication fails or entity is not found.
    if (error.message?.includes("Requested entity was not found") || error.status === 404 || error.message?.includes("API_KEY")) {
      throw new Error("AUTH_REQUIRED");
    }
    
    throw error;
  }
};
