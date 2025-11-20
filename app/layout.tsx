import "./global.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Agentic Video Studio",
  description: "Create animated videos directly in your browser."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
