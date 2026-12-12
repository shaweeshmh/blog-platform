import type { Metadata } from "next";
import { TextLink } from "@/components/text-link";
import { AuthCard } from "@/features/auth/auth-card";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Log in"
      footer={
        <>
          No account yet? <TextLink href="/register">Sign up</TextLink>
        </>
      }
    >
      <LoginForm />
    </AuthCard>
  );
}
