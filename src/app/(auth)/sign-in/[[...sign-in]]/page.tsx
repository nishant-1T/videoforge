import { redirect } from "next/navigation";

const DEV_MODE = !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export default function SignInPage() {
  if (DEV_MODE) redirect("/dashboard");

  // Lazy-load Clerk component only when key is present
  const { SignIn } = require("@clerk/nextjs");
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <SignIn />
    </div>
  );
}
