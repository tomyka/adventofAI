import { mini } from "@/lib/art";
/* the elf drawing is a fixed SVG built from constants, never from user input */
export function ElfMini({ i }: { i: number }) {
  return <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: mini(i) }} />;
}
