import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Ratnagam Talkies | Stories That Live On",
    template: "%s | Ratnagam Talkies",
  },
  description: "Ratnagam Talkies is an independent production studio in Patna working across live-action cinema, AI filmmaking, animation, and creative advertising.",
  icons: { icon: "/media/emblem.webp" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
