import type { Metadata } from "next";
import { TextLink } from "@/components/text-link";
import { AuthCard } from "@/features/auth/auth-card";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata: Metadata = { title: "Sign up" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create an account"
      footer={
        <>
          Already have one? <TextLink href="/login">Log in</TextLink>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
