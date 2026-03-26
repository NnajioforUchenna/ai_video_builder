#!/usr/bin/env node
/**
 * Local development server for pipeline functions.
 * Replaces the Firebase emulator — no setup required.
 * Connects directly to real Firebase (Firestore, Storage) using the service account in .env.
 *
 * Usage:  node scripts/dev-server.js
 * Default port: 5001  (override with PORT=xxxx)
 */
require('dotenv/config');
// Load local overrides (.env.local is not deployed — safe for DEV_FUNCTIONS_URL etc.)
require('dotenv').config({ path: '.env.local', override: true });

const express = require('express');

// ─── load compiled functions ───────────────────────────────────────────────
// Must happen AFTER dotenv so all env vars are set before admin SDK initialises.
const {
  generateScenes,
  generateImage,
  generateSceneVideo,
  generateVoiceover,
  generateCaptions,
  renderVideo,
} = require('../lib/index.js');

const app = express();
app.use(express.json({ limit: '10mb' }));

const PROJECT = process.env.FIREBASE_PROJECT_ID ?? 'ai-video-muse';
const REGION  = 'us-central1';

// ─── helper: wrap a firebase-functions v2 handler as an Express route ──────
function mount(name, handler) {
  const path = `/${PROJECT}/${REGION}/${name}`;
  app.post(path, (req, res) => {
    console.log(`[${new Date().toISOString()}] → ${name}`);
    handler(req, res);
  });
  console.log(`  Mounted  POST ${path}`);
}

mount('generateScenes',    generateScenes);
mount('generateImage',     generateImage);
mount('generateSceneVideo',generateSceneVideo);
mount('generateVoiceover', generateVoiceover);
mount('generateCaptions',  generateCaptions);
mount('renderVideo',       renderVideo);

// ─── health check ──────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ ok: true, functions: 6 }));

const PORT = Number(process.env.PORT ?? 5001);
app.listen(PORT, () => {
  console.log(`\n🚀  Dev server running on http://localhost:${PORT}`);
  console.log(`    Project : ${PROJECT}`);
  console.log(`    Region  : ${REGION}`);
  console.log(`    Firebase: real (${process.env.ADMIN_CLIENT_EMAIL ? 'service account ✓' : 'no credentials — set ADMIN_CLIENT_EMAIL/ADMIN_PRIVATE_KEY'})`);
  console.log('\n    Run tests with:  npm run test:pipeline\n');
});
