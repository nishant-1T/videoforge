"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Zap, ArrowRight, Check } from "lucide-react";

// ─── Step data ────────────────────────────────────────────────────────────────
const USE_CASES = [
  { id: "creator",  label: "Content Creator",   emoji: "🎬", desc: "YouTube, Instagram, TikTok" },
  { id: "smb",      label: "Small Business",     emoji: "🏪", desc: "Marketing & product videos" },
  { id: "agency",   label: "Creative Agency",    emoji: "🎨", desc: "Client video production" },
  { id: "educator", label: "Educator",            emoji: "📚", desc: "Course & tutorial content" },
];

const LANGUAGES = [
  { code: "en",  label: "English",    flag: "🇬🇧" },
  { code: "hi",  label: "Hindi",      flag: "🇮🇳" },
  { code: "ta",  label: "Tamil",      flag: "🇮🇳" },
  { code: "te",  label: "Telugu",     flag: "🇮🇳" },
  { code: "kn",  label: "Kannada",    flag: "🇮🇳" },
  { code: "ml",  label: "Malayalam",  flag: "🇮🇳" },
  { code: "bn",  label: "Bengali",    flag: "🇮🇳" },
  { code: "mr",  label: "Marathi",    flag: "🇮🇳" },
];

// ─── Onboarding Page ──────────────────────────────────────────────────────────
export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [useCase, setUseCase] = useState<string>("");
  const [language, setLanguage] = useState<string>("");

  const steps = [
    { label: "Welcome" },
    { label: "Use case" },
    { label: "Language" },
    { label: "Ready!" },
  ];

  function next() {
    if (step < steps.length - 1) setStep((s) => s + 1);
    else router.push("/create");
  }

  function canContinue() {
    if (step === 1) return !!useCase;
    if (step === 2) return !!language;
    return true;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="w-full max-w-lg">
        {/* Progress dots */}
        <div className="flex items-center gap-2 justify-center mb-10">
          {steps.map((s, i) => (
            <div
              key={i}
              className={cn(
                "h-2 rounded-full transition-all",
                i === step ? "w-8 bg-primary" : i < step ? "w-2 bg-primary/40" : "w-2 bg-border"
              )}
            />
          ))}
        </div>

        {/* Step 0: Welcome */}
        {step === 0 && (
          <div className="text-center space-y-6">
            <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
              <Zap className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-3xl font-black">Welcome to VideoForge AI</h1>
            <p className="text-muted-foreground text-lg">
              Let's get you set up in 30 seconds so you can start creating viral videos.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-2">
              {["Script", "Visuals", "Narration"].map((item) => (
                <div key={item} className="bg-muted rounded-xl p-4 text-center">
                  <div className="text-2xl mb-1">{item === "Script" ? "📝" : item === "Visuals" ? "🖼️" : "🎙️"}</div>
                  <div className="text-sm font-medium">{item}</div>
                  <div className="text-xs text-muted-foreground">AI-generated</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 1: Use case */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-black mb-2">What will you use VideoForge AI for?</h2>
              <p className="text-muted-foreground">We'll tailor templates and prompts for your use case.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {USE_CASES.map((uc) => (
                <button
                  key={uc.id}
                  onClick={() => setUseCase(uc.id)}
                  className={cn(
                    "relative text-left p-4 rounded-xl border-2 transition-all",
                    useCase === uc.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  {useCase === uc.id && (
                    <Check className="absolute top-3 right-3 w-4 h-4 text-primary" />
                  )}
                  <div className="text-3xl mb-2">{uc.emoji}</div>
                  <div className="font-semibold text-sm">{uc.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{uc.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Language */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-black mb-2">Select your primary language</h2>
              <p className="text-muted-foreground">You can change this per video when creating.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => setLanguage(lang.code)}
                  className={cn(
                    "relative flex items-center gap-3 p-4 rounded-xl border-2 transition-all",
                    language === lang.code
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  <span className="text-2xl">{lang.flag}</span>
                  <span className="font-medium text-sm">{lang.label}</span>
                  {language === lang.code && (
                    <Check className="ml-auto w-4 h-4 text-primary" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Ready */}
        {step === 3 && (
          <div className="text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto">
              <Check className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-3xl font-black">You're all set!</h2>
            <p className="text-muted-foreground text-lg">
              You have <strong>30 free credits</strong> — enough for 3 videos. Click below to create your first one.
            </p>
            <Card className="text-left">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Check className="w-4 h-4 text-green-500" />
                  <span>Account created</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Check className="w-4 h-4 text-green-500" />
                  <span>30 free credits added</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Check className="w-4 h-4 text-green-500" />
                  <span>10+ templates unlocked</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* CTA */}
        <div className="mt-8 flex justify-between items-center">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>Back</Button>
          ) : (
            <div />
          )}
          <Button onClick={next} disabled={!canContinue()} className="gap-2">
            {step === steps.length - 1 ? "Create my first video" : "Continue"}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
