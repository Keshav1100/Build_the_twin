import { useState, useEffect, useRef, FormEvent } from "react";
import { X, FileCheck2 } from "lucide-react";
import { api, Case, Role } from "@/lib/api";
import Status from "./Status";
import Timeline from "../audit/Timeline";
import Candidates from "../identity-resolution/Candidates";
const checks = [
  "identity",
  "authenticity",
  "liveness",
  "aml",
  "pep",
  "sanctions",
  "level",
];
export default function Detail({
  id,
  role,
  close,
  changed,
}: {
  id: string;
  role: Role;
  close: () => void;
  changed: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [c, set] = useState<Case>(),
    [error, fail] = useState(""),
    [saved, notice] = useState(""),
    [busy, wait] = useState(false),
    [action, choose] = useState("");
  const path = "kyc-cases/" + id;
  useEffect(() => {
    ref.current?.showModal();
    api<Case>(role, path)
      .then(set)
      .catch((e) => fail(e.message));
  }, [role, path]);
  const s = c?.stage || "",
    identity = role === "checker" && s === "Identity review",
    maker = role === "maker" && s === "In review",
    checker = role === "checker" && ["Checker review", "Escalated"].includes(s);
  const choices = identity
    ? ["Confirm identity"]
    : maker
      ? ["Submit", "Request information"]
      : checker
        ? s === "Escalated"
          ? ["Return", "Reject"]
          : ["Approve", "Return", "Reject", "Escalate"]
        : [];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    fail("");
    try {
      const url = identity
        ? "identity-match-cases/" + id + "/resolve"
        : path + "/reviews";
      const body = identity
        ? { party_id: f.party_id || null, reason: f.reason }
        : {
            action,
            reason: f.reason,
            checks:
              action === "Submit"
                ? Object.fromEntries(checks.map((k) => [k, f[k]]))
                : undefined,
          };
      const result = await api<Case>(role, url, body);
      set(result);
      notice("Saved · " + result.stage);
      choose("");
      changed();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <dialog ref={ref} onCancel={close} aria-label="Case details">
      <div className="bar">
        <span className="eyebrow">{id}</span>
        <button className="icon" aria-label="Close" onClick={close}>
          <X size={18} />
        </button>
      </div>
      {!c && !error && <p>Loading case…</p>}
      {c && (
        <>
          <h2>{c.name || c.application_id}</h2>
          <p>
            <Status stage={s} />
          </p>
          <dl>
            {Object.entries({
              Application: c.application_id,
              Party: c.party_id,
              Branch: c.branch,
              Maker: c.maker,
              Match: c.match,
              ...c.checks,
            }).map(
              ([k, v]) =>
                v && (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ),
            )}
          </dl>
          {c.request && <p className="message">{c.request}</p>}
          {c.documents?.map((d, i) => (
            <p key={i} className="doc">
              <FileCheck2 size={18} />
              {d.label} {d.reference} · {d.status}
            </p>
          ))}
          {saved && (
            <p className="message" role="status">
              {saved}
            </p>
          )}
          {!!choices.length && (
            <form onSubmit={submit}>
              <h3>
                {identity
                  ? "Resolve match"
                  : maker
                    ? "Maker findings"
                    : "Checker decision"}
              </h3>
              {identity ? (
                <Candidates rows={c.candidates} />
              ) : (
                <label>
                  Action
                  <select
                    required
                    value={action}
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="">Select action</option>
                    {choices.map((v) => (
                      <option key={v} value={v}>
                        {v === "Submit" ? "Submit to checker" : v}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {action === "Submit" && (
                <div className="grid">
                  {checks.map((k) => (
                    <label key={k}>
                      {k === "level" ? "Risk level" : k}
                      <select name={k} required defaultValue="">
                        <option value="">Select</option>
                        {(k === "level"
                          ? ["Low", "Medium", "High"]
                          : ["Clear", "Flagged"]
                        ).map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
              <label>
                Reason
                <textarea
                  name="reason"
                  required
                  minLength={2}
                  maxLength={160}
                />
              </label>
              <button className="primary" disabled={busy}>
                {action === "Submit"
                  ? "Submit to checker"
                  : action
                    ? "Confirm " + action.toLowerCase()
                    : "Save review"}
              </button>
            </form>
          )}
          <Timeline history={c.history} />
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
