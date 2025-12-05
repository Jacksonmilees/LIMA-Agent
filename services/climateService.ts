
import { GoogleGenAI, Schema, Type } from "@google/genai";
import { ClimateRiskData, InsurancePolicy, UserProfile, Farmer } from "../types";
import { safeJSONParse } from "../utils/sharedUtils";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Mock Data Generators for Quota Exceeded Scenarios
const getMockClimateData = (location: string): ClimateRiskData => ({
    score: 35,
    level: 'LOW',
    trend: 'stable',
    factors: {
        drought: { score: 20, rainfallDeficit: 10, daysSinceRain: 3, label: 'Normal' },
        vegetation: { score: 15, ndviDrop: 5, stressLevel: 'Healthy', label: 'Good Vigor' },
        soil: { score: 30, moisture: 60, wiltingDays: 10, label: 'Adequate' }
    },
    forecast: Array(7).fill(0).map((_, i) => ({
        day: new Date(Date.now() + i * 86400000).toLocaleDateString('en-US', {weekday: 'short'}),
        temp: 24 + Math.round(Math.random() * 5),
        rainProb: Math.round(Math.random() * 30),
        condition: 'Partly Cloudy'
    })),
    recommendations: [{ id: 'mock1', priority: 'LOW', action: 'Monitor normally', reason: 'System in offline/cached mode.', impact: 'Maintenance' }]
});

const getMockInsuranceData = (profile: UserProfile): InsurancePolicy => ({
    id: 'POL-OFFLINE-MODE',
    farmer_id: profile.id,
    farmer_name: profile.name,
    quote_reference: 'MOCK-REF-OFFLINE',
    status: 'ACTIVE',
    coverageAmount: 50000,
    premium: 5000,
    daysRemaining: 120,
    crop: profile.crops[0] || 'Maize',
    provider: 'LIMA Shelter',
    basisRiskScore: 85,
    localConfidence: 40,
    fairnessScore: 88,
    modelVersion: 'v2.1 (Standard)',
    lastRetrained: '3 days ago',
    triggers: [
        { type: 'Rainfall', currentValue: '80mm', threshold: '< 50mm', status: 'SAFE', progress: 20, trend: 'stable', lastUpdated: 'Today' },
        { type: 'Vegetation Health', currentValue: '0.6', threshold: '< 0.3', status: 'SAFE', progress: 10, trend: 'stable', lastUpdated: 'Today' }
    ],
    payoutEstimation: 0,
    claimsHistory: [],
    created_at: new Date().toISOString()
});

const getCachedData = <T>(key: string): T | null => {
    // Simple key-based retrieval. The key itself should contain the date for validity.
    return safeJSONParse<T | null>(key, null);
};

const setCachedData = (key: string, data: any) => {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        console.error("Cache write error", e);
    }
};

