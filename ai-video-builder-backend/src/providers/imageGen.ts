import OpenAI from 'openai';
import axios from 'axios';
import { config } from '../config';

const openai = new OpenAI({ apiKey: config.openaiApiKey });

type ImageSize =
  | '1024x1024'
  | '1792x1024'
  | '1024x1792';

const formatToSize: Record<string, ImageSize> = {
  '9:16': '1024x1792',
  '16:9': '1792x1024',
  '1:1': '1024x1024',
};

/**
 * Generates a scene keyframe image using DALL-E 3.
 * Returns the image as a Buffer.
 */
export async function generateSceneImage(
  imagePrompt: string,
  format: string
): Promise<Buffer> {
  const size = formatToSize[format] ?? '1024x1792';

  const response = await openai.images.generate({
    model: 'dall-e-3',
    prompt: imagePrompt,
    n: 1,
    size,
    quality: 'standard',
    response_format: 'url',
  });

  const imageUrl = (response.data as { url?: string }[])[0]?.url;
  if (!imageUrl) throw new Error('DALL-E returned no image URL');

  const imageResponse = await axios.get<ArrayBuffer>(imageUrl, {
    responseType: 'arraybuffer',
    timeout: 30_000,
  });

  if (!imageResponse.data) throw new Error('Empty image response from DALL-E URL');
  return Buffer.from(imageResponse.data);
}
