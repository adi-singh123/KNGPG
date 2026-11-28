import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const owner = await getOwnerSession();
  if (!owner) redirect("/login");
  return children;
}
