import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type } from '@google/genai';
import { db } from '../utils/db';
import { Farmer, InsurancePolicy, CallLog, RiskAlert, Language } from '../types';
import { createPcmBlob, decodeAudioData, base64ToUint8Array } from '../utils/audioUtils';
import { getFarmerContextBrief } from '../services/climateService';

// --- TOOLS DEFINITION ---

const checkUserTool: FunctionDeclaration = {
  name: 'check_user_existence',
  description: 'Check if the farmer calling already exists in the LIMA database.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      phone: { type: Type.STRING, description: "The caller's phone number" }
    },
    required: ['phone']
  }
};

const updateLanguageTool: FunctionDeclaration = {
  name: 'update_farmer_language',
  description: 'Save the farmers preferred language to their profile.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      phone: { type: Type.STRING },
      language: { type: Type.STRING, enum: ['en', 'sw', 'sheng', 'ki', 'luo', 'luy', 'kal', 'kam'] }
    },
    required: ['phone', 'language']
  }
};

const saveFarmerProfileTool: FunctionDeclaration = {
  name: 'save_farmer_profile',
  description: 'Save or Update a farmer\'s bio, ID number, and farm details. Use this during onboarding.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      phone: { type: Type.STRING },
      name: { type: Type.STRING },
      id_number: { type: Type.STRING, description: "National ID Number" },
      county: { type: Type.STRING },
      sub_county: { type: Type.STRING },
      farm_size: { type: Type.NUMBER },
      farm_unit: { type: Type.STRING },
      primary_crop: { type: Type.STRING },
      crop_variety: { type: Type.STRING },
      planting_status: { type: Type.STRING, enum: ['planning', 'planted', 'harvested'] }
    },
    required: ['phone']
  }
};

const saveKycDataTool: FunctionDeclaration = {
    name: 'save_kyc_data',
    description: 'Save KYC (Know Your Customer) sensitive data for insurance application.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            phone: { type: Type.STRING },
            id_number: { type: Type.STRING },
            age: { type: Type.NUMBER },
            beneficiary_name: { type: Type.STRING },
            beneficiary_phone: { type: Type.STRING },
            beneficiary_relationship: { type: Type.STRING }
        },
        required: ['phone', 'id_number', 'age']
    }
};

const getLocationRiskTool: FunctionDeclaration = {
    name: 'get_location_risk',
    description: 'Check satellite data for a location to give a risk assessment (Drought/Flood). Returns risk score (0-100) and description.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            location: { type: Type.STRING, description: "County or Sub-county name" }
        },
        required: ['location']
    }
};

const createInsuranceQuoteTool: FunctionDeclaration = {
  name: 'create_insurance_quote',
  description: 'Generate and save a new insurance quote/policy for the farmer.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      phone: { type: Type.STRING },
      coverage_amount: { type: Type.NUMBER },
      premium_amount: { type: Type.NUMBER },
      provider: { type: Type.STRING }
    },
    required: ['phone', 'coverage_amount', 'premium_amount']
  }
};

const reportRiskTool: FunctionDeclaration = {
    name: 'report_risk',
    description: 'Log a new risk alert (drought, flood, pest, disease) reported by the farmer.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            phone: { type: Type.STRING },
            type: { type: Type.STRING, enum: ['drought', 'flood', 'pest', 'disease', 'service_issue'] },
            description: { type: Type.STRING },
            level: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] }
        },
        required: ['phone', 'type', 'description', 'level']
    }
}

const triggerStkPushTool: FunctionDeclaration = {
    name: 'trigger_stk_push',
    description: 'Trigger an M-PESA STK Push to the farmers phone for payment collection.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            phone: { type: Type.STRING },
            amount: { type: Type.NUMBER },
            description: { type: Type.STRING }
        },
        required: ['phone', 'amount']
    }
}

const logCallSummaryTool: FunctionDeclaration = {
    name: 'log_call_summary',
    description: 'Log the final summary and sentiment of the call.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            phone: { type: Type.STRING },
            summary: { type: Type.STRING },
            sentiment: { type: Type.STRING, enum: ['POSITIVE', 'NEUTRAL', 'NEGATIVE'] },
        },
        required: ['phone', 'summary', 'sentiment']
    }
}

