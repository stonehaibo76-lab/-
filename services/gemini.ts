import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface AIEnrichedWord {
  definition: string;
  translation: string;
  phonetic: string;
  mnemonics: string;
  exampleSentence: string;
  exampleTranslation: string;
  synonyms: string[];
  tags: string[];
}

export const enrichWordWithAI = async (term: string): Promise<AIEnrichedWord> => {
  const modelId = 'gemini-2.5-flash';

  const response = await ai.models.generateContent({
    model: modelId,
    contents: `Provide detailed vocabulary information for the word or phrase: "${term}". 
    The target audience is a Chinese speaker learning English.
    Provide the English definition, Chinese translation, phonetic transcription (IPA), a creative mnemonic (memory aid) in Chinese to help remember the word, an example sentence in English, its Chinese translation, a few synonyms, and relevant category tags (e.g., Business, TOEFL, Daily).`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          definition: { type: Type.STRING, description: "Simple English definition" },
          translation: { type: Type.STRING, description: "Chinese translation" },
          phonetic: { type: Type.STRING, description: "IPA Phonetic transcription" },
          mnemonics: { type: Type.STRING, description: "A creative memory aid or mnemonic in Chinese" },
          exampleSentence: { type: Type.STRING, description: "A clear example sentence containing the word" },
          exampleTranslation: { type: Type.STRING, description: "Chinese translation of the example sentence" },
          synonyms: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Up to 3 synonyms" },
          tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Relevant tags (e.g. Verb, Noun, TOEFL)" }
        },
        required: ["definition", "translation", "mnemonics", "exampleSentence", "exampleTranslation", "tags"]
      }
    }
  });

  if (response.text) {
    return JSON.parse(response.text) as AIEnrichedWord;
  }
  
  throw new Error("Failed to generate word details");
};