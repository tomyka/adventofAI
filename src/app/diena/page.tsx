import { redirect } from "next/navigation";
import { requireMember } from "@/lib/family";
import { todayDay } from "@/lib/game";

export default async function DayIndex() {
  const f = await requireMember();
  redirect(`/diena/${Math.max(1, todayDay(f.settings, new Date()))}`);
}
