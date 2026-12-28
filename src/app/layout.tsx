import type { Metadata } from "next";
import { themeScript } from "@/lib/domain/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Taskvim",
  description: "A focused workspace for organizing tasks and keeping work moving.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="darkreader-lock" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
