import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Presentation } from "@/components/Presentation";

export default async function PresentacionPage() {
  const ua = (await headers()).get("user-agent") ?? "";
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) redirect("/mando.html");
  return <Presentation />;
}
