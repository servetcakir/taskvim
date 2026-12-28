import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Taskvim",
  description: "A focused workspace for organizing tasks and keeping work moving.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
