

import { Farmer, InsurancePolicy, CallLog, RiskAlert } from '../types';

const KEYS = {
  FARMERS: 'lima_db_farmers',
  POLICIES: 'lima_db_policies',
  CALLS: 'lima_db_calls',
  RISKS: 'lima_db_risks'
};

// --- SEED DATA ---
const DEMO_FARMERS: Farmer[] = [
    {
        id: 'f1',
        phone: '+254712345678',
        name: 'Peter Mwangi',
        language: 'sw',
        location: { county: 'Nakuru', sub_county: 'Njoro' },
        farm_details: { size: 2.5, unit: 'acres', primary_crop: 'Maize' },
        risk_profile: { score: 35, level: 'LOW', description: 'Rainfall 40% below average - drought risk elevated', last_assessed: '2025-12-04' },
        status: 'Active',
        kyc_status: 'VERIFIED',
        registered_at: '2025-12-01',
        kyc_details: { id_number: '12345678', age: 45, beneficiary_name: 'Grace Mwangi', beneficiary_relationship: 'Spouse' }
    },
    {
        id: 'f2',
        phone: '+254722111222',
        name: 'Jane Wanjiku',
        language: 'ki',
        location: { county: 'Kiambu', sub_county: 'Limuru' },
        farm_details: { size: 1.5, unit: 'acres', primary_crop: 'Potatoes' },
        risk_profile: { score: 55, level: 'MEDIUM', description: 'Heavy rainfall expected - potential flooding', last_assessed: '2025-12-04' },
        status: 'Insured',
        kyc_status: 'VERIFIED',
        registered_at: '2025-11-20',
        kyc_details: { id_number: '87654321', age: 38, beneficiary_name: 'John Kamau', beneficiary_relationship: 'Brother' }
    },
    {
        id: 'f3',
        phone: '+254733444555',
        name: 'John Ochieng',
        language: 'luo',
        location: { county: 'Kisumu', sub_county: 'Nyando' },
        farm_details: { size: 4, unit: 'acres', primary_crop: 'Rice' },
        risk_profile: { score: 75, level: 'HIGH', description: 'Pest outbreak reported in nearby farms', last_assessed: '2025-12-03' },
        status: 'Active',
        kyc_status: 'VERIFIED',
        registered_at: '2025-11-15'
    },
    {
        id: 'f4',
        phone: '+254744666777',
        name: 'Mary Chebet',
        language: 'kal',
        location: { county: 'Uasin Gishu', sub_county: 'Eldoret' },
        farm_details: { size: 10, unit: 'acres', primary_crop: 'Wheat' },
        risk_profile: { score: 85, level: 'CRITICAL', description: 'Crop disease detected via satellite imagery', last_assessed: '2025-12-04' },
        status: 'Onboarding',
        kyc_status: 'PENDING',
        registered_at: '2025-12-05'
    },
    {
        id: 'f5',
        phone: '+254755888999',
        name: 'Samuel Mutua',
        language: 'kam',
        location: { county: 'Machakos', sub_county: 'Kangundo' },
        farm_details: { size: 3, unit: 'acres', primary_crop: 'Beans' },
        risk_profile: { score: 30, level: 'LOW', description: 'Rainfall 40% below average - drought risk elevated', last_assessed: '2025-12-02' },
        status: 'Active',
        kyc_status: 'VERIFIED',
        registered_at: '2025-11-10'
    }
];

const DEMO_POLICIES: InsurancePolicy[] = [
    {
        id: 'p1',
        farmer_id: 'f2',
        farmer_name: 'Jane Wanjiku',
        quote_reference: 'LIM-2025-00001',
        coverageAmount: 25000,
        premium: 1875,
        riskLevel: 'MEDIUM',
        provider: 'SafariCover',
        status: 'ACTIVE',
        crop: 'Potatoes',
        basisRiskScore: 88,
        triggers: [], payoutEstimation: 0, 
        claimsHistory: [
            { date: '2025-11-25', trigger: 'Rainfall', amount: 5000, status: 'Paid' }
        ], 
        created_at: '2025-11-20'
    },
    {
        id: 'p2',
        farmer_id: 'f1',
        farmer_name: 'Peter Mwangi',
        quote_reference: 'LIM-2025-00002',
        coverageAmount: 20000,
        premium: 1500,
        riskLevel: 'HIGH',
        provider: 'SafariCover',
        status: 'PENDING_PAYMENT',
        crop: 'Maize',
        basisRiskScore: 85,
        triggers: [], payoutEstimation: 0, claimsHistory: [], created_at: '2025-12-04'
    },
    {
        id: 'p3',
        farmer_id: 'f5',
        farmer_name: 'Samuel Mutua',
        quote_reference: 'LIM-2025-00003',
        coverageAmount: 30000,
        premium: 2100,
        riskLevel: 'LOW',
        provider: 'Britam',
        status: 'PENDING_APPROVAL', 
        crop: 'Beans',
        basisRiskScore: 90,
        triggers: [], payoutEstimation: 0, claimsHistory: [], created_at: '2025-12-04'
    }
];

