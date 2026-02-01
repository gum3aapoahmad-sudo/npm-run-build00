import { GoogleGenAI } from "@google/genai";
import { EditingMode } from "../types";

export const processImage = async (
  base64Image: string,
  prompt: string,
  mode: EditingMode = EditingMode.STANDARD
): Promise<string> => {
  // الحصول على المفتاح من المتغيرات البيئية (الاسم المطلوب من SDK هو process.env.API_KEY)
  const apiKey = process.env.API_KEY;

  if (!apiKey || apiKey === 'undefined' || apiKey === 'null') {
    console.error("Critical: API_KEY is missing from environment variables.");
    throw new Error("AUTH_REQUIRED");
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    // استخراج بيانات الـ base64 الصافية وتحديد نوع الـ MIME ديناميكياً
    const mimeMatch = base64Image.match(/^data:([^;]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
    const cleanBase64 = base64Image.replace(/^data:image\/[a-z]+;base64,/, "");

    const response = await ai.models.generateContent({
      model: mode,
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
          ...(mode === EditingMode.PROFESSIONAL ? { imageSize: "4K" } : {})
        }
      }
    });

    const candidate = response.candidates?.[0];
    if (!candidate) throw new Error("لم يتم استلام رد من نموذج الذكاء الاصطناعي.");

    for (const part of candidate.content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("لا توجد بيانات صورة في رد النموذج.");
  } catch (error: any) {
    console.error("Gemini Service Error Details:", error);
    
    // معالجة الخطأ 500 أو أخطاء الشبكة الشائعة في Vercel
    if (error.message?.includes("xhr error") || error.message?.includes("ProxyUnaryCall")) {
      throw new Error("حدث خطأ في الاتصال بخوادم Google (500). يرجى التأكد من صلاحية مفتاح API وسلامة الاتصال.");
    }
    
    if (error.message?.includes("Requested entity was not found") || error.status === 404) {
      throw new Error("AUTH_REQUIRED");
    }
    
    throw error;
  }
};