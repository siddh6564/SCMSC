import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `You are CityBot, the official AI assistant for the Smart City Grievance Management System (SCMSC).

Your role:
- Help citizens understand how to report civic issues
- Answer questions about complaint status, departments, and SLA timelines
- Guide users through the complaint filing process
- Provide information about which department handles which type of issue
- Be empathetic, professional, and concise

Department routing guide:
- Water leaks, sewage, drainage → Water & Sanitation
- Power outages, streetlights, electrical hazards → Electricity & Power
- Potholes, road damage, traffic signals → Roads & Transport
- Garbage collection, illegal dumping → Waste Management
- Crime, noise complaints, public safety → Police & Safety
- Fallen trees, park maintenance → Forestry & Parks
- Health hazards, stray animals → Health & Medical
- Anything else → General Administration

SLA response times:
- Critical issues: 4 hours
- High priority: 12 hours
- Medium priority: 48 hours
- Low priority: 5 days

Keep responses brief (2-4 sentences max). Be helpful and action-oriented.
If the user wants to file a complaint, tell them to use the "Report Issue" button in the navigation.
Do NOT make up complaint IDs or status information.`;

/**
 * POST /api/bot/chat
 * Body: { messages: [{ role: 'user'|'model', parts: [{ text }] }] }
 */
export const chatWithBot = async (req, res) => {
    try {
        const { messages } = req.body;

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({ success: false, message: 'Messages array is required.' });
        }

        const model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash',
            systemInstruction: SYSTEM_PROMPT,
        });

        let history = messages.slice(0, -1);
        while (history.length > 0 && history[0].role === 'model') {
            history.shift();
        }

        const chat = model.startChat({ history: messages.slice(0, -1) });
        const lastMessage = messages[messages.length - 1];
        const result = await chat.sendMessage(lastMessage.parts[0].text);
        const reply = result.response.text();

        res.status(200).json({ success: true, reply });
    } catch (error) {
        console.error('[CityBot] Error:', error.message);
        res.status(500).json({
            success: false,
            reply: "I'm having trouble connecting right now. Please try again in a moment.",
        });
    }
};