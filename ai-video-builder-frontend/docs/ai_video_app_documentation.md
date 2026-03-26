# AI Ad Video Generator — Product & Technical Documentation

## 1. Overview

This application turns a business marketing idea or ad script into a finished short-form video ad automatically.

A user pastes ad copy into the app, selects a format such as 9:16, uploads optional brand assets, and starts a generation job. The system then:

1. Breaks the ad into scenes
2. Creates image prompts for each scene
3. Generates one key image per scene
4. Converts each image into a short motion clip using an image-to-video model
5. Generates voiceover audio
6. Builds captions and overlays
7. Assembles the final video in Remotion
8. Stores outputs and makes the final asset available for preview and download

This product is designed for marketing agencies, internal growth teams, and businesses that want to create ad creatives faster.

---

## 2. Goals

### Business goals
- Let users create video ads from plain text
- Reduce manual editing work
- Produce platform-ready vertical videos quickly
- Support repeatable brand-consistent ad generation

### Technical goals
- Use Firebase because the team has deep experience with it
- Keep the app serverless where practical
- Separate UI work from long-running generation jobs
- Keep the system modular so AI providers can be swapped later
- Support data-driven video rendering with Remotion

---

## 3. Recommended Tech Stack

### Frontend
- Next.js
- TypeScript
- Tailwind CSS
- Firebase Web SDK
- React Query or Zustand for UI state

### Backend / orchestration
- Firebase Authentication
- Cloud Firestore
- Cloud Storage for Firebase
- Cloud Functions for Firebase
- Cloud Tasks for long-running and queued jobs

### AI/media layer
- LLM provider for script-to-scene conversion and prompt generation
- Image generation model for scene keyframes
- Runway API for image-to-video generation
- TTS provider for voiceover audio
- Optional transcription/alignment provider for subtitles

### Video rendering
- Remotion
- `@remotion/renderer` in a worker/runtime environment

### Deployment
- Vercel for the Next.js frontend
- Google Cloud Run for Remotion render workers
- Firebase project for auth, Firestore, storage, functions, and task orchestration

---

## 4. Why Firebase Instead of Supabase

Firebase is a strong fit for this application because it already matches the team’s skill set and gives a tightly integrated stack for auth, file storage, Firestore, serverless functions, and asynchronous task orchestration.

Use Firebase for:
- User accounts and session management
- Project metadata and generation job state
- Storage of generated assets and uploads
- Event-driven orchestration and queue dispatch
- Real-time job status updates to the UI

---

## 5. High-Level Architecture

## User flow
1. User signs in
2. User creates a project
3. User pastes ad copy and uploads optional logo/brand kit
4. User starts generation
5. Backend creates a generation job
6. Worker pipeline generates scenes and media assets
7. Render worker composes final video in Remotion
8. Final MP4 and preview assets are stored
9. UI updates project status and exposes preview/download links

## Core services
- **Next.js app**: dashboard, project editor, preview, billing, download
- **Firebase Auth**: sign-in and user identity
- **Firestore**: projects, scenes, jobs, render states, billing metadata
- **Firebase Storage**: uploaded logos, generated images, clips, audio, final videos
- **Cloud Functions**: API endpoints, triggers, orchestration logic
- **Cloud Tasks**: queues for image generation, video generation, TTS, and rendering
- **Cloud Run worker**: Remotion render service and heavier media tasks

---

## 6. Main Product Features

### User features
- Sign up / sign in
- Create a video project
- Paste ad script or product offer
- Choose aspect ratio: 9:16, 16:9, 1:1
- Upload logo, colors, fonts, product images, brand references
- Review auto-generated scenes
- Regenerate individual scenes
- Preview finished video
- Download MP4

### Admin / system features
- Track generation jobs
- Retry failed tasks
- Limit usage by plan
- Monitor render times and provider costs
- Moderate prompt content if needed

---

## 7. Functional Requirements

### Input
The app should accept:
- raw ad copy
- CTA text
- business type / target audience
- visual style preferences
- brand assets
- preferred duration
- output format

### Processing
The system should:
- split script into scenes
- generate structured scene data
- create prompts per scene
- generate scene images
- generate motion clips from images
- generate voiceover audio
- calculate scene durations
- generate subtitles/captions
- render final video

