import type { Metadata,Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import {PwaRegister} from "@/components/pwa-register";

export const metadata: Metadata = {
  title: { default: "KNG | PG Management", template: "%s | KNG" },
  description: "Manage KNG PG residents, rooms, and rent.",
  appleWebApp:{capable:true,statusBarStyle:"default",title:"KNG"},
};

export const viewport:Viewport={themeColor:"#202d4a",width:"device-width",initialScale:1};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><PwaRegister/><AppShell>{children}</AppShell></body></html>;
}
