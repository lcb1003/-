import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const getGameCommentary = async (status: 'WON' | 'LOST', level: number): Promise<string> => {
  if (!ai) {
    return status === 'WON' 
      ? "太棒了！你是羊群之王！" 
      : "哎呀，太难了。再试一次吧！";
  }

  try {
    const prompt = status === 'WON'
      ? `The player just beat level ${level} of a very hard tile-matching game (like Sheep A Sheep). Write a short, ecstatic, over-the-top congratulatory message in Chinese (Simplified). Max 15 words. Use emojis.`
      : `The player just failed level ${level} of a very hard tile-matching game. Write a short, witty, slightly roasting or sarcastic consolation message in Chinese (Simplified). Max 15 words. Use emojis.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    
    return response.text.trim();
  } catch (error) {
    console.error("AI Error", error);
    return status === 'WON' ? "你赢了！（AI在睡觉）" : "游戏结束！（AI在睡觉）";
  }
};