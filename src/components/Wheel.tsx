"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { spinWheel } from "@/app/actions";

/* The database picks the treat; the animation only shows names from the list before landing on it.
   forOther: an admin spinning for the winner uses up the winner's one spin, so it asks first (#5). */
export function Wheel({
  day,
  winner,
  name,
  names,
  forOther,
}: {
  day: number;
  winner: string;
  name: string;
  names: string[];
  forOther: boolean;
}) {
  const router = useRouter();
  const [shown, setShown] = useState("");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [err, setErr] = useState("");
  const spin = async () => {
    setAsking(false);
    setBusy(true);
    const r = await spinWheel(day, winner);
    if (!r.ok) {
      setErr(r.error);
      setBusy(false);
      return;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches,
      steps = still ? 1 : 22;
    let i = 0;
    const tick = () => {
      setShown(i < steps - 1 ? names[i % names.length] : r.value!);
      i++;
      if (i < steps) setTimeout(tick, 40 + i * i * 0.6);
      else setTimeout(() => router.refresh(), 1500);
    };
    tick();
  };
  return (
    <div style={{ display: "grid", gap: 6, justifyItems: "center" }}>
      <div className="wheel" aria-live="polite">
        {shown}
      </div>
      {asking ? (
        <div className="confirm" role="alert" style={{ display: "grid", gap: 8, justifyItems: "center" }}>
          <p style={{ margin: 0 }}>
            Ratą turėtų sukti {name}. Jei suksi tu, tai sunaudos šio dalyvio sukimą: antrą kartą sukti nebus galima.
          </p>
          <div className="wrow">
            <button className="btn fill" type="button" onClick={spin}>
              Vis tiek sukti
            </button>
            <button className="btn" type="button" onClick={() => setAsking(false)}>
              Atšaukti
            </button>
          </div>
        </div>
      ) : (
        <button
          className="btn"
          style={{ background: "#2a0c12", color: "#fff", borderColor: "#2a0c12" }}
          type="button"
          disabled={busy || !names.length}
          onClick={forOther ? () => setAsking(true) : spin}
        >
          {forOther ? `Sukti ratą už dalyvį: ${name}` : `${name}: sukti skanėstų ratą`}
        </button>
      )}
      {!names.length && <span>Skanėstų sąraše nieko neliko. Tėvai, papildykite!</span>}
      {err && <span>{err}</span>}
    </div>
  );
}
