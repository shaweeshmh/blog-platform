import { TextLink } from "@/components/text-link";

export function SignedInNotice({ name }: { name: string }) {
  return (
    <p className="text-sm text-muted">
      You&apos;re already signed in as{" "}
      <span className="font-bold text-fg">{name}</span>.{" "}
      <TextLink href="/">Go to the home page</TextLink>
    </p>
  );
}
