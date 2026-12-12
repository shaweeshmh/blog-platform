const colors = [
  "bg-[#ffd9a8] text-[#7a3d00]",
  "bg-[#c9ecdf] text-[#0b5446]",
  "bg-[#d6e4ff] text-[#1d3f8f]",
  "bg-[#f8d3e0] text-[#8a1f4a]",
  "bg-[#e6dcff] text-[#4b2a99]",
  "bg-[#fff1a8] text-[#6b5400]",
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
