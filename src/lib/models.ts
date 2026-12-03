import "server-only";

export type ModelOption = { id: string; name: string; price: string };
const PROVIDERS = new Set(["google", "anthropic", "openai", "moonshotai", "mistral"]);

/* Language models the AI Gateway offers, with price per million tokens, refreshed daily. */
export async function gatewayModels(): Promise<ModelOption[]> {
  const r = await fetch("https://ai-gateway.vercel.sh/v1/models", { next: { revalidate: 86400 } });
  if (!r.ok) throw new Error(`AI Gateway model list: HTTP ${r.status}`);
  const j = (await r.json()) as { data: { id: string; name: string; type: string; owned_by: string; pricing?: { input?: string; output?: string } }[] };
  const usd = (v?: string) => (v ? `$${(Number(v) * 1e6).toFixed(2)}` : "?");
  return j.data
    .filter((m) => m.type === "language" && PROVIDERS.has(m.owned_by))
    .map((m) => ({ id: m.id, name: m.name, price: `${usd(m.pricing?.input)} / ${usd(m.pricing?.output)}` }))
    .sort((a, b) => a.id.localeCompare(b.id));
}
