


export type Language = 'en' | 'sw' | 'sheng' | 'ki' | 'luo' | 'luy' | 'kal' | 'kam';

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  MARKET = 'MARKET',
  VOICE = 'VOICE',
  AGENTS = 'AGENTS',
  TOOLS = 'TOOLS',
  JOURNAL = 'JOURNAL',
  CLIMATE = 'CLIMATE',
  INSURANCE = 'INSURANCE',
  PROFILE = 'PROFILE',
}

export enum AuthView {
  LOGIN = 'LOGIN',
  REGISTER = 'REGISTER',
}

export enum CropType {
  MAIZE = 'Maize',
  BEANS = 'Beans',
  POTATOES = 'Potatoes',
  TOMATOES = 'Tomatoes',
  CABBAGE = 'Cabbage',
  AVOCADO = 'Avocado',
  COFFEE = 'Coffee',
  TEA = 'Tea',
  RICE = 'Rice',
  WHEAT = 'Wheat'
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  location: string;
  farmSize: string;
  crops: string[];
  password?: string;
  soilType?: string;
  waterSource?: string;
  profileImage?: string;
  coordinates?: { lat: number; lng: number };
}

export type FarmerStatus = 'New' | 'Onboarding' | 'Active' | 'Insured';

export interface Farmer {
  id: string;
  phone: string;
  name: string;
  language: Language;
  location: {
    county: string;
    sub_county: string;
    ward?: string;
  };
  farm_details?: {
      size: number;
      unit: 'acres' | 'hectares';
      primary_crop: string;
      crop_variety?: string;
      planting_date?: string;
      planting_status?: 'planning' | 'planted' | 'harvested';
  };
  kyc_details?: {
      id_number?: string;
      age?: number;
      beneficiary_name?: string;
      beneficiary_phone?: string;
      beneficiary_relationship?: string;
  };
  risk_profile?: {
      score: number; // 0-100
      level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      description: string;
      last_assessed: string;
  };
  status: FarmerStatus;
  kyc_status: 'PENDING' | 'VERIFIED';
  registered_at: string;
  next_follow_up?: string;
}

export interface InsurancePolicy {
  id: string;
  farmer_id: string;
  farmer_name: string;
  status: 'PENDING_PAYMENT' | 'ACTIVE' | 'EXPIRED' | 'CLAIM_PROCESSING' | 'WARNING' | 'PENDING_APPROVAL';
  coverageAmount: number;
  premium: number;
  quote_reference: string;
  crop: string;
  provider: string;
  basisRiskScore: number;
  triggers: {
      type: string;
      threshold: string;
      status: string;
      currentValue: string;
      groundTruthValue?: string;
      progress?: number;
      trend?: string;
      lastUpdated?: string;
  }[];
  payoutEstimation: number;
  claimsHistory: {
      date: string;
      trigger: string;
      amount: number;
      status: string;
  }[];
  created_at: string;
  daysRemaining?: number;
  localConfidence?: number;
  fairnessScore?: number;
  modelVersion?: string;
  lastRetrained?: string;
  riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface CallLog {
  id: string;
  farmer_id?: string;
  farmer_phone: string;
  farmer_name?: string;
  direction: 'INBOUND' | 'OUTBOUND';
  status: 'ONGOING' | 'COMPLETED' | 'MISSED';
  duration_seconds: number;
  timestamp: string;
  summary?: string;
  sentiment?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  purpose?: string;
  interaction_logs?: {
      question: string;
      answer: string;
      timestamp: string;
  }[];
}

export interface RiskAlert {
    id: string;
    farmer_id: string;
    farmer_name: string;
    farmer_phone: string;
    location: string;
    level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    type: 'drought' | 'flood' | 'pest' | 'disease';
    description: string;
    timestamp: string;
}

// Market Forecast Types
export interface MarketAnalysis {
  currentPrice: number;
  reasoning: string;
  data: {
    month: string;
    price: number;
    minPrice?: number;
    maxPrice?: number;
  }[];
}

export interface MarketComparisonItem {
  market: string;
  price: number;
  distance: string;
}

export interface IndustrialBuyer {
  name: string;
  type: string;
  location: string;
  requirements: string;
}

export interface TransportQuote {
  priceRange: string;
  reasoning: string;
}

export interface Transporter {
  id: string;
  name: string;
  vehicle: string;
  phone: string;
  rating: number;
}

// Agent
export interface AgentProfile {
  id: string;
  name: string;
  role: string;
  avatar: string;
  color: string;
  description: string;
}

// Journal
export interface FarmActivity {
  id: string;
  type: 'Pesticide' | 'Fertilizer' | 'Irrigation' | 'Planting' | 'Harvesting' | 'Scouting' | 'Other';
  details: string;
  quantity?: string;
  date: string;
  notes?: string;
}

export interface Reminder {
  id: string;
  text: string;
  date: string;
  time: string;
  type: 'Task' | 'Alert';
  completed: boolean;
  color: string;
}

export interface FarmRecord {
    id: string;
    crop: string;
    amount: number;
    unit: string;
    date: string;
    status: 'Sold' | 'Stored';
    estimatedValue?: number;
}

export interface ExpenseRecord {
    id: string;
    category: 'Seeds' | 'Fertilizer' | 'Labor' | 'Transport' | 'Equipment' | 'Other';
    amount: number;
    date: string;
    note?: string;
}

// Climate
export interface ClimateRiskData {
    score: number;
    level: 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';
    trend: 'increasing' | 'decreasing' | 'stable';
    factors: {
        drought: { score: number; rainfallDeficit: number; daysSinceRain: number; label: string };
        vegetation: { score: number; ndviDrop: number; stressLevel: string; label: string };
        soil: { score: number; moisture: number; wiltingDays: number; label: string };
    };
    forecast: {
        day: string;
        temp: number;
        rainProb: number;
        condition: string;
    }[];
    recommendations: {
        id: string;
        priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
        action: string;
        reason: string;
        impact: string;
    }[];
}

// UI
export interface Toast {
    id: string;
    message: string;
    type: 'success' | 'error' | 'info';
}

export interface AppNotification {
    id: string;
    title: string;
    message: string;
    timestamp: string;
    type: 'activity' | 'alert' | 'info';
}

export interface WeatherInsight {
    temp: number;
    condition: string;
    tip: string;
}

export interface TourStep {
    targetId: string;
    title: string;
    content: string;
    position: 'top' | 'bottom' | 'center';
}

export interface FarmBudget {
    totalCost: number;
    expectedRevenue: number;
    netProfit: number;
    breakdown: {
        seeds: number;
        fertilizer: number;
        labor: number;
        other: number;
    };
    advice: string;
}

export interface USSDSession {
    text: string;
    isTerminal: boolean;
}
