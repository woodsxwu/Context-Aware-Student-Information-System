import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Student Information System",
  description: "Context-aware student information system",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50">
        {children}
      </body>
    </html>
  );
}
