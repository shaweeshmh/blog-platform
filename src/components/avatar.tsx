const colors = [
  "bg-avatar-peach text-avatar-peach-ink",
  "bg-avatar-mint text-avatar-mint-ink",
  "bg-avatar-sky text-avatar-sky-ink",
  "bg-avatar-rose text-avatar-rose-ink",
  "bg-avatar-lilac text-avatar-lilac-ink",
  "bg-avatar-lemon text-avatar-lemon-ink",
];

const sizes = {
  sm: "size-8 text-sm",
  md: "size-10 text-base",
};

// The same name always gets the same color, so a reader learns to recognise
// who wrote what.
function colorFor(name: string) {
  let sum = 0;
  for (const char of name) sum += char.codePointAt(0) ?? 0;
  return colors[sum % colors.length];
}

type AvatarProps = { name: string; size?: keyof typeof sizes };

export function Avatar({ name, size = "md" }: AvatarProps) {
  const initial = [...name.trim()][0]?.toUpperCase() ?? "?";

  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${colorFor(name)} ${sizes[size]}`}
    >
      {initial}
    </span>
  );
}