const DEMO_CALLS: CallLog[] = [
    { id: 'c1', farmer_phone: '+254700000000', farmer_name: 'Unknown', direction: 'INBOUND', status: 'COMPLETED', duration_seconds: 20, timestamp: '2025-12-04T23:45:00', purpose: 'onboarding', sentiment: 'NEUTRAL', summary: 'Caller inquired about registration process but dropped off.', interaction_logs: [] },
    { id: 'c2', farmer_phone: '+254712345678', farmer_name: 'Peter Mwangi', direction: 'OUTBOUND', status: 'COMPLETED', duration_seconds: 342, timestamp: '2025-12-03T10:30:00', purpose: 'risk alert', sentiment: 'POSITIVE', summary: 'Discussed drought risk. Farmer is interested in insurance but needs time to pay premium.', interaction_logs: [{ question: "Is insurance mandatory?", answer: "No, but highly recommended due to drought risk.", timestamp: '2025-12-03T10:32:00' }] },
    { id: 'c3', farmer_phone: '+254722111222', farmer_name: 'Jane Wanjiku', direction: 'INBOUND', status: 'COMPLETED', duration_seconds: 456, timestamp: '2025-11-25T14:30:00', purpose: 'claim status', sentiment: 'POSITIVE', summary: 'Jane confirmed receipt of rainfall payout. Expressed satisfaction with speed.', interaction_logs: [] },
    { id: 'c4', farmer_phone: '+254733444555', farmer_name: 'John Ochieng', direction: 'INBOUND', status: 'COMPLETED', duration_seconds: 189, timestamp: '2025-12-01T09:15:00', purpose: 'pest report', sentiment: 'NEGATIVE', summary: 'Reporting armyworms in rice paddy. Advised on chemical control.', interaction_logs: [] },
    { id: 'c5', farmer_phone: '+254744666777', farmer_name: 'Mary Chebet', direction: 'OUTBOUND', status: 'COMPLETED', duration_seconds: 278, timestamp: '2025-12-05T08:00:00', purpose: 'onboarding', sentiment: 'NEUTRAL', summary: 'Initial KYC data collection. Profile incomplete.', interaction_logs: [] },
    { id: 'c6', farmer_phone: '+254755888999', farmer_name: 'Samuel Mutua', direction: 'INBOUND', status: 'MISSED', duration_seconds: 0, timestamp: '2025-12-02T16:20:00', purpose: 'unknown', sentiment: 'NEUTRAL', interaction_logs: [] }
];

const DEMO_RISKS: RiskAlert[] = [
    { id: 'r1', farmer_id: 'f1', farmer_name: 'Peter Mwangi', farmer_phone: '+254712345678', location: 'Njoro, Nakuru', level: 'LOW', type: 'drought', description: 'Rainfall 40% below average - drought risk elevated', timestamp: '2025-12-04' },
    { id: 'r2', farmer_id: 'f2', farmer_name: 'Jane Wanjiku', farmer_phone: '+254722111222', location: 'Limuru, Kiambu', level: 'MEDIUM', type: 'flood', description: 'Heavy rainfall expected - potential flooding', timestamp: '2025-12-04' },
    { id: 'r3', farmer_id: 'f3', farmer_name: 'John Ochieng', farmer_phone: '+254733444555', location: 'Nyando, Kisumu', level: 'HIGH', type: 'pest', description: 'Pest outbreak reported in nearby farms', timestamp: '2025-12-04' },
    { id: 'r4', farmer_id: 'f4', farmer_name: 'Mary Chebet', farmer_phone: '+254744666777', location: 'Eldoret, Uasin Gishu', level: 'CRITICAL', type: 'disease', description: 'Crop disease detected via satellite imagery', timestamp: '2025-12-04' }
];

// Helper
const get = <T>(key: string): T[] => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
};

