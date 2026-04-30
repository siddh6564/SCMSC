import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

// ── CRITICAL FIX: Lazy init — don't create client at module load time ──
// ES modules hoist imports before dotenv.config() runs, so
// process.env.GEMINI_API_KEY is undefined when the module first loads.
// Using a getter function fixes this completely.
const getGenAI = () => new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SLA_HOURS = { Critical: 4, High: 12, Medium: 48, Low: 120 };

const DEPARTMENTS = [
  'Water & Sanitation', 'Electricity & Power', 'Roads & Transport',
  'Waste Management', 'Police & Safety', 'Forestry & Parks',
  'Health & Medical', 'General Administration',
];

// ── Helper: fetch image as base64 for Gemini vision ──────────
const fetchImageAsBase64 = async (url) => {
  const response = await fetch(url);
  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');
  const mimeType = response.headers.get('content-type') || 'image/jpeg';
  return { base64, mimeType };
};

// ── 1. Analyze complaint with Gemini ─────────────────────────
export const analyzeComplaint = async (description, imageUrl = null) => {
  console.log('[Gemini] API Key present:', !!process.env.GEMINI_API_KEY);
  console.log('[Gemini] Analyzing:', description?.slice(0, 60));

  try {
    const model = getGenAI().getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are a strict classification engine for a Smart City Grievance Management System.
Your ONLY job is to read a citizen complaint and output a JSON object. No explanations. No markdown. Raw JSON only.

━━━ DEPARTMENTS & THEIR SCOPE ━━━

${DEPARTMENTS.map(d => `• ${d}`).join('\n')}

Use this mapping to assign the correct department:
- Water Supply dept     → pipe burst, no water, water leakage, dirty water, water shortage, tanker
- Electricity dept      → power cut, streetlight, electric wire, transformer, meter issue, shock hazard
- Roads & Transport     → pothole, road damage, footpath, traffic signal, road cave-in, road marking, divider
- Sanitation & Waste    → garbage not collected, overflowing bin, open defecation, waste dump, smell/odor from waste
- Sewage & Drainage     → sewage overflow, blocked drain, open manhole, drain flooding, foul water on road
- Parks & Gardens       → broken bench, damaged playground, dead trees, park maintenance, garden lights
- Building & Safety     → building collapse, illegal construction, unsafe structure, demolition hazard
- Health dept           → dead animal, mosquito breeding, stagnant water (health risk), food contamination
- Police & Safety       → death threat, assault, harassment, crime, law & order
- Fire dept             → fire, gas leak, explosion risk
(If none match, pick the closest department from the list.)

━━━ SEVERITY RULES (pick ONE) ━━━
Critical  → Immediate threat to human life or safety RIGHT NOW
            Examples: burst main flooding road, live wire on street, building collapse, fire, gas leak, death threat
High      → Serious disruption affecting many people, needs fix within 24h
            Examples: entire area with no power/water, sewage flowing on street, road cave-in blocking traffic, flooding
Medium    → Inconvenience affecting multiple people, needs fix within a few days
            Examples: pothole, garbage not collected for days, single broken streetlight, water shortage in a building
Low       → Minor cosmetic or isolated issue, can be queued
            Examples: broken park bench, faded road marking, minor crack in footpath, noise from neighbor

━━━ RULES ━━━
1. Severity must match the ACTUAL impact described — do NOT default to Medium.
2. Department must match the complaint topic — do NOT default to the first department.
3. If the complaint mentions MULTIPLE issues, classify by the most severe one.
4. aiSummary must be one actionable sentence for a field officer (include location if mentioned).
5. aiConfidence: 0.9+ if complaint is clear, 0.6–0.89 if ambiguous, below 0.6 if very vague.
6. Detect the language of the complaint text for originalLanguage (en, hi, mr, gu, ta, etc.).


Citizen complaint: "${description}"

━━━ OUTPUT (raw JSON only, no other text) ━━━
{
  "department": "<exact department name from the list above>",
  "aiCategory": "<specific issue, e.g. 'Water Pipe Burst', 'Pothole', 'Sewage Overflow', 'Power Outage'>",
  "aiSeverity": "<Critical | High | Medium | Low>",
  "aiSummary": "<one actionable sentence for field officer>",
  "aiConfidence": <0.0 to 1.0>,
  "originalLanguage": "<ISO 639-1 code>"
}`;

    let result;
    if (imageUrl) {
      try {
        const { base64, mimeType } = await fetchImageAsBase64(imageUrl);
        result = await model.generateContent([prompt, { inlineData: { data: base64, mimeType } }]);
      } catch (imgErr) {
        console.warn('[Gemini] Image fetch failed, text-only fallback:', imgErr.message);
        result = await model.generateContent(prompt);
      }
    } else {
      result = await model.generateContent(prompt);
    }

    const raw = result.response.text().trim();
    console.log('[Gemini] Raw response:', raw.slice(0, 200));

    const clean = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
    const jsonMatch = clean.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in Gemini response');

    const parsed = JSON.parse(jsonMatch[0]);
    console.log('[Gemini] Parsed:', parsed);

    if (!DEPARTMENTS.includes(parsed.department)) parsed.department = 'General Administration';
    if (!['Critical', 'High', 'Medium', 'Low'].includes(parsed.aiSeverity)) parsed.aiSeverity = 'Medium';

    return parsed;
  } catch (error) {
    console.error('[Gemini] analyzeComplaint failed:', error.message);
    return {
      department: 'General Administration',
      aiCategory: 'Civic Issue',
      aiSeverity: 'Medium',
      aiSummary: description?.slice(0, 120) || 'No summary.',
      aiConfidence: 0,
      originalLanguage: 'en',
    };
  }
};

// ── 2. AI Proof Verification ──────────────────────────────────
// Compares:
//   - Original complaint description + photo
//   - Handler's proof photo + note + GPS location
// Returns: { verified: bool, confidence: 0-1, reason: string, action: 'resolve'|'reassign' }
export const verifyProof = async (complaint, proof) => {
  console.log('[Gemini] Verifying proof for complaint:', complaint._id);

  try {
    const model = getGenAI().getGenerativeModel({ model: 'gemini-2.5-flash' });

    // ── Location check ──────────────────────────────────────
    let locationVerified = false;
    let locationNote = 'No GPS data available for comparison.';
    const MAX_DISTANCE_KM = 0.5; // 500 meters tolerance

    if (complaint.location?.lat && proof.location?.lat) {
      const R = 6371; // Earth radius km
      const dLat = ((proof.location.lat - complaint.location.lat) * Math.PI) / 180;
      const dLng = ((proof.location.lng - complaint.location.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((complaint.location.lat * Math.PI) / 180) *
        Math.cos((proof.location.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
      const distanceKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

      locationVerified = distanceKm <= MAX_DISTANCE_KM;
      locationNote = locationVerified
        ? `Handler was ${Math.round(distanceKm * 1000)}m from complaint site (within ${MAX_DISTANCE_KM * 1000}m tolerance).`
        : `Handler was ${Math.round(distanceKm * 1000)}m from complaint site — too far (limit: ${MAX_DISTANCE_KM * 1000}m).`;
      console.log('[Gemini] Location check:', locationNote);
    } else if (!complaint.location?.lat) {
      // No complaint GPS — skip location check
      locationVerified = true;
      locationNote = 'No GPS on original complaint — location check skipped.';
    }

    // ── Build Gemini prompt ─────────────────────────────────
    const prompt = `You are an AI verification engine for a Smart City Grievance System.
A field officer has submitted proof of work for a civic complaint. Verify if the work was genuinely completed.

ORIGINAL COMPLAINT:
- Issue: ${complaint.aiCategory || 'Civic Issue'}
- Department: ${complaint.department}
- Description: "${complaint.description || complaint.address}"
- Severity: ${complaint.aiSeverity}
- Location: ${complaint.address}, ${complaint.city}

HANDLER'S PROOF:
- Work Note: "${proof.note}"
- Location Check: ${locationNote}
${proof.photoUrl ? '- Proof photo provided (see image below)' : '- No proof photo provided'}

INSTRUCTIONS:
1. If proof photo is provided, analyze it to verify the civic issue appears to be resolved
2. Check if the handler's work note matches the type of complaint
3. Consider the location check result
4. Be reasonable — field work photos may not be perfect

Respond ONLY with this JSON (no markdown, no explanation):
{
  "verified": <true or false>,
  "confidence": <number 0.0 to 1.0>,
  "reason": "<one clear sentence explaining your decision>",
  "action": "<'resolve' if verified, 'reassign' if not verified>"
}`;

    // Build content array — include both complaint image and proof image if available
    const contentParts = [prompt];

    if (proof.photoUrl) {
      try {
        const { base64, mimeType } = await fetchImageAsBase64(proof.photoUrl);
        contentParts.push({ inlineData: { data: base64, mimeType } });
      } catch (e) {
        console.warn('[Gemini] Could not fetch proof photo:', e.message);
      }
    }

    // Also include original complaint image for comparison if available
    if (complaint.imageUrl && proof.photoUrl) {
      try {
        const { base64, mimeType } = await fetchImageAsBase64(complaint.imageUrl);
        contentParts.push({ inlineData: { data: base64, mimeType } });
      } catch (e) {
        console.warn('[Gemini] Could not fetch complaint photo:', e.message);
      }
    }

    const result = await model.generateContent(contentParts);
    const raw = result.response.text().trim();
    console.log('[Gemini] Proof verification response:', raw.slice(0, 300));

    const clean = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
    const jsonMatch = clean.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in verification response');

    const parsed = JSON.parse(jsonMatch[0]);

    // Override action based on location if location failed badly
    if (!locationVerified && complaint.location?.lat && proof.location?.lat) {
      parsed.verified = false;
      parsed.action = 'reassign';
      parsed.reason = `${locationNote} ${parsed.reason}`;
      parsed.confidence = Math.min(parsed.confidence, 0.3);
    }

    console.log('[Gemini] Verification result:', parsed);
    return parsed;

  } catch (error) {
    console.error('[Gemini] verifyProof failed:', error.message);
    // On AI failure — don't auto-resolve, keep as Proof Submitted for manual review
    return {
      verified: null,
      confidence: 0,
      reason: 'AI verification failed — requires manual admin review.',
      action: 'manual',
    };
  }
};

// ── 3. AI auto-assign best handler ───────────────────────────
export const autoAssignHandler = async (department, city = '') => {
  try {
    const { default: Handler } = await import('../models/Handler.js');
    const query = { department, isApproved: true, isActive: true };

    if (city) {
      const cityHandlers = await Handler.find({ ...query, city: new RegExp(city, 'i') })
        .sort({ activeComplaints: 1 }).limit(1);
      if (cityHandlers.length > 0) {
        console.log(`[AI Assign] Matched handler in city "${city}":`, cityHandlers[0].name);
        return cityHandlers[0];
      }
    }

    const handlers = await Handler.find(query).sort({ activeComplaints: 1 }).limit(1);
    if (handlers.length > 0) {
      console.log(`[AI Assign] Assigned handler:`, handlers[0].name);
      return handlers[0];
    }

    console.warn(`[AI Assign] No handler found for dept: ${department}`);
    return null;
  } catch (err) {
    console.error('[AI Assign] Error:', err.message);
    return null;
  }
};

// ── 4. SLA deadline ───────────────────────────────────────────
export const calculateSLADeadline = (severity) => {
  const hours = SLA_HOURS[severity] || 48;
  const deadline = new Date();
  deadline.setHours(deadline.getHours() + hours);
  return deadline;
};