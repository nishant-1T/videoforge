"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { api } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  Wand2,
  Loader2,
  Check,
  Mic,
  Layers,
  Globe,
} from "lucide-react";

// ─── Step types ───────────────────────────────────────────────────────────────
type Step = "prompt" | "script" | "voice" | "confirm";

const ASPECT_RATIOS = [
  { value: "9:16", label: "9:16 — Shorts/Reels", icon: "📱" },
  { value: "1:1",  label: "1:1 — Square",         icon: "⬛" },
  { value: "16:9", label: "16:9 — YouTube",        icon: "🖥️" },
];

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "kn", label: "Kannada" },
  { code: "ml", label: "Malayalam" },
  { code: "bn", label: "Bengali" },
  { code: "mr", label: "Marathi" },
];

const EN_VOICES = [
  { id: "21m00Tcm4TlvDq8ikWAM", label: "Rachel — Female, Professional" },
  { id: "AZnzlk1XvdvUeBnXmlld", label: "Domi — Female, Strong" },
  { id: "EXAVITQu4vr4xnSDxMaL", label: "Bella — Female, Soft" },
  { id: "ErXwobaYiN019PkySvjV", label: "Antoni — Male, Deep" },
  { id: "MF3mGyEYCl7XYWbV9V6O", label: "Elli — Female, Warm" },
  { id: "TxGEqnHWrfWFTfGW9XjX", label: "Josh — Male, Natural" },
];