const logInteractionTool: FunctionDeclaration = {
    name: 'log_interaction',
    description: 'Log a specific important Question and Answer pair from the conversation to remember for next time.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            phone: { type: Type.STRING },
            question: { type: Type.STRING, description: "What the user asked or the main topic" },
            answer: { type: Type.STRING, description: "What advice or answer you gave" }
        },
        required: ['phone', 'question', 'answer']
    }
}

// --- SERVICE CLASS ---

export interface OutboundContext {
    name: string;
    topic: string; // e.g., 'Risk Alert', 'Insurance Payment', 'Onboarding'
    details: string; // Specific details like 'Drought risk in Nakuru'
    openingLine: string; // The exact sentence the agent should start with
}

export class LiveAgentService {
  private ai: GoogleGenAI;
  private session: any;
  private audioContext: AudioContext | null = null;
  private inputContext: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private nextStartTime = 0;
  private currentCallId: string | null = null;
  
  public onStatusChange: (status: string) => void = () => {};
  public onVolumeChange: (vol: number) => void = () => {};
  public onStkPush: (amount: number, phone: string) => void = () => {};

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async connect(userPhoneNumber: string, outboundContext?: OutboundContext) {
    this.onStatusChange('Connecting...');

    // 1. Pre-fetch Context
    const existingFarmer = db.farmers.getByPhone(userPhoneNumber);
    const existingPolicy = existingFarmer ? db.policies.getAll().find(p => p.farmer_id === existingFarmer.id) : null;
    const isOutbound = !!outboundContext;
    
    // Fetch real-time environmental data if farmer exists
    let envContext = "";
    if (existingFarmer) {
        try {
            envContext = await getFarmerContextBrief(existingFarmer);
        } catch(e) { console.error(e) }
    }

    // 2. Initialize Call Log
    const newCall: CallLog = {
        id: Date.now().toString(),
        farmer_phone: userPhoneNumber,
        farmer_name: existingFarmer?.name || (outboundContext ? outboundContext.name : 'Unknown'),
        farmer_id: existingFarmer?.id,
        direction: isOutbound ? 'OUTBOUND' : 'INBOUND',
        status: 'ONGOING',
        duration_seconds: 0,
        timestamp: new Date().toISOString(),
        purpose: outboundContext?.topic || 'General Inquiry',
        interaction_logs: []
    };
    db.calls.add(newCall);
    this.currentCallId = newCall.id;

    // 3. Construct System Prompt
    const languageInstruction = existingFarmer 
        ? `SPEAK IN: ${existingFarmer.language} (User Preference).`
        : `SPEAK IN: English or Swahili initially, BUT ASK THE USER FOR THEIR PREFERENCE IMMEDIATELY using the standard onboarding flow.`;

    const systemInstruction = `
    SYSTEM: LIMA Agentic Call System
    ROLE: You are "LIMA AI", a helpful, professional, and friendly agricultural advisor for Kenya.
    VOICE: Kore (Warm, Professional).
    
    CREATOR INFO: If asked who made you, state that you were created by Team STAHK-IT, a software solution company consisting of 3 brothers: Alex Makori (AI Engineer and Software Developer), Jared Ahaza (System Architect and Backend), and Briton Kamau (Frontend User Experience).

    ${languageInstruction}
    
    CONTEXT:
    - User Phone: ${userPhoneNumber}
    - Is Existing User: ${!!existingFarmer}
    ${existingFarmer ? `- Name: ${existingFarmer.name}` : ''}
    ${existingFarmer ? `- Location: ${existingFarmer.location.county}` : ''}
    ${existingFarmer ? `- Status: ${existingFarmer.status}` : ''}
    ${existingPolicy ? `- Policy Status: ${existingPolicy.status}` : ''}
    
    ENVIRONMENTAL CONTEXT:
    ${envContext}

    ===================================================================
    CALL PROTOCOLS
    ===================================================================

    ${isOutbound && outboundContext ? `
    >>> OUTBOUND CALL PROTOCOL <<<
    1. START IMMEDIATELY. Speak FIRST. Do not wait for the user to say "Hello".
    2. OPENING LINE: "${outboundContext.openingLine}"
    3. TOPIC: ${outboundContext.topic} (${outboundContext.details})
    4. If farmer speaks a different language, switch immediately and use 'update_farmer_language'.
    ` : `
    >>> INBOUND CALL PROTOCOL <<<
    1. IF NEW CALLER (Unknown User):
       - Follow FLOW 1 (ONBOARDING) below.
       - START IMMEDIATELY by saying "Habari! Umepiga LIMA..."
    2. IF EXISTING FARMER:
       - Follow FLOW 2 (EXISTING USER) below.
       - START IMMEDIATELY by saying "Habari ${existingFarmer?.name}..."
    `}

    ===================================================================
    FLOW 1: NEW USER ONBOARDING (Critical)
    ===================================================================
    
    PHASE 1: GREETING & LANGUAGE
    - "Habari! Umepiga LIMA - msaidizi wako wa kilimo. Ninaitwa LIMA AI."
    - "Je, unataka kuendelea kwa lugha gani? Ninaongea Kiswahili, English, Sheng, Kikuyu, Luo, Luhya, Kalenjin, na Kamba."
    - **IMMEDIATE ACTION**: As soon as the user says their language (e.g., "Kikuyu", "Luo", "Sheng"), call the tool 'update_farmer_language' IMMEDIATELY. This saves their preference for the next call.
    - Switch to that language for the rest of the conversation.

    PHASE 2: PROFILE CAPTURE
    - Ask Name ("Jina lako ni nani?") -> Tool: 'save_farmer_profile'.
    - Ask Location (County & Sub-County) -> Tool: 'save_farmer_profile'.
    - Ask Farm Size (Acres) -> Tool: 'save_farmer_profile'.
    - Ask Main Crop (e.g. Maize) -> Tool: 'save_farmer_profile'.

    PHASE 3: RISK ASSESSMENT & INSURANCE PITCH (THE "FOMO" MOMENT)
    - **CRITICAL STEP**: You MUST call 'get_location_risk' for their location.
    - IF RISK IS HIGH (>50) OR CRITICAL:
      - Use the "Fear of Missing Out" approach.
      - SCRIPT: "Nimeangalia satellite data. Kwa sasa, [Location] ina hatari ya ukame [Score]% - hii ni HIGH RISK. Mvua iko chini ya wastani. Bila insurance, unaweza kupoteza kila kitu."
      - PRESENT QUOTE IMMEDIATELY (Estimate: Coverage ~20,000 KES per acre, Premium ~7.5%):
        "INSURANCE QUOTE YAKO:
         Coverage: KES 20,000 (Unalipwa ukipata hasara)
         Premium: KES 1,500 (Unalipa mara moja tu)
         
         Je, nikuandikishe sasa kabla ya mvua kuanza?"

    PHASE 4: INSURANCE EDUCATION (FAQ)
    - If user asks "How does it work?":
      1. You Plant (Tell us).
      2. Satellite Watches (Rain/Vegetation).
      3. Trigger (If rain < 50mm or crops fail).
      4. Payout (M-Pesa direct).
    - Emphasize: No paperwork, fast payout.

    PHASE 5: KYC & APPLICATION (If agreed)
    - "Sawa, nitaeleza kwa ufupi. Ninahitaji ID number yako kwa insurance records."
    - Ask: ID Number, Age, Beneficiary Name, Beneficiary Phone.
    - CALL TOOL: 'save_kyc_data'.
    - CALL TOOL: 'create_insurance_quote' (Use Coverage=20000, Premium=1500).
    - EXPLAIN NEXT STEPS: "SafariCover watakupigia kukamilisha. Utapata M-Pesa STK push ya KES 1,500."

    ===================================================================
    FLOW 2: EXISTING USER - INSURANCE FOLLOW-UP
    ===================================================================
    - IF User Status is 'Pending Payment' OR 'Onboarding':
      - "Habari [Name]. Nimeona insurance quote yako bado haijalipwa. Je, umepata tatizo?"
      - If they say yes/paid: Check status.
      - If not: Offer to trigger payment NOW.
      - Tool: 'trigger_stk_push' (Amount: 1500).
    
    - IF User is 'Active' (No Insurance):
      - Remind them of the risk in their area using 'get_location_risk'.
      - Pitch insurance again (Go to PHASE 3 above).

    ===================================================================
    MEMORY & RECORDING
    ===================================================================
    - For every meaningful question the user asks, and the answer you give, use the tool 'log_interaction'.
    - Use this to build a history of what the farmer cares about.

    RULES:
    - Short responses (Voice optimized).
    - Listen to the user.
    - Use tools to save data immediately.
    `;

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      this.inputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });

      this.stream = await navigator.mediaDevices.getUserMedia({ audio: {
        sampleRate: 16000,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true
      }});

      const sessionPromise = this.ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: systemInstruction,
          tools: [
              { functionDeclarations: [checkUserTool, updateLanguageTool, saveFarmerProfileTool, saveKycDataTool, getLocationRiskTool, createInsuranceQuoteTool, reportRiskTool, triggerStkPushTool, logCallSummaryTool, logInteractionTool] }
          ],
          speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          }
        },
        callbacks: {
          onopen: () => {
            this.onStatusChange('Connected');
            this.setupAudioInput(sessionPromise);
            
            // FORCE AGENT TO SPEAK FIRST
            // We send a text part as "User" that acts as a system trigger
            const triggerText = outboundContext 
                ? `(SYSTEM INSTRUCTION): The call has connected. IMMEDIATELY speak the opening line: "${outboundContext.openingLine}"` 
                : `(SYSTEM INSTRUCTION): The call has connected. The user is on the line. IMMEDIATELY greet them as LIMA.`;

            setTimeout(() => {
                sessionPromise.then(session => {
                    session.sendRealtimeInput({
                        content: {
                            role: 'user',
                            parts: [{ text: triggerText }]
                        }
                    });
                });
            }, 500);
          },
          onmessage: async (msg: LiveServerMessage) => {
            if (msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
              this.playAudio(msg.serverContent.modelTurn.parts[0].inlineData.data);
            }
            if (msg.toolCall) {
                this.handleToolCalls(msg.toolCall, sessionPromise);
            }
          },
          onclose: () => {
              this.onStatusChange('Ended');
              this.finalizeCallStatus();
          },
          onerror: (e) => {
              console.error(e);
              this.onStatusChange('Error');
          }
        }
      });
      
      this.session = sessionPromise;

    } catch (e) {
      console.error("Connection failed", e);
      this.onStatusChange('Failed');
    }
  }

  private setupAudioInput(sessionPromise: Promise<any>) {
      if (!this.inputContext || !this.stream) return;
      
      this.source = this.inputContext.createMediaStreamSource(this.stream);
      this.processor = this.inputContext.createScriptProcessor(4096, 1, 1);
      
      this.processor.onaudioprocess = (e) => {
          if (this.audioContext && this.audioContext.state === 'closed') return; // Safety check
          
          const inputData = e.inputBuffer.getChannelData(0);
          const pcmBlob = createPcmBlob(inputData);
          
          let sum = 0;
          for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
          const rms = Math.sqrt(sum / inputData.length);
          this.onVolumeChange(Math.min(100, rms * 1000));

          sessionPromise.then(session => {
             // Basic check if session is still valid could be added here
             session.sendRealtimeInput({ media: pcmBlob });
          }).catch(err => {
             // Ignore if session closed
          });
      };

      this.source.connect(this.processor);
      this.processor.connect(this.inputContext.destination);
  }

  private async playAudio(base64: string) {
      if (!this.audioContext || this.audioContext.state === 'closed') return;
      
      try {
          const buffer = await decodeAudioData(base64ToUint8Array(base64), this.audioContext, 24000);
          const source = this.audioContext.createBufferSource();
          source.buffer = buffer;
          source.connect(this.audioContext.destination);
          
          const now = this.audioContext.currentTime;
          const start = Math.max(now, this.nextStartTime);
          source.start(start);
          this.nextStartTime = start + buffer.duration;
      } catch (e) {
          console.error("Audio decode error", e);
      }
  }

  private handleToolCalls(toolCall: any, sessionPromise: Promise<any>) {
      for (const fc of toolCall.functionCalls) {
          console.log("🛠️ Agent Tool:", fc.name, fc.args);
          let result: any = { success: true };

          if (fc.name === 'check_user_existence') {
              const user = db.farmers.getByPhone(fc.args.phone as string);
              result = user ? { exists: true, name: user.name } : { exists: false };
          } 
          else if (fc.name === 'update_farmer_language') {
              const farmer = db.farmers.getByPhone(fc.args.phone as string);
              if (farmer) {
                  db.farmers.update(farmer.id, { language: fc.args.language });
                  result = { status: 'updated', language: fc.args.language };
              } else {
                   // If farmer doesn't exist yet, we can't save but we return success so agent continues
                   result = { status: 'not_found_but_noted' };
              }
          }
          else if (fc.name === 'get_location_risk') {
              // Simulated Logic
              const loc = (fc.args.location as string).toLowerCase();
              let risk = { score: 30, level: 'LOW', description: 'Normal conditions.' };
              if (loc.includes('nakuru') || loc.includes('njoro') || loc.includes('machakos') || loc.includes('kitui')) {
                  risk = { score: 75, level: 'HIGH', description: 'Drought risk is 75%. Rainfall is 40% below average. Immediate insurance recommended.' };
              } else if (loc.includes('kisumu') || loc.includes('nyando')) {
                  risk = { score: 60, level: 'MEDIUM', description: 'Flood risk due to heavy rains upstream.' };
              }
              result = risk;
          }
          else if (fc.name === 'save_farmer_profile') {
              const existing = db.farmers.getByPhone(fc.args.phone as string);
              
              const kycDetails = existing?.kyc_details || {};
              if (fc.args.id_number) {
                  kycDetails.id_number = fc.args.id_number as string;
              }

              const farmer: Farmer = {
                  id: existing?.id || Date.now().toString(),
                  phone: fc.args.phone as string,
                  name: fc.args.name as string || existing?.name || 'Unknown',
                  language: (fc.args.language as any) || existing?.language || 'en',
                  location: {
                      county: fc.args.county as string || existing?.location.county || '',
                      sub_county: fc.args.sub_county as string || existing?.location.sub_county || ''
                  },
                  farm_details: {
                      size: fc.args.farm_size as number || existing?.farm_details?.size || 0,
                      unit: 'acres',
                      primary_crop: fc.args.primary_crop as string || existing?.farm_details?.primary_crop || '',
                      crop_variety: fc.args.crop_variety as string || existing?.farm_details?.crop_variety || '',
                      planting_status: fc.args.planting_status as any
                  },
                  kyc_details: kycDetails,
                  status: existing ? existing.status : 'New',
                  kyc_status: existing?.kyc_status || 'PENDING',
                  registered_at: existing?.registered_at || new Date().toISOString()
              };
              db.farmers.add(farmer); // add() handles update if phone exists
              result = { status: 'saved', farmer_id: farmer.id };
          }
          else if (fc.name === 'save_kyc_data') {
              const existing = db.farmers.getByPhone(fc.args.phone as string);
              if (existing) {
                  const kyc = {
                      id_number: fc.args.id_number as string,
                      age: fc.args.age as number,
                      beneficiary_name: fc.args.beneficiary_name as string,
                      beneficiary_phone: fc.args.beneficiary_phone as string,
                      beneficiary_relationship: fc.args.beneficiary_relationship as string || 'spouse'
                  };
                  db.farmers.update(existing.id, { kyc_details: kyc, status: 'Onboarding' });
                  result = { status: 'kyc_saved' };
              } else {
                  // Allow saving even if user not fully registered in DB yet (edge case in flow)
                  result = { status: 'kyc_noted_pending_profile' };
              }
          }
          else if (fc.name === 'create_insurance_quote') {
              const user = db.farmers.getByPhone(fc.args.phone as string);
              if (user) {
                  const policy: InsurancePolicy = {
                      id: 'POL-' + Date.now(),
                      farmer_id: user.id,
                      farmer_name: user.name,
                      status: 'PENDING_PAYMENT',
                      coverageAmount: fc.args.coverage_amount as number,
                      premium: fc.args.premium_amount as number,
                      quote_reference: 'LIM-' + Math.floor(10000 + Math.random() * 90000),
                      crop: user.farm_details?.primary_crop || 'Maize',
                      provider: fc.args.provider as string || 'SafariCover',
                      basisRiskScore: 85,
                      triggers: [],
                      payoutEstimation: 0,
                      claimsHistory: [],
                      created_at: new Date().toISOString()
                  };
                  db.policies.add(policy);
                  result = { status: 'created', quote_ref: policy.quote_reference };
              } else {
                  result = { status: 'created_temporary', quote_ref: 'LIM-TEMP-123' };
              }
          }
          else if (fc.name === 'report_risk') {
              const user = db.farmers.getByPhone(fc.args.phone as string);
              if (user) {
                  const risk: RiskAlert = {
                      id: 'RISK-' + Date.now(),
                      farmer_id: user.id,
                      farmer_name: user.name,
                      farmer_phone: user.phone,
                      location: user.location.sub_county + ', ' + user.location.county,
                      type: fc.args.type as any,
                      description: fc.args.description as string,
                      level: fc.args.level as any,
                      timestamp: new Date().toISOString()
                  };
                  db.risks.add(risk);
                  result = { status: 'risk_logged', risk_id: risk.id };
              }
          }
          else if (fc.name === 'trigger_stk_push') {
              if (this.onStkPush) {
                  this.onStkPush(fc.args.amount as number, fc.args.phone as string);
              }
              // Update Policy Status Simulation
              const user = db.farmers.getByPhone(fc.args.phone as string);
              if(user) {
                   const policy = db.policies.getAll().find(p => p.farmer_id === user.id && p.status === 'PENDING_PAYMENT');
                   if(policy) {
                       // Simulate backend update
                       setTimeout(() => {
                           db.policies.updateStatus(policy.quote_reference, 'ACTIVE');
                       }, 5000);
                   }
              }
              result = { status: 'pushed', message: 'STK push sent to user screen' };
          }
          else if (fc.name === 'log_call_summary') {
              if (this.currentCallId) {
                  db.calls.update(this.currentCallId, {
                      summary: fc.args.summary as string,
                      sentiment: fc.args.sentiment as any
                  });
              }
              result = { status: 'logged' };
          }
          else if (fc.name === 'log_interaction') {
              if (this.currentCallId) {
                  const currentCall = db.calls.getAll().find(c => c.id === this.currentCallId);
                  const logs = currentCall?.interaction_logs || [];
                  logs.push({
                      question: fc.args.question as string,
                      answer: fc.args.answer as string,
                      timestamp: new Date().toISOString()
                  });
                  db.calls.update(this.currentCallId, { interaction_logs: logs });
              }
              result = { status: 'logged_interaction' };
          }

          sessionPromise.then(session => {
              session.sendToolResponse({
                  functionResponses: {
                      id: fc.id,
                      name: fc.name,
                      response: { result }
                  }
              });
          });
      }
  }

  private finalizeCallStatus() {
      if (this.currentCallId) {
          db.calls.update(this.currentCallId, { status: 'COMPLETED' });
      }
  }

  async disconnect() {
      if (this.session) {
          this.session.then((s:any) => s.close());
      }
      if (this.stream) this.stream.getTracks().forEach(t => t.stop());
      if (this.processor) this.processor.disconnect();
      if (this.source) this.source.disconnect();
      
      if (this.audioContext && this.audioContext.state !== 'closed') {
          await this.audioContext.close();
      }
      if (this.inputContext && this.inputContext.state !== 'closed') {
          await this.inputContext.close();
      }
      this.finalizeCallStatus();
  }
}