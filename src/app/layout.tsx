import type { Metadata,Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import {PwaRegister} from "@/components/pwa-register";

export const metadata: Metadata = {
  title: { default: "KGN | PG Management", template: "%s | KGN" },
  description: "Manage KGN PG residents, rooms, and rent.",
  appleWebApp:{capable:true,statusBarStyle:"default",title:"KGN"},
};

export const viewport:Viewport={themeColor:"#202d4a",width:"device-width",initialScale:1};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><PwaRegister/><AppShell>{children}</AppShell></body></html>;
}
