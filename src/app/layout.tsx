import type { Metadata } from "next";
import { ThemeRegistry } from "@/theme/ThemeRegistry";

export const metadata: Metadata = {
  title: { default: "Payments Backoffice", template: "%s · Payments Backoffice" },
  description: "Internal tool to review payments, issue refunds and manage feature flags.",
  robots: { index: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
