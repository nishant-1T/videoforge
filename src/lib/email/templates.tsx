import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";

// ─── Shared styles ────────────────────────────────────────────────────────────
const main   = { backgroundColor: "#f6f9fc", fontFamily: "'Inter', 'Segoe UI', sans-serif" };
const card   = { backgroundColor: "#ffffff", borderRadius: "12px", padding: "40px 48px", margin: "24px auto", maxWidth: "560px" };
const h1     = { fontSize: "24px", fontWeight: "700", color: "#111827", margin: "0 0 12px" };
const body   = { fontSize: "15px", lineHeight: "1.6", color: "#374151", margin: "0 0 16px" };
const small  = { fontSize: "13px", color: "#6b7280", margin: "0 0 8px" };
const btn    = { backgroundColor: "#7C3AED", borderRadius: "8px", color: "#fff", display: "block", fontSize: "15px", fontWeight: "600", padding: "12px 24px", textDecoration: "none", textAlign: "center" as const };
const footer = { fontSize: "12px", color: "#9ca3af", margin: "24px 0 0", textAlign: "center" as const };

// ─── Welcome Email ────────────────────────────────────────────────────────────
export function WelcomeEmail({ firstName }: { firstName: string }) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to VideoForge AI — your first video awaits</Preview>
      <Body style={main}>
        <Container style={card}>
          <Heading style={h1}>Welcome to VideoForge AI, {firstName}! ⚡</Heading>
          <Text style={body}>
            You now have <strong>30 free credits</strong> — enough to generate 3 full videos.
            Turn any idea into a viral short-form video in seconds.
          </Text>
          <Text style={body}>Here's what you can do:</Text>
          <Text style={{ ...body, paddingLeft: "16px" }}>
            ✅ Generate AI scripts in seconds<br />
            ✅ Voice narration in Hindi, Tamil, Telugu & more<br />
            ✅ 10+ animated video templates<br />
            ✅ MP4 export ready for YouTube Shorts & Reels
          </Text>
          <Section style={{ margin: "24px 0" }}>
            <Button href={`${process.env.NEXT_PUBLIC_APP_URL}/create`} style={btn}>
              Create my first video →
            </Button>
          </Section>
          <Hr style={{ borderColor: "#e5e7eb", margin: "24px 0" }} />
          <Text style={footer}>VideoForge AI · Made in India 🇮🇳</Text>
        </Container>
      </Body>
    </Html>
  );
}

// ─── Video Ready Email ────────────────────────────────────────────────────────
export function VideoReadyEmail({
  firstName,
  videoTitle,
  videoUrl,
  thumbnailUrl,
}: {
  firstName: string;
  videoTitle: string;
  videoUrl: string;
  thumbnailUrl?: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>Your video "{videoTitle}" is ready to download!</Preview>
      <Body style={main}>
        <Container style={card}>
          <Heading style={h1}>Your video is ready! 🎬</Heading>
          <Text style={body}>
            Hi {firstName}, your video <strong>"{videoTitle}"</strong> has finished rendering and is
            ready to download.
          </Text>
          {thumbnailUrl && (
            <Section style={{ margin: "16px 0" }}>
              <Img
                src={thumbnailUrl}
                alt={videoTitle}
                width={200}
                style={{ borderRadius: "8px", border: "1px solid #e5e7eb" }}
              />
            </Section>
          )}
          <Section style={{ margin: "24px 0" }}>
            <Button href={videoUrl} style={btn}>
              Download video →
            </Button>
          </Section>
          <Text style={small}>
            Or visit your{" "}
            <a href={`${process.env.NEXT_PUBLIC_APP_URL}/dashboard`} style={{ color: "#7C3AED" }}>
              dashboard
            </a>{" "}
            to manage all your videos.
          </Text>
          <Hr style={{ borderColor: "#e5e7eb", margin: "24px 0" }} />
          <Text style={footer}>VideoForge AI · Made in India 🇮🇳</Text>
        </Container>
      </Body>
    </Html>
  );
}

// ─── Low Credits Email ────────────────────────────────────────────────────────
export function LowCreditsEmail({
  firstName,
  creditsRemaining,
  planName,
}: {
  firstName: string;
  creditsRemaining: number;
  planName: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>{`You're running low on VideoForge AI credits (${creditsRemaining} left)`}</Preview>
      <Body style={main}>
        <Container style={card}>
          <Heading style={h1}>You're running low on credits ⚡</Heading>
          <Text style={body}>
            Hi {firstName}, you have only <strong>{creditsRemaining} credits</strong> remaining on
            your {planName} plan. Each video costs 10 credits.
          </Text>
          <Text style={body}>
            Upgrade your plan or purchase a credit pack to keep creating videos without interruption.
          </Text>
          <Section style={{ margin: "24px 0" }}>
            <Button href={`${process.env.NEXT_PUBLIC_APP_URL}/billing`} style={btn}>
              Get more credits →
            </Button>
          </Section>
          <Hr style={{ borderColor: "#e5e7eb", margin: "24px 0" }} />
          <Text style={footer}>VideoForge AI · Made in India 🇮🇳</Text>
        </Container>
      </Body>
    </Html>
  );
}
