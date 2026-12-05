/* R-36: a member may use ChatGPT instead of Gemini; the admin sets it per member. The task text is written for Gemini
   (its menus, checked in #15). For ChatGPT the name is swapped and the Gemini menu paths, which cannot be checked for
   ChatGPT, become plain words. */
export type AiTool = "gemini" | "chatgpt";

export const TOOLS: Record<AiTool, { name: string; url: string }> = {
  gemini: { name: "Gemini", url: "https://gemini.google.com/app" },
  chatgpt: { name: "ChatGPT", url: "https://chatgpt.com/" },
};

export const isAiTool = (v: unknown): v is AiTool => v === "gemini" || v === "chatgpt";

/* text of a task for this tool; for Gemini it is returned as it is */
export function forTool(text: string, tool: AiTool): string {
  if (tool === "gemini") return text;
  return text
    .replace(/\(mygtukas „\+“, tada „Failų įkėlimas“\)/g, "(raskite nuotraukų ir failų įkėlimo mygtuką)")
    .replace(
      /Gali įjungti „\+“, „Daugiau įrankių“, „Pagalba mokantis“\./g,
      "Jei yra mokymosi pagalbos režimas, gali jį įjungti.",
    )
    .replace(
      /Gemini programėlėje spausk „\+“, pasirink „Daugiau įrankių“, tada „Deep Research“\./g,
      "Gemini programėlėje įjunk gilios paieškos režimą („Deep Research“), jei jis yra.",
    )
    .replace(/Gemini/g, TOOLS.chatgpt.name);
}
