import { redirect } from "next/navigation";
import { getFamily } from "@/lib/family";
import { SignInButton } from "@/components/SignInButton";

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ nepriskirta?: string; klaida?: string }>;
}) {
  const [f, q] = await Promise.all([getFamily(), searchParams]);
  /* the welcome page at / is the sign-in page; this one stays for a failed sign-in and a stranger */
  if (f?.me || (!f && !q.klaida)) redirect("/");
  return (
    <section className="band">
      <div className="wrap" style={{ maxWidth: 560, display: "grid", gap: 16 }}>
        <h1>AI advento kalendorius</h1>
        {f && !f.me ? (
          <div className="box" style={{ display: "grid", gap: 10 }}>
            <p style={{ margin: 0 }}>
              Paskyra <b>{f.email}</b> dar nepridėta prie kalendoriaus.
            </p>
            <p style={{ margin: 0 }}>Paprašyk tėčio ją pridėti, tada atnaujink puslapį.</p>
          </div>
        ) : (
          <div className="box" style={{ display: "grid", gap: 12 }}>
            <p style={{ margin: 0 }}>
              Prisijunk su savo Google paskyra. Taip kalendorius žinos, kad pateiktas darbas yra tavo.
            </p>
            {q.klaida && (
              <p className="note" style={{ margin: 0 }}>
                Prisijungti nepavyko. Bandyk dar kartą.
              </p>
            )}
            <SignInButton />
          </div>
        )}
      </div>
    </section>
  );
}
