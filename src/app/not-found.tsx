import Link from "next/link";

/* Lithuanian 404 for an unknown address or notFound(); renders inside the root layout */
export default function NotFound() {
  return (
    <section className="band">
      <div className="wrap" style={{ maxWidth: 560, display: "grid", gap: 16 }}>
        <h1>Tokio puslapio nėra</h1>
        <div className="box" style={{ display: "grid", gap: 12, justifyItems: "start" }}>
          <p style={{ margin: 0 }}>Gal adresas parašytas su klaida arba šis puslapis buvo perkeltas.</p>
          <Link className="btn fill" href="/">
            Grįžti į pradžią
          </Link>
        </div>
      </div>
    </section>
  );
}