const set = (key: string, data: any[]) => {
  localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event('storage'));
};

// Initialize Demo Data if Empty
const init = () => {
    if (get(KEYS.FARMERS).length === 0) set(KEYS.FARMERS, DEMO_FARMERS);
    if (get(KEYS.POLICIES).length === 0) set(KEYS.POLICIES, DEMO_POLICIES);
    if (get(KEYS.CALLS).length === 0) set(KEYS.CALLS, DEMO_CALLS);
    if (get(KEYS.RISKS).length === 0) set(KEYS.RISKS, DEMO_RISKS);
};

// Auto init
init();

export const db = {
  farmers: {
    getAll: () => get<Farmer>(KEYS.FARMERS),
    getByPhone: (phone: string) => get<Farmer>(KEYS.FARMERS).find(f => f.phone === phone),
    add: (farmer: Farmer) => {
      const list = get<Farmer>(KEYS.FARMERS);
      const idx = list.findIndex(f => f.phone === farmer.phone);
      if (idx >= 0) list[idx] = { ...list[idx], ...farmer };
      else list.unshift(farmer);
      set(KEYS.FARMERS, list);
      return farmer;
    },
    update: (id: string, updates: Partial<Farmer>) => {
        const list = get<Farmer>(KEYS.FARMERS);
        const idx = list.findIndex(f => f.id === id);
        if (idx >= 0) {
            list[idx] = { ...list[idx], ...updates };
            set(KEYS.FARMERS, list);
        }
    },
    updateStatus: (id: string, status: string) => {
        const list = get<Farmer>(KEYS.FARMERS);
        const idx = list.findIndex(f => f.id === id);
        if (idx >= 0) {
            list[idx].status = status as any;
            set(KEYS.FARMERS, list);
        }
    }
  },
  policies: {
    getAll: () => get<InsurancePolicy>(KEYS.POLICIES),
    getByFarmerId: (id: string) => get<InsurancePolicy>(KEYS.POLICIES).filter(p => p.farmer_id === id),
    add: (policy: InsurancePolicy) => {
      const list = get<InsurancePolicy>(KEYS.POLICIES);
      const idx = list.findIndex(p => p.farmer_id === policy.farmer_id && p.status !== 'EXPIRED');
      if (idx >= 0) list[idx] = policy;
      else list.unshift(policy);
      set(KEYS.POLICIES, list);
      return policy;
    },
    updateStatus: (ref: string, status: any) => {
        const list = get<InsurancePolicy>(KEYS.POLICIES);
        const idx = list.findIndex(p => p.quote_reference === ref);
        if (idx >= 0) {
            list[idx].status = status;
            set(KEYS.POLICIES, list);
            
            // SYNC: Update Farmer Status if policy becomes ACTIVE
            if (status === 'ACTIVE') {
                const farmers = get<Farmer>(KEYS.FARMERS);
                const fIdx = farmers.findIndex(f => f.id === list[idx].farmer_id);
                if (fIdx >= 0) {
                    farmers[fIdx].status = 'Insured';
                    set(KEYS.FARMERS, farmers);
                }
            }
        }
    }
  },
  calls: {
    getAll: () => get<CallLog>(KEYS.CALLS),
    getByPhone: (phone: string) => get<CallLog>(KEYS.CALLS).filter(c => c.farmer_phone === phone),
    add: (call: CallLog) => {
      const list = get<CallLog>(KEYS.CALLS);
      list.unshift(call);
      set(KEYS.CALLS, list);
      return call;
    },
    update: (id: string, updates: Partial<CallLog>) => {
        const list = get<CallLog>(KEYS.CALLS);
        const idx = list.findIndex(c => c.id === id);
        if (idx >= 0) {
            list[idx] = { ...list[idx], ...updates };
            set(KEYS.CALLS, list);
        }
    }
  },
  risks: {
      getAll: () => get<RiskAlert>(KEYS.RISKS),
      getByFarmerId: (id: string) => get<RiskAlert>(KEYS.RISKS).filter(r => r.farmer_id === id),
      add: (risk: RiskAlert) => {
          const list = get<RiskAlert>(KEYS.RISKS);
          list.unshift(risk);
          set(KEYS.RISKS, list);
          return risk;
      },
      remove: (id: string) => {
          const list = get<RiskAlert>(KEYS.RISKS);
          const newList = list.filter(r => r.id !== id);
          set(KEYS.RISKS, newList);
      }
  }
};
