
import { GoogleGenAI, Schema, Type } from "@google/genai";
import { 
    MarketAnalysis, 
    MarketComparisonItem, 
    IndustrialBuyer, 
    TransportQuote, 
    Transporter, 
    Reminder, 
    FarmBudget,
    CropType
} from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const modelName = 'gemini-2.5-flash';

export const geminiClient = ai;

export async function generateMarketForecast(crop: string, location: string, language: string): Promise<MarketAnalysis> {
    const prompt = `Generate a market price forecast for ${crop} in ${location}, Kenya. Return JSON.`;
    const schema: Schema = {
        type: Type.OBJECT,
        properties: {
            currentPrice: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
            data: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        month: { type: Type.STRING },
                        price: { type: Type.NUMBER },
                        minPrice: { type: Type.NUMBER },
                        maxPrice: { type: Type.NUMBER },
                    },
                    required: ["month", "price"]
                }
            }
        },
        required: ["currentPrice", "reasoning", "data"]
    };

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });

    return JSON.parse(response.text!) as MarketAnalysis;
}

export async function generateMarketComparison(crop: string, location: string): Promise<MarketComparisonItem[]> {
    const prompt = `Compare market prices for ${crop} in markets near ${location}, Kenya. Return JSON array.`;
    const schema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                market: { type: Type.STRING },
                price: { type: Type.NUMBER },
                distance: { type: Type.STRING }
            },
            required: ["market", "price", "distance"]
        }
    };

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });

    return JSON.parse(response.text!) as MarketComparisonItem[];
}

export async function findIndustrialBuyers(crop: string, location: string): Promise<IndustrialBuyer[]> {
    const prompt = `Find industrial buyers or processing companies for ${crop} near ${location}, Kenya. Return JSON.`;
    const schema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING },
                type: { type: Type.STRING },
                location: { type: Type.STRING },
                requirements: { type: Type.STRING }
            },
            required: ["name", "type", "location", "requirements"]
        }
    };

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });

    return JSON.parse(response.text!) as IndustrialBuyer[];
}

export async function generateTransportQuote(from: string, to: string, qty: string): Promise<TransportQuote> {
    const prompt = `Estimate transport cost for ${qty} bags from ${from} to ${to} in Kenya. Return JSON.`;
    const schema: Schema = {
        type: Type.OBJECT,
        properties: {
            priceRange: { type: Type.STRING },
            reasoning: { type: Type.STRING }
        },
        required: ["priceRange", "reasoning"]
    };
    
    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });
    
    return JSON.parse(response.text!) as TransportQuote;
}

export async function findTransporters(location: string): Promise<Transporter[]> {
    const prompt = `List 3 common transporter types/services in ${location}, Kenya. Return JSON.`;
    const schema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                vehicle: { type: Type.STRING },
                phone: { type: Type.STRING },
                rating: { type: Type.NUMBER }
            },
            required: ["id", "name", "vehicle", "phone", "rating"]
        }
    };

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });
    
    return JSON.parse(response.text!) as Transporter[];
}

export async function generateCropCalendar(crop: string, date: string, location: string, language: string): Promise<Partial<Reminder>[]> {
    const prompt = `Generate a farming calendar for ${crop} starting ${date} in ${location}. Return JSON array of tasks.`;
    const schema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                text: { type: Type.STRING },
                date: { type: Type.STRING },
                time: { type: Type.STRING },
                color: { type: Type.STRING, enum: ['emerald', 'amber', 'red', 'purple', 'blue'] }
            },
            required: ["text", "date", "color"]
        }
    };

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });
    
    return JSON.parse(response.text!) as Partial<Reminder>[];
}

export async function getStorageAdvice(crop: string): Promise<string> {
    const prompt = `Give concise post-harvest storage advice for ${crop} to avoid pests and rot.`;
    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
    });
    return response.text || "Ensure dry storage.";
}

export async function generateFarmBudget(crop: string, size: string, location: string): Promise<FarmBudget> {
    const prompt = `Generate a farm budget for ${size} of ${crop} in ${location}, Kenya in KES. Return JSON.`;
    const schema: Schema = {
        type: Type.OBJECT,
        properties: {
            totalCost: { type: Type.NUMBER },
            expectedRevenue: { type: Type.NUMBER },
            netProfit: { type: Type.NUMBER },
            breakdown: {
                type: Type.OBJECT,
                properties: {
                    seeds: { type: Type.NUMBER },
                    fertilizer: { type: Type.NUMBER },
                    labor: { type: Type.NUMBER },
                    other: { type: Type.NUMBER }
                },
                required: ["seeds", "fertilizer", "labor", "other"]
            },
            advice: { type: Type.STRING }
        },
        required: ["totalCost", "expectedRevenue", "netProfit", "breakdown", "advice"]
    };

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });

    return JSON.parse(response.text!) as FarmBudget;
}