export const getClimateRiskData = async (location: string): Promise<ClimateRiskData> => {
    // CACHE STRATEGY: Key includes Date. This enforces 24-hour caching per location.
    const today = new Date().toISOString().split('T')[0];
    const cacheKey = `lima_climate_v2_${location}_${today}`;
    
    const cached = getCachedData<ClimateRiskData>(cacheKey);
    if (cached) return cached;

    const model = "gemini-2.5-flash";
    
    const schema: Schema = {
        type: Type.OBJECT,
        properties: {
            score: { type: Type.NUMBER, description: "Composite risk score 0-100" },
            level: { type: Type.STRING, enum: ['LOW', 'MODERATE', 'HIGH', 'SEVERE'] },
            trend: { type: Type.STRING, enum: ['increasing', 'decreasing', 'stable'] },
            factors: {
                type: Type.OBJECT,
                properties: {
                    drought: { type: Type.OBJECT, properties: { score: {type: Type.NUMBER}, rainfallDeficit: {type: Type.NUMBER}, daysSinceRain: {type: Type.NUMBER}, label: {type: Type.STRING} }, required: ["score", "rainfallDeficit", "daysSinceRain", "label"] },
                    vegetation: { type: Type.OBJECT, properties: { score: {type: Type.NUMBER}, ndviDrop: {type: Type.NUMBER}, stressLevel: {type: Type.STRING}, label: {type: Type.STRING} }, required: ["score", "ndviDrop", "stressLevel", "label"] },
                    soil: { type: Type.OBJECT, properties: { score: {type: Type.NUMBER}, moisture: {type: Type.NUMBER}, wiltingDays: {type: Type.NUMBER}, label: {type: Type.STRING} }, required: ["score", "moisture", "wiltingDays", "label"] }
                },
                required: ["drought", "vegetation", "soil"]
            },
            forecast: {
                type: Type.ARRAY,
                items: { type: Type.OBJECT, properties: { day: {type: Type.STRING}, temp: {type: Type.NUMBER}, rainProb: {type: Type.NUMBER}, condition: {type: Type.STRING} }, required: ["day", "temp", "rainProb", "condition"] }
            },
            recommendations: {
                type: Type.ARRAY,
                items: { type: Type.OBJECT, properties: { id: {type: Type.STRING}, priority: {type: Type.STRING, enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']}, action: {type: Type.STRING}, reason: {type: Type.STRING}, impact: {type: Type.STRING} }, required: ["id", "priority", "action", "reason", "impact"] }
            }
        },
        required: ["score", "level", "trend", "factors", "forecast", "recommendations"]
    };

    const prompt = `
        Act as an expert climatologist using satellite data.
        Generate a REALISTIC Climate Risk Assessment for a farm in ${location}, Kenya.
        
        Consider:
        1. Current season and typical weather patterns for ${location}.
        2. Realistic NDVI (Vegetation Health) and Soil Moisture values for this region right now.
        3. If it's currently dry season, show higher drought risk. If rainy season, show flood/disease risk.
        4. Generate a 7-day forecast consistent with the season.
        5. Provide specific agronomic recommendations based on these risks.
        
        Return STRICT JSON matching the schema.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: schema,
                systemInstruction: "You are a backend service calculating climate risks. Be realistic and scientifically accurate."
            }
        });

        if (response.text) {
            const data = JSON.parse(response.text) as ClimateRiskData;
            setCachedData(cacheKey, data);
            return data;
        }
        throw new Error("No data returned");
    } catch (error: any) {
        console.warn("Climate Service API Limit/Error - Returning Mock Data", error);
        // If Quota exceeded (429) or other error, return consistent mock data to keep app usable
        const mock = getMockClimateData(location);
        // We do NOT cache the mock for 24h, so retry is possible on reload if quota resets
        return mock;
    }
};

export const getInsurancePolicy = async (profile: UserProfile): Promise<InsurancePolicy> => {
    // CACHE STRATEGY: Key includes Date. Enforces 24-hour caching.
    const today = new Date().toISOString().split('T')[0];
    const cacheKey = `lima_insurance_v3_${profile.name}_${today}`;

    const cached = getCachedData<InsurancePolicy>(cacheKey);
    if (cached) return cached;

    const model = "gemini-2.5-flash";

    const schema: Schema = {
        type: Type.OBJECT,
        properties: {
            id: { type: Type.STRING },
            status: { type: Type.STRING, enum: ['ACTIVE', 'WARNING', 'EXPIRED', 'CLAIM_PROCESSING', 'PENDING_PAYMENT'] },
            coverageAmount: { type: Type.NUMBER },
            premium: { type: Type.NUMBER },
            daysRemaining: { type: Type.NUMBER },
            crop: { type: Type.STRING },
            provider: { type: Type.STRING },
            basisRiskScore: { type: Type.NUMBER, description: "Score 0-100 indicating how well satellite matches ground truth" },
            localConfidence: { type: Type.NUMBER, description: "Score 0-100 of local data quantity" },
            fairnessScore: { type: Type.NUMBER, description: "Score 0-100 of algorithmic fairness for this region" },
            modelVersion: { type: Type.STRING, description: "Current ML model version" },
            lastRetrained: { type: Type.STRING, description: "When the model was last updated" },
            triggers: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        type: { type: Type.STRING, enum: ['Rainfall', 'Vegetation Health'] },
                        currentValue: { type: Type.STRING },
                        threshold: { type: Type.STRING },
                        status: { type: Type.STRING, enum: ['SAFE', 'WARNING', 'CRITICAL_PAYOUT'] },
                        progress: { type: Type.NUMBER },
                        trend: { type: Type.STRING, enum: ['improving', 'worsening', 'stable'] },
                        lastUpdated: { type: Type.STRING }
                    },
                    required: ["type", "currentValue", "threshold", "status", "progress", "trend", "lastUpdated"]
                }
            },
            payoutEstimation: { type: Type.NUMBER },
            claimsHistory: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        date: { type: Type.STRING },
                        trigger: { type: Type.STRING },
                        amount: { type: Type.NUMBER },
                        status: { type: Type.STRING, enum: ['Paid', 'Processing', 'Verified'] }
                    },
                    required: ["date", "trigger", "amount", "status"]
                }
            }
        },
        required: ["id", "status", "coverageAmount", "premium", "daysRemaining", "crop", "provider", "triggers", "payoutEstimation", "claimsHistory", "basisRiskScore", "localConfidence", "fairnessScore", "modelVersion", "lastRetrained"]
    };

    const prompt = `
        Generate a realistic Parametric Insurance Policy status for a smallholder farmer in Kenya.
        Farmer: ${profile.name}, Location: ${profile.location}, Crop: ${profile.crops[0] || 'Maize'}.
        
        Rules:
        1. Assume a standard parametric drought policy using ML models.
        2. 'basisRiskScore': 80-95 (Satellite is mostly accurate).
        3. 'localConfidence': 30-60 (Needs more ground truth from farmer).
        4. 'fairnessScore': 85-95 (Model is calibrated for equity).
        5. 'modelVersion': e.g., "v3.1 (Cooperative-Trained)".
        6. Triggers:
           - Rainfall: Threshold "Below 250mm/season". Current value depends on real weather in ${profile.location}.
           - Vegetation (NDVI): Threshold "Below 0.4".
        
        Return STRICT JSON matching schema.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: schema,
                systemInstruction: "You are an automated parametric insurance engine. Monitor risks and calculate payout eligibility accurately."
            }
        });

        if (response.text) {
            const rawData = JSON.parse(response.text);
            // Enrich with non-AI generated fields
            const data: InsurancePolicy = {
                ...rawData,
                farmer_id: profile.id,
                farmer_name: profile.name,
                quote_reference: `REF-${Math.floor(Math.random() * 100000)}`,
                created_at: new Date().toISOString()
            };
            setCachedData(cacheKey, data);
            return data;
        }
        throw new Error("No insurance data");
    } catch (error) {
        console.warn("Insurance Service API Limit/Error - Returning Mock Data", error);
        return getMockInsuranceData(profile);
    }
};