### Output
The app should return:
- project record
- job status updates
- scene previews
- final video URL
- downloadable MP4
- optional subtitle file and thumbnail

---

## 8. Non-Functional Requirements

- Support asynchronous job execution
- Survive partial job failures and retries
- Keep the UI responsive while generation runs
- Make assets easy to retrieve and re-render
- Support provider swaps for image/video/TTS services
- Maintain per-user access control
- Keep logs for debugging and cost tracking

---

## 9. Firebase Data Model

## Collection: `users`
```json
{
  "displayName": "Uchenna Nnajiofor",
  "email": "user@example.com",
  "plan": "pro",
  "createdAt": "timestamp",
  "creditsRemaining": 120,
  "brandProfileId": "brand_123"
}
```

## Collection: `projects`
```json
{
  "userId": "uid_123",
  "title": "AI Consultation Ad",
  "status": "processing",
  "script": "Do you own a business and keep hearing AI...",
  "format": "9:16",
  "durationTargetSec": 30,
  "brandProfileId": "brand_123",
  "createdAt": "timestamp",
  "updatedAt": "timestamp",
  "finalVideoUrl": null,
  "thumbnailUrl": null,
  "currentJobId": "job_123"
}
```

## Subcollection: `projects/{projectId}/scenes`
```json
{
  "index": 1,
  "voiceover": "Do you own a business and keep hearing AI...",
  "onScreenText": "Still hearing about AI?",
  "imagePrompt": "A business owner in a modern office...",
  "motionPrompt": "Slow cinematic push in...",
  "durationSec": 5,
  "status": "video_generated",
  "imageUrl": "gs://bucket/.../scene1.png",
  "videoUrl": "gs://bucket/.../scene1.mp4",
  "audioUrl": "gs://bucket/.../scene1.wav",
  "captionSegments": []
}
```

