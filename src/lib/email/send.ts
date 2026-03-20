import "server-only";
import { Resend } from "resend";
import { render } from "@react-email/components";
import { WelcomeEmail, VideoReadyEmail, LowCreditsEmail } from "./templates";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM   = process.env.RESEND_FROM_EMAIL ?? "noreply@videoforge.ai";

export async function sendWelcomeEmail(to: string, firstName: string) {
  const html = await render(WelcomeEmail({ firstName }));
  return resend.emails.send({
    from: FROM,
    to,
    subject: "Welcome to VideoForge AI ⚡",
    html,
  });
}

export async function sendVideoReadyEmail(
  to: string,
  firstName: string,
  videoTitle: string,
  videoUrl: string,
  thumbnailUrl?: string
) {
  const html = await render(VideoReadyEmail({ firstName, videoTitle, videoUrl, thumbnailUrl }));
  return resend.emails.send({
    from: FROM,
    to,
    subject: `Your video "${videoTitle}" is ready! 🎬`,
    html,
  });
}

export async function sendLowCreditsEmail(
  to: string,
  firstName: string,
  creditsRemaining: number,
  planName: string
) {
  const html = await render(LowCreditsEmail({ firstName, creditsRemaining, planName }));
  return resend.emails.send({
    from: FROM,
    to,
    subject: `Low credits alert — ${creditsRemaining} credits remaining`,
    html,
  });
}
