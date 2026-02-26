import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Board Question Solver",
  description: "Point your camera at a board question and get the best answer instantly",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