## Collection: `jobs`
```json
{
  "projectId": "project_123",
  "userId": "uid_123",
  "type": "full_generation",
  "status": "running",
  "stage": "image_to_video",
  "progress": 62,
  "error": null,
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

## Collection: `brandProfiles`
```json
{
  "userId": "uid_123",
  "name": "OKOMOKO Brand Kit",
  "primaryColors": ["#000000", "#C9A227"],
  "fontPreference": "Inter",
  "tone": "luxury cinematic premium",
  "logoUrl": "gs://bucket/.../logo.png"
}
```

## Collection: `providerTasks`
```json
{
  "projectId": "project_123",
  "sceneId": "scene_1",
  "provider": "runway",
  "providerTaskId": "task_abc",
  "type": "image_to_video",
  "status": "running",
  "requestPayload": {},
  "responsePayload": {},
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

---

## 10. Storage Layout

Use Firebase Storage paths like:

```text
/users/{uid}/projects/{projectId}/input/script.txt
/users/{uid}/projects/{projectId}/brand/logo.png
/users/{uid}/projects/{projectId}/images/scene-01.png
/users/{uid}/projects/{projectId}/videos/scene-01.mp4
/users/{uid}/projects/{projectId}/audio/scene-01.wav
/users/{uid}/projects/{projectId}/captions/scene-01.json
/users/{uid}/projects/{projectId}/renders/final.mp4
/users/{uid}/projects/{projectId}/renders/thumbnail.jpg
```

This keeps all assets grouped under a project and simplifies deletion, auditing, and re-renders.

---

## 11. End-to-End Processing Pipeline

## Stage 1: Create project
Frontend calls an HTTPS endpoint or Next.js API route backed by Firebase Admin SDK.

Action:
- create project document
- create job document
- enqueue `generateScenes` task

## Stage 2: Generate scene plan
The worker:
- reads project script
- asks the LLM to split into scenes
- writes scene docs into Firestore
- enqueues image generation tasks for each scene

## Stage 3: Generate scene images
For each scene:
- create a consistent image prompt
- call image generation provider
- save image in Firebase Storage
- update scene status
- enqueue image-to-video task

## Stage 4: Generate motion clips
For each scene:
- upload image if provider requires it
- call Runway image-to-video
- poll task completion
- store scene video URL
- enqueue TTS task

## Stage 5: Generate voiceover
For each scene:
- send voiceover text to TTS
- store audio file
- measure audio duration
- update `durationSec`
- enqueue caption generation if enabled

## Stage 6: Prepare render manifest
When all scene assets exist:
- build one JSON render manifest
- store manifest in Storage or Firestore
- enqueue Remotion render task

## Stage 7: Render final video
Render worker:
- downloads manifest and assets
- calls Remotion composition with input props
- renders MP4
- uploads final video and thumbnail
- updates project status to `completed`

---

## 12. Queue and Job Design

Use Cloud Tasks to isolate long-running work.

Recommended task queues:
- `generate-scenes`
- `generate-image`
- `generate-scene-video`
- `generate-voiceover`
- `generate-captions`
- `render-video`
- `cleanup-assets`

Each task should:
- be idempotent
- validate current project/scene status
- write progress back to Firestore
- safely retry on transient failures

---

## 13. Why Use Cloud Run for Rendering

Remotion video rendering is heavier than typical request/response functions. It is better placed in Cloud Run, where you can control memory, CPU, and runtime behavior more easily than a small HTTP function.

Use Cloud Run for:
- Remotion rendering
- ffmpeg-heavy work
- audio/video normalization
- thumbnail extraction
- concatenation or post-processing

Use Cloud Functions for:
- lightweight orchestration
- task enqueueing
- webhook handling
- Firestore triggers

---

## 14. Remotion Design

## Remotion responsibilities
Remotion should handle:
- sequencing scenes
- timing
- transitions
- captions
- logo overlays
- CTA screen
- background music
- final MP4 export

## Remotion should not handle
Remotion should not generate the media itself. Media generation should happen upstream.

## Composition model
Use one JSON manifest like:

```json
{
  "projectId": "project_123",
  "fps": 30,
  "width": 1080,
  "height": 1920,
  "musicUrl": "gs://bucket/.../music.mp3",
  "logoUrl": "gs://bucket/.../logo.png",
  "scenes": [
    {
      "id": "scene1",
      "videoUrl": "https://.../scene1.mp4",
      "audioUrl": "https://.../scene1.wav",
      "onScreenText": "Still hearing about AI?",
      "durationSec": 5
    }
  ]
}
```

Remotion reads this manifest as input props and renders the final video composition.

---

## 15. API Design

### `POST /api/projects`
Create project

Request:
```json
{
  "title": "AI Consultation Ad",
  "script": "Do you own a business and keep hearing AI...",
  "format": "9:16",
  "durationTargetSec": 30,
  "brandProfileId": "brand_123"
}
```

Response:
```json
{
  "projectId": "project_123",
  "jobId": "job_123",
  "status": "queued"
}
```

### `POST /api/projects/{projectId}/start`
Start full generation pipeline

### `GET /api/projects/{projectId}`
Return project metadata, scene list, and current job status

### `POST /api/projects/{projectId}/scenes/{sceneId}/regenerate-image`
Regenerate only one scene image

### `POST /api/projects/{projectId}/scenes/{sceneId}/regenerate-video`
Regenerate only one scene motion clip

### `POST /api/projects/{projectId}/render`
Trigger final render from existing scene assets

### `GET /api/projects/{projectId}/download`
Return final asset URL if complete

---

## 16. Suggested Firestore Security Model

- Users can only read and write their own projects
- Scene subcollections inherit project ownership checks
- Generated asset metadata can only be read by project owner
- Administrative collections such as provider task logs should be server-only
- Storage rules should restrict project assets to the owning user

Server-side operations should use Firebase Admin SDK.

---

## 17. Error Handling Strategy

Common failure points:
- provider API timeouts
- low-quality generated media
- render failures
- invalid brand assets
- audio generation mismatch

Recommended handling:
- use explicit job stages in Firestore
- store structured error objects
- allow per-scene retries instead of restarting the whole project
- mark failed scenes and expose regenerate actions in the UI
- keep provider task IDs for debugging

Example error object:
```json
{
  "code": "RUNWAY_TIMEOUT",
  "message": "Scene video generation timed out",
  "retryable": true,
  "providerTaskId": "task_abc"
}
```

---

## 18. Cost Control Strategy

Cost can rise quickly because image generation, video generation, TTS, and rendering all consume paid resources.

Recommended controls:
- credit-based usage model per user
- limit scene count for low-tier plans
- cap output duration
- reuse generated assets when re-rendering only text overlays
- cache brand assets and manifests
- let users regenerate single scenes instead of whole videos

---

## 19. Observability

Track:
- job creation count
- scene generation success/failure rate
- average provider latency
- render duration
- per-project cost estimate
- queue backlog

Recommended tools:
- Firebase / Google Cloud logs
- Cloud Monitoring dashboards
- Sentry for app and worker error tracking

---

## 20. Local Development Setup

### Local services
- Next.js local dev server
- Firebase Emulator Suite
- local mock provider adapters where possible
- optional local Remotion preview

### What to emulate
- Auth
- Firestore
- Functions
- Storage
- task queues where supported by emulator tooling

### Developer workflow
1. Start Firebase Emulator Suite
2. Start Next.js app
3. Run worker adapters in local mode
4. Preview Remotion composition using mock scene JSON

---

## 21. Suggested Monorepo Structure

```text
apps/
  web/                 # Next.js dashboard
  render-worker/       # Cloud Run Remotion renderer

packages/
  shared-types/        # shared TS types
  firebase/            # admin/client wrappers
  ai-providers/        # llm, image, runway, tts adapters
  orchestration/       # job state machine and task enqueuing
  remotion-project/    # compositions and video templates
  utils/               # logging, ffmpeg helpers, storage helpers
```

---

## 22. Shared Type Examples

```ts
export type ProjectStatus =
  | 'draft'
  | 'queued'
  | 'processing'
  | 'rendering'
  | 'completed'
  | 'failed';

export type SceneStatus =
  | 'created'
  | 'image_generated'
  | 'video_generated'
  | 'audio_generated'
  | 'ready'
  | 'failed';
```

---

## 23. Example Job Lifecycle

### Project lifecycle
- `draft`
- `queued`
- `processing`
- `rendering`
- `completed`
- `failed`

### Scene lifecycle
- `created`
- `image_generating`
- `image_generated`
- `video_generating`
- `video_generated`
- `audio_generating`
- `audio_generated`
- `caption_generated`
- `ready`
- `failed`

---

## 24. MVP Scope

### In scope for MVP
- email/password or Google sign-in
- one project template
- one visual style profile
- 6 to 8 scenes max
- 9:16 output first
- one image per scene
- one motion clip per scene
- one final Remotion template
- one-click download

### Out of scope for MVP
- collaborative editing
- advanced timeline editing
- multi-language dubbing
- live avatar scenes
- automatic A/B variant generation
- in-browser full custom editor

---

## 25. Future Enhancements

- multiple Remotion templates
- A/B ad variant generation
- user-editable scene timing
- multi-voice narration
- multilingual video generation
- performance analytics tied to ad campaign results
- CRM integrations for publishing and tracking
- reusable brand style memory

---

## 26. Recommended Build Phases

### Phase 1: Foundations
- Firebase Auth
- Firestore models
- Storage integration
- project creation UI
- basic job tracking

### Phase 2: AI pipeline
- scene generation
- image generation
- image-to-video generation
- TTS integration

### Phase 3: Remotion rendering
- build first composition
- manifest generation
- Cloud Run renderer
- final MP4 upload and download

### Phase 4: Reliability and polish
- retries
- scene regeneration
- usage limits
- monitoring and alerts

### Phase 5: Growth features
- brand kits
- multiple templates
- team accounts
- billing and subscriptions

---

## 27. Final Recommendation

The best architecture for this app, given the team’s Firebase experience, is:

- **Next.js + TypeScript** for the product UI
- **Firebase Auth + Firestore + Storage + Functions** for product backend and orchestration
- **Cloud Tasks** for async pipeline steps
- **Cloud Run** for Remotion rendering and heavier media work
- **Runway API** for image-to-video generation
- **LLM + image model + TTS provider** for scene planning and media generation
- **Remotion** for final video assembly

This gives you a clean separation between product logic, async AI workflows, and final rendering.

---

## 28. One-Sentence Product Positioning

An AI-powered ad creation platform that turns raw business marketing copy into polished short-form video ads using automated scene generation, media synthesis, voiceover, and Remotion-based rendering.

