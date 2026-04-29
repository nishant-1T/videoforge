# VideoForge AI — Project Overview

## What Is VideoForge AI?

VideoForge AI is a full-stack SaaS platform that automates short-form video creation using artificial intelligence. Users provide a text prompt and the platform generates a complete, publication-ready video — including script, narration, images, background music, captions, and final rendering.

## Core Value Proposition

- Enter a text prompt → receive a finished, shareable video
- 10+ pre-built visual templates (YouTube Shorts, Reels, etc.)
- Multi-language support (English + 10 Indian regional languages)
- Credit-based consumption model with Stripe (USD) and Razorpay (INR) billing
- Serverless, horizontally scalable rendering via AWS Lambda + Remotion

---

## High-Level User Flow

```
User enters prompt
       │
       ▼
  Select template, aspect ratio, voice, language
       │
       ▼
  AI generates structured script (Claude)
       │
       ▼
  User reviews / refines script
       │
       ▼
  Background job enqueued (BullMQ)
       │
       ├── Generate scene images in parallel (Replicate Flux)
       └── Generate TTS audio per scene (ElevenLabs / Sarvam)
                           │
                           ▼
                  Select background music
                           │
                           ▼
             AI generates Remotion animation code (Claude)
                           │
                           ▼
               Render on AWS Lambda (Remotion Lambda)
                           │
                           ▼
            Upload final MP4 to Cloudflare R2
                           │
                           ▼
              Video URL delivered to user dashboard
```

---

## Target Users

| Segment | Use Case |
|---|---|
| Content creators | Automated YouTube Shorts / Reels at scale |
| Digital marketers | Product demos, promotional videos |
| Educators | Explainer and tutorial content |
| Small businesses | Brand & marketing content without video editing skills |
| Indian market | Regional language video content |

---

## Platform Capabilities

| Capability | Status |
|---|---|
| Prompt → full video | Implemented |
| 10+ visual templates | Implemented |
| English TTS (ElevenLabs) | Implemented |
| 10 Indian language TTS (Sarvam) | Implemented |
| AI scene image generation (Flux) | Implemented |
| Karaoke word-level captions | Implemented |
| Background music with volume ducking | Implemented |
| Credit-based billing | Implemented |
| Stripe payments (USD) | Implemented |
| Razorpay payments (INR) | Implemented |
| User authentication (Clerk) | Implemented |
| Cloud file storage (R2) | Implemented |
| Long-to-short video clipping | Scaffolded (DB only) |
| Brand kit customization | Scaffolded (DB only) |
| Direct social publishing | Not started |
| Batch generation | Not started |
| REST API for developers | Not started |

---

## Business Model

- **Free Plan**: 30 starter credits, limited templates, watermark
- **Starter ($4.99/mo / ₹349/mo)**: 100 credits/month, up to 3-min videos
- **Pro ($14.99/mo / ₹999/mo)**: 500 credits/month, brand kit, voice cloning
- **Business ($49.99/mo / ₹3,499/mo)**: 2,000 credits/month, API access, team seats

Credit top-ups available separately (e.g., $5 for 50 credits, $99 for 2,500 credits).
