import { convertToModelMessages, createUIMessageStreamResponse, createIdGenerator, streamText, toUIMessageStream, validateUIMessages, type UIMessage } from "ai";
import { z } from "zod";
import { getFamily } from "@/lib/family";
import { supabaseServer } from "@/lib/supabase/server";
import { dayOpen } from "@/lib/game";
import { htmlOf, stripCode, sysText } from "@/lib/elf";
import { DAILY_MESSAGES, MAX_MESSAGE, modelFor } from "@/lib/ai";

const Body = z.object({
  day: z.number().int().min(1).max(24),
  message: z.object({ id: z.string().min(1).max(64), parts: z.array(z.object({ type: z.string(), text: z.string().optional() })) }),
});

const fail = (status: number, msg: string) => Response.json({ error: msg }, { status });

export async function POST(req: Request) {
  const f = await getFamily();
  if (!f?.me) return fail(401, "Prisijunk su savo paskyra.");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Netinkama užklausa.");
  const { day, message } = parsed.data;
  if (!dayOpen(day, f.settings, new Date())) return fail(403, "Ši diena dar užrakinta.");
  if (f.settings.gemini_days.includes(day)) return fail(403, "Šią dieną dirbame Gemini programėlėje.");

  const text = message.parts.filter((p) => p.type === "text").map((p) => p.text ?? "").join("").trim();
  if (!text) return fail(400, "Parašyk žinutę.");
  if (text.length > MAX_MESSAGE) return fail(400, "Žinutė per ilga.");

  const sb = await supabaseServer();
  const { data: row, error } = await sb.from("chats").select("messages").eq("day", day).eq("member_id", f.me.id).maybeSingle();
  if (error) return fail(500, "Nepavyko įkelti pokalbio.");
  const history = (row?.messages ?? []) as UIMessage[];
  if (history.filter((m) => m.role === "user").length >= DAILY_MESSAGES)
    return fail(429, `Šiai dienai jau išsiuntei ${DAILY_MESSAGES} žinučių. Pabaik darbą su tuo, ką turi.`);

  /* the server builds the user message itself, so a client cannot slip in fake elf answers */
  const userMsg: UIMessage = { id: message.id, role: "user", parts: [{ type: "text", text }] };
  const messages = await validateUIMessages({ messages: [...history, userMsg] });

  /* the last 16 turns; only the newest code version is sent, older ones are replaced to keep requests small */
  const recent = messages.slice(-16);
  const lastCode = recent.map((m) => m.parts.some((p) => p.type === "text" && htmlOf(p.text))).lastIndexOf(true);
  const context = recent.map((m, i) =>
    i === lastCode ? m : { ...m, parts: m.parts.map((p) => (p.type === "text" ? { ...p, text: stripCode(p.text, "[ankstesnė kodo versija praleista]") } : p)) },
  );

  const result = streamText({
    model: modelFor(f.settings, day),
    system: sysText(day, f.me.name),
    messages: await convertToModelMessages(context),
    maxOutputTokens: 24000,
  });

  const memberId = f.me.id;
  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      originalMessages: messages,
      generateMessageId: createIdGenerator({ prefix: "elf", size: 16 }),
      /* the child gets a plain message; the real cause goes to the function log for the admin */
      onError: (err) => {
        console.error("elf stream failed", { day, model: modelFor(f.settings, day), err });
        return "Elfas šiuo metu nepasiekiamas. Pabandyk dar kartą po minutės.";
      },
      onEnd: async ({ messages: all, responseMessage }) => {
        /* a failed turn is not kept: the child's text goes back into the box and can be sent again */
        if (!responseMessage.parts.some((p) => p.type === "text" && p.text.trim())) return;
        const { error: e } = await sb.from("chats").upsert({ day, member_id: memberId, messages: all, updated_at: new Date().toISOString() });
        if (e) throw new Error(`chat not saved: ${e.message}`);
      },
    }),
  });
}
