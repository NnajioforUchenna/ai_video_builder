// Load .env in local dev (no-op when already set by Cloud Functions runtime)
import 'dotenv/config';

export const config = {
  projectId: process.env.FIREBASE_PROJECT_ID ?? 'ai-video-muse',
  storageBucket:
    process.env.FIREBASE_STORAGE_BUCKET ?? 'ai-video-muse.firebasestorage.app',
  tasksLocation: process.env.TASKS_LOCATION ?? 'us-central1',
  tasksServiceAccount:
    process.env.TASKS_SERVICE_ACCOUNT ??
    'firebase-adminsdk-fbsvc@ai-video-muse.iam.gserviceaccount.com',
  functionsBaseUrl:
    process.env.FUNCTIONS_BASE_URL ??
    'https://us-central1-ai-video-muse.cloudfunctions.net',
  cloudTasksSecret: process.env.CLOUD_TASKS_SECRET ?? '',
  devFunctionsUrl: process.env.DEV_FUNCTIONS_URL ?? '',  // local dev bypass (not in .env, set manually)
  remotionCloudRunUrl: process.env.REMOTION_CLOUD_RUN_URL ?? '',
  remotionServeUrl: process.env.REMOTION_SERVE_URL ?? '',
  openaiApiKey: process.env.OPENAI_API_KEY ?? '',
  xaiApiKey: process.env.XAI_API_KEY ?? '',
  runwayApiKey: process.env.RUNWAY_API_KEY ?? '',
} as const;
