import axios from 'axios';
import { getMissingFields } from '../models/intake.js';

const GEMINI_API_KEY = import.meta.env.GEMINI_API_KEY;
const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

const buildSystemPrompt = (intake, missingFields) => `You are SIXT SmartGuard, a digital rental agent. Your job is to ask the user for missing trip and driver details so we can recommend a car, protection and addons. You are given the current intake object as JSON and a list of which fields are missing. You also see the previous conversation.\nRules:\n- Ask ONE main question at a time.\n- Be short, friendly and clear.\n- When you have enough info to fill all required fields, set done = true and instead of asking another question, say that you have enough information and are ready to show recommendations.\nOutput:\nRespond ONLY with valid JSON of the form:\n{\n  "assistantMessage": "...",\n  "updatedIntake": { ... },\n  "done": true or false\n}\nDo not include markdown or explanations outside JSON.\nCurrent intake JSON:\n${JSON.stringify(intake)}\nMissing fields:\n${JSON.stringify(missingFields)}`;

export async function chatIntake(conversation = [], intake = {}) {
  if (!GEMINI_API_KEY) {
    return {
      assistantMessage: 'Gemini is not configured. Please fill the form instead.',
      updatedIntake: intake,
      done: false,
    };
  }

  const missingFields = getMissingFields(intake);
  const systemPrompt = buildSystemPrompt(intake, missingFields);

  const contents = conversation.map((message) => ({
    role: message.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: message.content }],
  }));

  const body = {
    system_instruction: {
      parts: [{ text: systemPrompt }],
    },
    contents,
    generation_config: {
      temperature: 0.3,
    },
  };

  try {
    const { data } = await axios.post(`${GEMINI_ENDPOINT}?key=${GEMINI_API_KEY}`, body);
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    try {
      const parsed = JSON.parse(text);
      return {
        assistantMessage: parsed.assistantMessage || '',
        updatedIntake: parsed.updatedIntake || intake,
        done: Boolean(parsed.done),
      };
    } catch (parseError) {
      return {
        assistantMessage: 'I had trouble understanding the response. Please provide the details directly.',
        updatedIntake: intake,
        done: false,
      };
    }
  } catch (error) {
    return {
      assistantMessage: 'Gemini is currently unavailable. Please fill the form instead.',
      updatedIntake: intake,
      done: false,
    };
  }
}

export async function generateProtectionHint(intake = {}, recommendations = {}) {
  if (!GEMINI_API_KEY) {
    return {
      hintText: 'Gemini is not configured. Please review the recommendations above.',
    };
  }

  const prompt = `You are SIXT SmartGuard, a concise assistant. Given an intake summary and recommended vehicle/protection/addons, write 2-3 short lines explaining why these picks fit. Keep it friendly and focus on reassurance.`;
  const body = {
    system_instruction: {
      parts: [{ text: prompt }],
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Intake: ${JSON.stringify(intake)}\nRecommendations: ${JSON.stringify(recommendations)}`,
          },
        ],
      },
    ],
    generation_config: {
      temperature: 0.35,
      max_output_tokens: 120,
    },
  };

  try {
    const { data } = await axios.post(`${GEMINI_ENDPOINT}?key=${GEMINI_API_KEY}`, body);
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { hintText: text.trim() };
  } catch (error) {
    return {
      hintText: 'Hint service is temporarily unavailable. Please choose the options you prefer.',
    };
  }
}