// --- SIMULATED VERIFICATION API ---
export const submitGroundTruth = async (type: string, value: string, evidence: string): Promise<string> => {
    // Simulates an API call to upload ground truth data to the ML model
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve("Verified");
        }, 1500);
    });
};

// --- AGENT CONTEXT GENERATOR ---
export const getFarmerContextBrief = async (farmer: Farmer): Promise<string> => {
    // This generates a text summary of real-time conditions for the Agent to use in the call
    const location = `${farmer.location.sub_county}, ${farmer.location.county}`;
    
    // Try to get cached or fresh climate data without blocking too long
    let riskData = null;
    try {
        riskData = await getClimateRiskData(location);
    } catch(e) {
        // fallback
    }

    const today = new Date().toDateString();
    
    // Realistic Market Price Simulation
    const crop = farmer.farm_details?.primary_crop || 'Maize';
    const marketPrice = Math.floor(Math.random() * 1000) + 2000; // Simulated
    
    let context = `
    REAL-TIME DATA FOR LOCATION: ${location} (Date: ${today})
    
    1. WEATHER & RISK:
       - Condition: ${riskData ? riskData.forecast[0].condition : 'Partly Cloudy'}
       - Temp: ${riskData ? riskData.forecast[0].temp : '24'}°C
       - Rainfall Probability: ${riskData ? riskData.forecast[0].rainProb : '20'}%
       - Main Risk Factor: ${riskData ? riskData.factors.drought.label : 'None'} (Score: ${riskData ? riskData.score : 'N/A'}/100)
    
    2. MARKET DATA (${crop}):
       - Est. Market Price: KES ${marketPrice} per bag.
       - Trend: Stable.
       
    3. FARMER HISTORY:
       - Registered: ${farmer.registered_at}
       - Last Interaction: ${farmer.risk_profile?.last_assessed || 'None'}
    `;

    return context;
};
