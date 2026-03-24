import { Chivo, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppToaster } from "@/app/components/AppToaster";

const chivo = Chivo({
  variable: "--font-chivo",
  subsets: ["latin"],
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Pushup Circles",
  description: "30-day pushup challenge circles with rep debt tracking.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${chivo.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <AppToaster />
      </body>
    </html>
  );
}
