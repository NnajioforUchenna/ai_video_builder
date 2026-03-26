import OpenAI from 'openai';
import { config } from '../config';
import type { SceneData } from '../types';

const openai = new OpenAI({ apiKey: config.openaiApiKey });

interface ScriptToScenesInput {
  script: string;
  ctaText?: string;
  targetAudience?: string;
  visualStyle?: string;
  format: string;
  durationTargetSec: number;
}

/**
 * Uses GPT-4o to split an ad script into structured scene objects.
 */
export async function scriptToScenes(
  input: ScriptToScenesInput
): Promise<Omit<SceneData, 'status' | 'imageUrl' | 'videoUrl' | 'audioUrl' | 'captionSegments'>[]> {
  const maxScenes = Math.ceil(input.durationTargetSec / 5); // ~5s per scene

  const systemPrompt = `You are a video ad creative director.
Split a marketing script into ${maxScenes} or fewer scenes for a ${input.format} video ad.
Each scene should be 4-7 seconds long.

CRITICAL RULE: The "voiceover" fields across all scenes must contain the COMPLETE original script, split sequentially with NO words added, removed, or changed. Every single word of the script must appear in exactly one scene's voiceover. Do not paraphrase, summarise, or skip any part.

Return ONLY valid JSON — an object with a single "scenes" array containing the scene objects.`;

  const userPrompt = `Script: "${input.script}"
CTA: ${input.ctaText ?? 'none'}
Target audience: ${input.targetAudience ?? 'general'}
Visual style: ${input.visualStyle ?? 'modern professional'}
Output format: ${input.format}
Total duration target: ${input.durationTargetSec}s

Return a JSON object with a "scenes" array. Each object must contain:
- index (1-based integer)
- voiceover (the exact consecutive words from the script assigned to this scene — no modifications)
- onScreenText (short bold caption, 3-7 words, can be creative)
- imagePrompt (detailed visual prompt for image generation, 2-3 sentences, include the style: ${input.visualStyle ?? 'modern professional'})
- motionPrompt (short Runway motion instruction, e.g. "slow cinematic push in", "subtle zoom out", "gentle camera drift right")
- durationSec (integer 4-7)

Verify before responding: joining all voiceover fields in order must reproduce the original script exactly.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const raw = response.choices[0].message.content ?? '{"scenes":[]}';
  const parsed = JSON.parse(raw) as { scenes?: unknown[] } | unknown[];
  const scenes = Array.isArray(parsed)
    ? parsed
    : (parsed as { scenes?: unknown[] }).scenes ?? [];

  const result = (scenes as SceneData[]).map((s, i) => ({
    index: s.index ?? i + 1,
    voiceover: s.voiceover ?? '',
    onScreenText: s.onScreenText ?? '',
    imagePrompt: s.imagePrompt ?? '',
    motionPrompt: s.motionPrompt ?? 'slow cinematic push in',
    durationSec: s.durationSec ?? 5,
  }));

  // Warn if the model dropped any script content.
  const combined = result.map((s) => s.voiceover).join(' ').replace(/\s+/g, ' ').trim();
  const original = input.script.replace(/\s+/g, ' ').trim();
  if (combined !== original) {
    console.warn('[scriptToScenes] Voiceover mismatch — model may have altered the script.');
    console.warn('  Expected:', original);
    console.warn('  Got:     ', combined);
  }

  return result;
}
