import { redirect } from "next/navigation";
import { getFamily } from "@/lib/family";
import { SignInButton } from "@/components/SignInButton";

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ nepriskirta?: string; klaida?: string; atsijungei?: string }>;
}) {
  const [f, q] = await Promise.all([getFamily(), searchParams]);
  /* the welcome page at / is the sign-in page; this one stays for a failed sign-in, a stranger and right after sign-out */
  if (f?.me || (!f && !q.klaida && !q.atsijungei)) redirect("/");
  return (
    <section className="band">
      <div className="wrap" style={{ maxWidth: 560, display: "grid", gap: 16 }}>
        <h1>
          <span className="ai">AI</span> advento kalendorius
        </h1>
        {f && !f.me ? (
          <div className="box" style={{ display: "grid", gap: 10 }}>
            <p style={{ margin: 0 }}>
              Paskyra <b>{f.email}</b> dar nepridėta prie kalendoriaus.
            </p>
            <p style={{ margin: 0 }}>Paprašyk to, kas tvarko kalendorių, ją pridėti, tada atnaujink puslapį.</p>
          </div>
        ) : (
          <div className="box" style={{ display: "grid", gap: 12 }}>
            {q.atsijungei && !q.klaida && (
              <p className="ok" role="status" style={{ margin: 0 }}>
                Atsijungei. Iki kito karto!
              </p>
            )}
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
