import OpenAI from 'openai';
import { config } from '../config';

const openai = new OpenAI({ apiKey: config.openaiApiKey });

/**
 * Generates voiceover audio for the given text using OpenAI TTS.
 * Returns audio as a Buffer (MP3).
 */
export async function generateVoiceoverAudio(text: string): Promise<Buffer> {
  const response = await openai.audio.speech.create({
    model: 'tts-1',
    voice: 'nova',
    input: text,
    response_format: 'mp3',
  });

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Estimates audio duration in seconds based on word count.
 * OpenAI TTS speaks at roughly 150 words per minute.
 */
export function estimateAudioDuration(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.ceil((words / 150) * 60);
}
