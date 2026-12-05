"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { markDone } from "@/app/actions";

/* R-34: days 1 to 5 are not scored, so a day is finished with one click that opens the next day. */
export function DoneButton({ day }: { day: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <div className="cnote">
      <p>Kai baigsi užduotį su Gemini, paspausk mygtuką. Tada atsidarys kita diena.</p>
      <button
        type="button"
        className="btn fill"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMsg("");
          const r = await markDone(day);
          setBusy(false);
          if (r.ok) router.refresh();
          else setMsg(r.error);
        }}
      >
        Atlikau užduotį
      </button>
      <p className="jmsg" role="status" style={{ margin: 0 }}>
        {msg}
      </p>
    </div>
  );
}
