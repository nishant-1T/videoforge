# VideoForge AI — Technical Documentation

This folder contains comprehensive technical documentation for the VideoForge AI platform.

---

## Documents

| File | Description |
|---|---|
| [01_PROJECT_OVERVIEW.md](./01_PROJECT_OVERVIEW.md) | What the product is, user flow, business model |
| [02_TECH_STACK.md](./02_TECH_STACK.md) | All technologies, versions, and their purposes |
| [03_ARCHITECTURE.md](./03_ARCHITECTURE.md) | System architecture, request lifecycle, data flow |
| [04_DATABASE_SCHEMA.md](./04_DATABASE_SCHEMA.md) | All 11 DB tables with column definitions and relations |
| [05_API_REFERENCE.md](./05_API_REFERENCE.md) | All tRPC procedures and webhook endpoints |
| [06_FEATURES_IMPLEMENTED.md](./06_FEATURES_IMPLEMENTED.md) | Everything that is built and working |
| [07_PENDING_WORK.md](./07_PENDING_WORK.md) | Incomplete features, known issues, technical debt |
| [08_FUTURE_SCOPE.md](./08_FUTURE_SCOPE.md) | Phase 2/3/4 roadmap, growth opportunities |
| [09_ENVIRONMENT_SETUP.md](./09_ENVIRONMENT_SETUP.md) | All environment variables and setup guide |
| [10_VIDEO_PIPELINE_DEEP_DIVE.md](./10_VIDEO_PIPELINE_DEEP_DIVE.md) | Detailed pipeline flow from prompt to MP4 |
| [11_BILLING_SYSTEM.md](./11_BILLING_SYSTEM.md) | Stripe + Razorpay billing, credit system internals |

---

## Quick Summary

**VideoForge AI** is an AI-powered short-form video generation SaaS platform.

- **Stack:** Next.js 16 + tRPC + Drizzle ORM + Neon PostgreSQL + Clerk
- **AI:** Anthropic Claude + Replicate Flux + ElevenLabs + Sarvam AI
- **Rendering:** Remotion + AWS Lambda
- **Storage:** Cloudflare R2
- **Billing:** Stripe (USD) + Razorpay (INR)
- **Queue:** BullMQ + Upstash Redis

**Core flow:** User enters a prompt → AI generates script, images, and audio → Remotion renders final MP4 → User downloads from dashboard

**Current state:** Core pipeline fully operational. Phase 2 features (long-to-short, brand kit, email, social publishing) have DB scaffolding but need API and UI implementation.

---

*Generated: April 2026*
