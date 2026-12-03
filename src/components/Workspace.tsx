"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { clearChat, saveCodeEdit, submitWork } from "@/app/actions";
import { htmlOf } from "@/lib/elf";

type Mine = { link: string | null; what: string | null; bonus: boolean; submitted_at: string } | null;
type Props = {
  day: number; plays: boolean; elf: string; greeting: string; firstPrompt: string;
  initial: UIMessage[]; mine: Mine; evaluated: boolean;
  gemini: { text: string; url: string } | null;
  dayList: ReactNode; task: ReactNode; children: ReactNode;
};

const textOf = (m: UIMessage) => m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
const isEdit = (m: UIMessage) => (m.metadata as { edit?: boolean } | undefined)?.edit === true;
const errText = (e: Error) => { try { return JSON.parse(e.message).error as string; } catch { return e.message || "Nepavyko susisiekti su elfu."; } };

/* The AI workshop: chat with the elf on the left, the page it builds running on the right. */
export function Workspace(p: Props) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [note, setNote] = useState("");
  const [big, setBig] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [bonus, setBonus] = useState(p.mine?.bonus ?? false);
  const [busy, setBusy] = useState(false);
  const msgs = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, setMessages, status, error, clearError } = useChat({
    id: `day-${p.day}`,
    messages: p.initial,
    transport: new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages: all }) => ({ body: { day: p.day, message: all[all.length - 1] } }),
    }),
  });
  const thinking = status === "submitted" || status === "streaming";

  /* a failed message goes back into the box, so nothing typed is lost */
  useEffect(() => {
    if (!error) return;
    /* a turn with no answer text is dropped, as on the server; a partial answer stays on both sides */
    const at = messages.map((m) => m.role).lastIndexOf("user");
    const answered = messages.slice(at + 1).some((m) => textOf(m).trim());
    if (at >= 0 && !answered && !isEdit(messages[at])) { setInput(textOf(messages[at])); setMessages(messages.slice(0, at)); } // eslint-disable-line react-hooks/set-state-in-effect -- restoring the draft after a failed send
    setNote(errText(error));
    clearError();
  }, [error, messages, setMessages, clearError]);

  useEffect(() => { msgs.current?.scrollTo(0, msgs.current.scrollHeight); }, [messages]);

  const code = useMemo(() => {
    if (thinking) { for (let i = messages.length - 2; i >= 0; i--) { const h = htmlOf(textOf(messages[i])); if (h) return h; } return null; }
    for (let i = messages.length - 1; i >= 0; i--) { const h = htmlOf(textOf(messages[i])); if (h) return h; }
    return null;
  }, [messages, thinking]);
  const [draft, setDraft] = useState(code ?? "");
  useEffect(() => { setDraft(code ?? ""); }, [code]); // eslint-disable-line react-hooks/set-state-in-effect -- the editor follows the newest version

  const send = (text: string) => {
    const t = text.trim();
    if (!t || thinking || p.evaluated) return;
    setNote(""); setInput("");
    void sendMessage({ text: t });
  };

  const restart = async () => {
    setBusy(true);
    const r = await clearChat(p.day);
    setBusy(false);
    if (r.ok) setMessages([]); else setNote(r.error);
  };

  const runEdited = async () => {
    setBusy(true);
    const r = await saveCodeEdit(p.day, draft);
    setBusy(false);
    if (!r.ok) { setNote(r.error); return; }
    setMessages([...messages, { id: r.value!, role: "user", metadata: { edit: true }, parts: [{ type: "text", text: "Aš pats ranka pakeičiau kodą. Dabartinė versija:\n```html\n" + draft + "\n```" }] }]);
  };

  const submitCode = async () => {
    if (!code) return;
    const lastQ = [...messages].reverse().find((m) => m.role === "user" && !isEdit(m));
    setBusy(true);
    const r = await submitWork(p.day, { link: p.mine?.link ?? "", what: p.mine?.what || "Sukurta AI dirbtuvėse", prompt: lastQ ? textOf(lastQ).slice(0, 400) : "", bonus, html: code });
    setBusy(false);
    setNote(r.ok ? "Pateikta! Darbas laukia vertinimo." : r.error);
    if (r.ok) router.refresh();
  };

  const bubble = (m: UIMessage) => {
    if (m.role === "user") return isEdit(m)
      ? <div key={m.id} className="msg me"><span className="codechip">Kodą pakeitei ranka</span></div>
      : <div key={m.id} className="msg me" style={{ whiteSpace: "pre-wrap" }}>{textOf(m)}</div>;
    const t = textOf(m), writing = /```html/i.test(t) && !/```html[\s\S]*?```/i.test(t);
    const pieces = t.replace(/```html[\s\S]*?(```|$)/gi, "\u0000").split("\u0000");
    return (
      <div key={m.id} className="msg bot" style={{ whiteSpace: "pre-wrap" }}>
        <b>{p.elf}:</b>{" "}
        {pieces.map((x, i) => <span key={i}>{x.trim()}{i < pieces.length - 1 && (writing && i === pieces.length - 2
          ? <span className="codechip">Elfas rašo kodą... {t.split("\n").length} eil.</span>
          : <span className="codechip">Sukurtas puslapis: žiūrėk peržiūrą</span>)}</span>)}
      </div>
    );
  };

  const chat = !p.plays ? (
    <div className="cnote"><p>Tu šiame kalendoriuje nedalyvauji, tik vertini. Dalyvių pokalbiai su elfu yra privatūs.</p></div>
  ) : p.gemini ? (
    <GeminiPanel text={p.gemini.text} url={p.gemini.url} />
  ) : (
    <>
      <div className="msgs" ref={msgs} aria-live="polite">
        {messages.length ? messages.map(bubble) : p.evaluated ? <p className="note">Ši diena jau įvertinta.</p> : (
          <div className="msg bot"><b>{p.elf}:</b> {p.greeting} Nežinai, nuo ko pradėti? Paspausk:<br />
            <button className="btn sm sug" type="button" onClick={() => send(p.firstPrompt)}>{p.firstPrompt}</button></div>
        )}
        {status === "submitted" && <div className="msg bot"><b>{p.elf}:</b> ...</div>}
      </div>
      <div className="composer">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} disabled={thinking || p.evaluated}
          placeholder={p.evaluated ? "Diena jau įvertinta." : "Rašyk elfui ir spausk Enter (nauja eilutė: Shift+Enter)"} aria-label="Žinutė AI elfui"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(input); } }} />
        <div className="wrow">
          <span className="sp" />
          {messages.length > 0 && !thinking && <button className="btn sm" type="button" disabled={busy} onClick={restart}>Pradėti iš naujo</button>}
          <button className="btn fill" type="button" disabled={thinking || p.evaluated} onClick={() => send(input)}>{thinking ? "Elfas galvoja..." : "Siųsti"}</button>
        </div>
        <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>{note}</p>
      </div>
    </>
  );

  return (
    <section className={"view day" + (big && code ? " big" : "")} aria-label="Kurti">
      {p.dayList}
      <div className="dmain">{p.task}<div className="chat">{chat}</div></div>
      <div className="dpv">
        {p.plays && !p.gemini && (
          <>
            <div className="pvbar">
              <b>Peržiūra</b>
              {code && <button className={"btn sm" + (showCode ? " on" : "")} type="button" onClick={() => setShowCode(!showCode)}>Kodas</button>}
              {code && <button className="btn sm" type="button" onClick={() => setBig(!big)}>{big ? "Rodyti pokalbį" : "Per visą plotį"}</button>}
              <span className="sp" />
              {p.mine && <span className="pvst">Pateikta{p.evaluated ? "" : ", laukia vertinimo"}</span>}
              {code && !p.evaluated && <>
                <label className="chk"><input type="checkbox" checked={bonus} onChange={(e) => setBonus(e.target.checked)} />Premija</label>
                <button className="btn fill sm" type="button" disabled={busy || thinking} onClick={submitCode}>{p.mine ? "Pateikti iš naujo" : "Pateikti šį darbą"}</button>
              </>}
              {p.evaluated && <span className="note">Diena įvertinta</span>}
            </div>
            <div className={"pvbody" + (code ? "" : " mini")}>
              {code ? <>
                {/* AI-made pages run in a sandbox without same-origin access: no cookies, no session, no calendar data */}
                <iframe className="pvf" sandbox="allow-scripts allow-modals" title="Peržiūra" srcDoc={code} />
                {showCode && <div className="code">
                  <textarea value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} aria-label="Kodas" />
                  <div className="wrow"><button className="btn fill sm" type="button" disabled={busy || thinking || draft === code} onClick={runEdited}>Paleisti pakeistą kodą</button></div>
                </div>}
              </> : <div className="pvempty"><div>Kai elfas sukurs puslapį ar žaidimą, jis atsiras čia.</div></div>}
            </div>
          </>
        )}
        {p.children}
      </div>
    </section>
  );
}

function GeminiPanel({ text, url }: { text: string; url: string }) {
  const [msg, setMsg] = useState("");
  return (
    <div className="cnote">
      <p><b>Šiandien dirbame Gemini programėlėje.</b></p>
      <ol style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 4 }}>
        <li>Spausk mygtuką: užduotis nukopijuojama ir atsidaro Gemini.</li>
        <li>Gemini pasirink modelį <b>Pro</b> ir įklijuok tekstą (Ctrl arba Cmd + V).</li>
        <li>Kai baigsi, Gemini spausk „Bendrinti“, nukopijuok nuorodą ir įklijuok ją į laukelį „Nuoroda į darbą“ dešinėje.</li>
      </ol>
      <a className="btn fill" href={url} target="_blank" rel="noopener noreferrer"
        onClick={async () => { try { await navigator.clipboard.writeText(text); setMsg("Užduotis nukopijuota. Įklijuok ją Gemini."); } catch { setMsg("Nepavyko nukopijuoti. Nukopijuok tekstą žemiau."); } }}>
        Kopijuoti užduotį ir atidaryti Gemini
      </a>
      <textarea readOnly rows={7} style={{ width: "100%" }} value={text} aria-label="Dienos užduotis Gemini" />
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>{msg}</p>
    </div>
  );
}
