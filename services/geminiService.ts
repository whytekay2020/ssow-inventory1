
import { GoogleGenAI, Type } from "@google/genai";
import { InventoryItem, AIAnalysisResult, Supplier } from "../types";

// Get API key from environment variables (supports both Vite and Node.js style)
const getApiKey = () => {
  // Try Vite style first (import.meta.env)
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) {
    return import.meta.env.VITE_GEMINI_API_KEY;
  }
  // Fallback to process.env (for Vite define)
  if (typeof process !== 'undefined' && process.env?.API_KEY) {
    return process.env.API_KEY;
  }
  if (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) {
    return process.env.GEMINI_API_KEY;
  }
  return null;
};

const apiKey = getApiKey();
if (!apiKey) {
  console.warn('GEMINI_API_KEY not found. AI features will not work. Please set VITE_GEMINI_API_KEY in .env.local');
}

// Correctly initialize the GoogleGenAI client using the required environment variable.
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const analyzeInventory = async (
  items: InventoryItem[],
  suppliers: Supplier[]
): Promise<AIAnalysisResult | null> => {
  if (!ai) {
    console.error('Gemini AI not initialized - API key missing');
    return null;
  }

  try {
    const prompt = `
      As an expert Inventory Analyst, analyze the following product inventory data.
      Identify products that are at or below their lowStockThreshold.
      For these products, draft a concise notification for the supplier.
      
      Current Inventory Data:
      ${JSON.stringify(items.map(i => ({
      id: i.id,
      name: i.name,
      stock: i.totalStock,
      threshold: i.lowStockThreshold,
      supplierId: i.supplierId
    })))}

      Suppliers:
      ${JSON.stringify(suppliers)}

      Analyze the stock velocity and levels to provide recommendations.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            criticalAlerts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of critical stock alerts for the user."
            },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  productId: { type: Type.STRING },
                  productName: { type: Type.STRING },
                  message: { type: Type.STRING, description: "Notification message for the supplier" },
                  supplierEmail: { type: Type.STRING },
                  suggestedOrderQty: { type: Type.NUMBER }
                },
                required: ["productId", "productName", "message", "supplierEmail", "suggestedOrderQty"]
              }
            },
            summary: {
              type: Type.STRING,
              description: "Overall health summary of the inventory."
            }
          },
          required: ["criticalAlerts", "recommendations", "summary"]
        }
      }
    });

    // Directly access the .text property from the response as per guidelines.
    const text = response.text;
    if (!text) {
      return null;
    }
    return JSON.parse(text.trim()) as AIAnalysisResult;
  } catch (error) {
    console.error("AI Analysis failed:", error);
    return null;
  }
};

export const generateProductImage = async (name: string, description: string): Promise<string | null> => {
  if (!ai) {
    throw new Error('Gemini API key not configured. Please set VITE_GEMINI_API_KEY in .env.local file.');
  }

  try {
    // Enhanced prompt for commercial product photography
    const prompt = `Create a professional, high-resolution commercial product photography shot of ${name}.
    
    Product Description: ${description}
    
    Visual Style:
    - Photorealistic, 4k resolution, incredibly detailed texture.
    - Studio lighting with soft shadows to highlight product features.
    - Clean, neutral, light-colored background (white or light grey) to isolate the product.
    - Eye-level or slightly elevated 3/4 perspective.
    - Centered composition.
    
    Negative Prompt (Constraints):
    - No text, no watermarks, no labels, no logos.
    - No blurry or distorted elements.
    - No human hands or people in the frame unless necessary for scale (prefer isolated product).
    - No complex or cluttered backgrounds.`;

    const response = await ai.models.generateContent({
      model: 'imagen-3.0-generate-001',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {}
    });

    if (response.candidates && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      if (candidate.content && candidate.content.parts) {
        // Iterate through all parts to find the image part
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.mimeType && part.inlineData.mimeType.startsWith('image/')) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          }
        }
      }
    }

    // If no image found, try alternative response structure
    if (response.text) {
      console.warn('Unexpected response format from Gemini API');
    }

    throw new Error('No image data received from API');
  } catch (error: any) {
    console.error("Image generation failed:", error);

    // Provide more specific error messages
    if (error.message?.includes('API key')) {
      throw new Error('Gemini API key is missing or invalid. Please check your .env.local file.');
    }
    if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
      throw new Error('API quota exceeded. Please try again later.');
    }
    if (error.message?.includes('model')) {
      throw new Error('Image generation model unavailable. Please try again later.');
    }

    throw new Error(error.message || 'Failed to generate image. Please check your internet connection and API key.');
  }
};

export const extractProductData = async (imageBase64: string): Promise<InventoryItem[] | null> => {
  if (!ai) {
    throw new Error('Gemini API key not configured. Please set VITE_GEMINI_API_KEY in .env.local file.');
  }

  try {
    const prompt = `
      Analyze this image (which could be an invoice, product list, or product photo) and extract product inventory data.
      Return a STRICT JSON array of objects. Do not inclue any markdown formatting or code blocks.
      
      Each object should match this structure:
      {
        "name": "Product Name",
        "sku": "SKU-OR-GENERATED-ID",
        "description": "Short description",
        "category": "Electronics or Other",
        "unitCost": 0.00,
        "sellingPrice": 0.00,
        "totalStock": 0,
        "piecesPerCarton": 0, // estimate if not visible
        "cartons": 0,
        "supplierId": "" // Leave empty
      }

      If exact values are missing, INTELLIGENTLY ESTIMATE based on context or set to 0.
      If it's a single product photo, generate ONE item with descriptive details.
      If it's an invoice, extract ALL rows.
    `;

    // Extract base64 part if it contains the prefix
    const base64Data = imageBase64.split(',')[1] || imageBase64;

    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Data
              }
            }
          ]
        }
      ]
    });

    const text = response.text;
    if (!text) return null;

    // Clean markdown if present
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanedText);

  } catch (error) {
    console.error("AI Extraction failed:", error);
    throw error;
  }
};
