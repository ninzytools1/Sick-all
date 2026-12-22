import { GoogleGenAI } from '@google/genai';

async function translateViaFreeMyMemory(text: string): Promise<string | null> {
  const snippet = text.slice(0, 480).trim();
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(snippet)}&langpair=en|id`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };
    const translated = data.responseData?.translatedText?.trim();
    if (data.responseStatus === 200 && translated) {
      return translated;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function translateMedicalTextToIndonesian(text: string): Promise<{
  translatedText: string;
  provider: 'gemini' | 'mymemory_gratis' | 'offline_fallback';
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Anda adalah penerjemah terminologi medis WHO ICD-11 dan informasi farmasi ke Bahasa Indonesia yang akurat, singkat, jelas bagi masyarakat awam namun tetap tepat secara klinis. Hanya berikan hasil terjemahan langsung tanpa kata pengantar.',
        input: `Terjemahkan ringkasan medis berikut ke Bahasa Indonesia yang natural dan akurat:\n\n${text.slice(0, 2000)}`,
        store: false,
      });

      if (interaction.output_text?.trim()) {
        return {
          translatedText: interaction.output_text.trim(),
          provider: 'gemini',
        };
      }
    } catch {
      // Fallback to free keyless translator below
    }
  }

  const freeTranslated = await translateViaFreeMyMemory(text);
  if (freeTranslated) {
    return {
      translatedText: freeTranslated,
      provider: 'mymemory_gratis',
    };
  }

  return {
    translatedText: text,
    provider: 'offline_fallback',
  };
}
