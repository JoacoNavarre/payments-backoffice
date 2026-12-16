import Link from "next/link";

/** Next.js Link styled as a monospace ID. Server-safe (no component prop passed to MUI). */
export function MonoLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      style={{
        color: "var(--mui-palette-primary-main)",
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        fontSize: 13,
        fontWeight: 500,
      }}
    >
      {children}
    </Link>
  );
}
