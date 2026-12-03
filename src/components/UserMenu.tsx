"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Avatar } from "@/components/Avatar";

export function UserMenu({ email, name, admin }: { email: string; name: string | null; admin: boolean }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const who = name ?? email;

  const close = () => {
    setOpen(false);
    opener.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    closer.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      opener.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const signOut = async () => {
    await supabaseBrowser().auth.signOut();
    setOpen(false);
    router.push("/prisijungti?atsijungei=1");
    router.refresh();
  };

  return (
    <>
      {/* on a phone only the round initial shows, so the accessible name carries the whole label */}
      <button
        ref={opener}
        className="mebtn"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        aria-label={`Paskyra: ${who}. Atsijungti`}
        title="Paskyra ir atsijungimas"
      >
        <Avatar name={who} i={0} />
        <span>{who}</span>
      </button>
      <div
        className={`ov${open ? " on" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="acct"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="card" style={{ maxWidth: 520 }}>
          <div className="ch">
            <button ref={closer} className="btn x" type="button" aria-label="Uždaryti" onClick={close}>
              ×
            </button>
            <h2 id="acct" style={{ margin: 0 }}>
              Paskyra
            </h2>
          </div>
          <div className="cb">
            <p style={{ margin: 0 }}>
              Google paskyra: <b>{email}</b>
              {name ? ` (${name})` : ""}
              {admin ? " · tvarko kalendorių" : ""}
            </p>
            <div className="foot">
              <button className="btn" type="button" onClick={signOut}>
                Atsijungti
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