const TEMPLATES = [
  { id: "faceless-yt",  label: "Faceless YouTube",  emoji: "🎬" },
  { id: "quote-video",  label: "Quote Video",        emoji: "💬" },
  { id: "listicle",     label: "Listicle",           emoji: "📋" },
  { id: "product-demo", label: "Product Demo",       emoji: "🛒" },
  { id: "motivational", label: "Motivational",       emoji: "💪" },
  { id: "educational",  label: "Educational",        emoji: "📚" },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function CreatePage() {
  const router = useRouter();

  // Form state
  const [prompt, setPrompt]           = useState("");
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "1:1" | "16:9">("9:16");
  const [language, setLanguage]       = useState("en");
  const [voiceId, setVoiceId]         = useState(EN_VOICES[0].id);
  const [templateId, setTemplateId]   = useState("faceless-yt");

  // Script preview state
  const [scriptData, setScriptData] = useState<{
    scenes: { narration: string; visualDescription: string; duration: number }[];
    metadata: { mood: string; pacing: string };
  } | null>(null);

  const [step, setStep] = useState<Step>("prompt");

  // tRPC mutations
  const generateScriptMutation = api.ai.generateScript.useMutation({
    onSuccess: (data) => {
      setScriptData(data.script);
      setStep("voice");
    },
    onError: (e) => toast.error(e.message),
  });

  const generateVideoMutation = api.videos.generate.useMutation({
    onSuccess: (data) => {
      toast.success("Video generation started!");
      router.push(`/dashboard`);
    },
    onError: (e) => toast.error(e.message),
  });

  function handleGenerateScript() {
    if (!prompt.trim()) return;
    generateScriptMutation.mutate({ prompt, platform: "youtube_shorts" });
    setStep("script");
  }

  function handleGenerate() {
    generateVideoMutation.mutate({
      prompt,
      templateId,
      language,
      aspectRatio,
      voiceId: language === "en" ? voiceId : undefined,
    });
  }

  const stepOrder: Step[] = ["prompt", "script", "voice", "confirm"];
  const stepIdx = stepOrder.indexOf(step);

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto">
      {/* Back nav */}
      <button
        onClick={() => {
          if (stepIdx === 0) router.push("/dashboard");
          else setStep(stepOrder[stepIdx - 1]);
        }}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        {stepIdx === 0 ? "Dashboard" : "Back"}
      </button>

      <h1 className="text-2xl font-black mb-1">Create a new video</h1>
      <p className="text-muted-foreground text-sm mb-8">
        Enter your idea and AI will generate a complete video for you.
      </p>

      {/* Progress steps */}
      <div className="flex items-center gap-2 mb-10">
        {["Prompt", "Script", "Voice", "Confirm"].map((label, i) => (
          <React.Fragment key={label}>
            <div className={cn("flex items-center gap-2")}>
              <div
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold",
                  i < stepIdx
                    ? "bg-primary text-primary-foreground"
                    : i === stepIdx
                    ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {i < stepIdx ? <Check className="w-3.5 h-3.5" /> : i + 1}
              </div>
              <span className={cn("text-sm font-medium hidden sm:block", i === stepIdx ? "text-foreground" : "text-muted-foreground")}>
                {label}
              </span>
            </div>
            {i < 3 && <div className={cn("flex-1 h-px", i < stepIdx ? "bg-primary" : "bg-border")} />}
          </React.Fragment>
        ))}
      </div>

      {/* ── Step: Prompt ─────────────────────────────────────────────────── */}
      {step === "prompt" && (
        <div className="space-y-6">
          <div>
            <Label htmlFor="prompt" className="text-base font-semibold mb-2 block">
              What's your video about?
            </Label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. 5 habits that successful people do every morning — make it motivational and fast-paced"
              rows={4}
              className="w-full resize-none rounded-xl border border-input bg-background px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition"
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              Be specific about tone, audience, and style for best results.
            </p>
          </div>

          {/* Aspect ratio */}
          <div>
            <Label className="text-sm font-medium mb-3 block">Aspect ratio</Label>
            <div className="grid grid-cols-3 gap-3">
              {ASPECT_RATIOS.map((ar) => (
                <button
                  key={ar.value}
                  onClick={() => setAspectRatio(ar.value as "9:16" | "1:1" | "16:9")}
                  className={cn(
                    "p-3 rounded-xl border-2 text-sm font-medium transition-all",
                    aspectRatio === ar.value
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  <div className="text-xl mb-1">{ar.icon}</div>
                  {ar.label}
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Template */}
          <div>
            <Label className="text-sm font-medium mb-3 block">Template style</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplateId(t.id)}
                  className={cn(
                    "p-3 rounded-xl border-2 text-sm font-medium transition-all text-left",
                    templateId === t.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  <div className="text-2xl mb-1">{t.emoji}</div>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={handleGenerateScript}
            disabled={!prompt.trim() || generateScriptMutation.isPending}
            className="w-full gap-2 h-12 text-base"
          >
            {generateScriptMutation.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Generating script…</>
            ) : (
              <><Wand2 className="w-4 h-4" /> Generate script</>
            )}
          </Button>
        </div>
      )}

      {/* ── Step: Script loading / preview ──────────────────────────────── */}
      {step === "script" && (
        <div className="space-y-6">
          {generateScriptMutation.isPending ? (
            <div className="text-center py-16">
              <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-1">Writing your script…</h3>
              <p className="text-muted-foreground text-sm">Claude AI is crafting a viral script for your video</p>
            </div>
          ) : scriptData ? (
            <>
              <div>
                <h2 className="font-bold text-lg mb-1">Script preview</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Review the script below. You can edit narration directly if needed.
                </p>
                <div className="space-y-3">
                  {scriptData.scenes.map((scene, i) => (
                    <Card key={i}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <Badge variant="outline" className="shrink-0 mt-0.5">Scene {i + 1}</Badge>
                          <div className="space-y-1.5">
                            <p className="text-sm font-medium">{scene.narration}</p>
                            <p className="text-xs text-muted-foreground">Visual: {scene.visualDescription}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <div className="flex gap-2 mt-3">
                  <Badge variant="secondary">Mood: {scriptData.metadata.mood}</Badge>
                  <Badge variant="secondary">Pacing: {scriptData.metadata.pacing}</Badge>
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep("prompt")} className="flex-1">
                  Edit prompt
                </Button>
                <Button onClick={() => setStep("voice")} className="flex-1 gap-2">
                  Continue <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ── Step: Voice ──────────────────────────────────────────────────── */}
      {step === "voice" && (
        <div className="space-y-6">
          <div>
            <h2 className="font-bold text-lg mb-1">Select a voice</h2>
            <p className="text-sm text-muted-foreground mb-4">
              {language === "en"
                ? "Choose from 20+ ElevenLabs voices for English narration."
                : "Sarvam AI Bulbul voice will be used for your selected language."}
            </p>

            {language === "en" ? (
              <div className="space-y-2">
                {EN_VOICES.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setVoiceId(v.id)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3.5 rounded-xl border-2 text-sm transition-all",
                      voiceId === v.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
                    )}
                  >
                    <Mic className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="font-medium">{v.label}</span>
                    {voiceId === v.id && <Check className="ml-auto w-4 h-4 text-primary" />}
                  </button>
                ))}
              </div>
            ) : (
              <Card className="p-4 flex items-center gap-3">
                <Globe className="w-5 h-5 text-primary" />
                <div>
                  <div className="font-medium text-sm">Sarvam AI Bulbul v1</div>
                  <div className="text-xs text-muted-foreground">
                    Best-in-class Indian language TTS — auto-selected for {LANGUAGES.find(l => l.code === language)?.label}
                  </div>
                </div>
              </Card>
            )}
          </div>

          <Button onClick={() => setStep("confirm")} className="w-full gap-2">
            Continue <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* ── Step: Confirm ────────────────────────────────────────────────── */}
      {step === "confirm" && (
        <div className="space-y-6">
          <div>
            <h2 className="font-bold text-lg mb-1">Ready to generate</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Review your settings before starting the render.
            </p>

            <Card>
              <CardContent className="p-5 space-y-4">
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Prompt</div>
                  <p className="text-sm font-medium">{prompt}</p>
                </div>
                <Separator />
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="text-xs text-muted-foreground mb-0.5">Format</div>
                    <div className="font-medium">{aspectRatio}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-0.5">Language</div>
                    <div className="font-medium">{LANGUAGES.find(l => l.code === language)?.label}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-0.5">Template</div>
                    <div className="font-medium">{TEMPLATES.find(t => t.id === templateId)?.label}</div>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Credit cost</span>
                  <Badge variant="outline">10 credits</Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={generateVideoMutation.isPending}
            className="w-full gap-2 h-12 text-base"
          >
            {generateVideoMutation.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Starting generation…</>
            ) : (
              <><Wand2 className="w-4 h-4" /> Generate video — 10 credits</>
            )}
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            Generation takes ~60–90 seconds. You'll see the video in your dashboard when ready.
          </p>
        </div>
      )}
    </div>
  );
}
