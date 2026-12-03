"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

export function UserMenu({ email, name, admin }: { email: string; name: string | null; admin: boolean }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const signOut = async () => {
    await supabaseBrowser().auth.signOut();
    router.push("/prisijungti");
    router.refresh();
  };
  return (
    <>
      <button
        className="mebtn"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        aria-label={`Prisijungęs ${email}. Atsijungti`}
      >
        <span>{name ?? email}</span>
      </button>
      <div
        className={`ov${open ? " on" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="acct"
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
      >
        <div className="card" style={{ maxWidth: 520 }}>
          <div className="ch">
            <button className="btn x" type="button" aria-label="Uždaryti" onClick={() => setOpen(false)}>
              ×
            </button>
            <h2 id="acct" style={{ margin: 0 }}>
              Paskyra
            </h2>
          </div>
          <div className="cb">
            <p style={{ margin: 0 }}>
              Prisijungęs: <b>{email}</b>
              {name ? ` (${name})` : ""}
              {admin ? " · administratorius" : ""}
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
