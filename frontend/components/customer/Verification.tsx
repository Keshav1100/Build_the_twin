"use client";
import BrandLogo from "@/components/BrandLogo";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  Check,
  ShieldCheck,
  IdCard,
  MapPin,
  Building2,
  Clock3,
  RefreshCw,
  CircleAlert,
  FileCheck2,
} from "lucide-react";
import { api, Case } from "@/lib/api";
import styles from "./verification.module.css";

const options = [
  { label: "Identity proof", hint: "Photo ID with your name", icon: IdCard },
  {
    label: "Address proof",
    hint: "Document with your current address",
    icon: MapPin,
  },
  {
    label: "Registration certificate",
    hint: "Business registration document",
    icon: Building2,
  },
];
export default function Verification({ caseId }: { caseId: string }) {
  const valid = /^KYC-[A-F0-9]{8}$/.test(caseId);
  const [notice, setNotice] = useState("");
  const [data, setData] = useState<Case>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [label, select] = useState(""),
    [version, reload] = useState(0);
  const path = "kyc-cases/" + caseId;
  useEffect(() => {
    if (!valid) return;
    let active = true;
    setBusy(true);
    setError("");
    api<Case>("customer", path)
      .then((c) => {
        if (active) setData(c);
      })
      .catch(() => {
        if (active)
          setError(
            "We couldn’t open your verification. Try again or return to where you started.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [path, version, valid]);
  async function submit() {
    if (!label || busy) return;
    setBusy(true);
    setError("");
    try {
      const reference =
        "SIM-" +
        crypto
          .getRandomValues(new Uint32Array(1))[0]
          .toString(16)
          .padStart(8, "0")
          .toUpperCase();
      setData(
        await api<Case>("customer", path + "/documents", { label, reference }),
      );
      select("");
    } catch {
      setError(
        "We couldn’t confirm your submission. Check your status before trying again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const stage = data?.stage,
    needs = stage === "Evidence needed" || stage === "More information",
    approved = stage === "Approved",
    rejected = stage === "Rejected",
    matching = stage === "Identity review";
  const retry = (
    <button
      className={styles.refresh}
      disabled={busy}
      onClick={() => reload((v) => v + 1)}
    >
      <RefreshCw size={16} />
      {busy ? "Checking…" : "Check status"}
    </button>
  );
  if (!valid || !data)
    return (
      <main className={styles.page}>
        <div className="page-brand">
          <BrandLogo />
        </div>
        <section className={styles.panel} role="status">
          {!valid ? (
            "Return to account opening and select Continue to KYC to begin verification."
          ) : error ? (
            <>
              {error} {retry}
            </>
          ) : (
            "Opening your verification…"
          )}
        </section>
      </main>
    );
  const receivedDocuments = data.documents ?? [];
  const hasEvidence = receivedDocuments.length > 0;
  const step = needs ? 1 : matching && !hasEvidence ? 0 : 2;
  const title = needs
    ? stage === "More information"
      ? "Update your document"
      : "Verify your identity"
    : approved
      ? "Verification complete"
      : rejected
        ? "Verification unsuccessful"
        : matching
          ? "We’re checking your details"
          : "Your KYC is in progress";
  const message = approved
    ? "Your identity has been verified."
    : rejected
      ? "Please contact the bank for help with the next steps."
      : matching && !hasEvidence
        ? "We’re confirming your information before you submit a document."
        : "We’ve received your KYC evidence. No further action is needed right now.";
  const Icon = approved ? ShieldCheck : rejected ? CircleAlert : Clock3;
  return (
    <main className={styles.page}>
      <div className="page-brand">
        <BrandLogo />
      </div>
      <ol className={styles.steps} aria-label="Verification progress">
        {["Your details", "Documents", "Review"].map((text, i) => (
          <li
            key={text}
            aria-current={i === step && !approved ? "step" : undefined}
            className={
              i < step || approved
                ? styles.done
                : i === step
                  ? styles.current
                  : ""
            }
          >
            <span>{i < step || approved ? <Check size={16} /> : i + 1}</span>
            {text}
          </li>
        ))}
      </ol>
      <section className={styles.panel}>
        <div className={styles.body}>
          <div className={styles.tag}>
            <ShieldCheck size={17} />
            Identity verification
          </div>
          <h1 aria-live="polite">{title}</h1>
          {needs ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              {data.request && <p className={styles.request}>{data.request}</p>}
              <p>
                Choose one document to verify your{" "}
                {data.kind === "Organisation" ? "business" : "identity"}.
              </p>
              <button
                type="button"
                className={styles.refresh}
                onClick={() =>
                  setNotice(
                    "DigiLocker is a preview. Choose a sample document below to continue.",
                  )
                }
              >
                DigiLocker (demo)
              </button>
              {notice && <p role="status">{notice}</p>}
              <fieldset disabled={busy}>
                <legend>Document type</legend>
                {options
                  .filter(
                    (o) =>
                      data.kind === "Organisation" ||
                      o.label !== "Registration certificate",
                  )
                  .map((o) => (
                    <label key={o.label}>
                      <o.icon size={23} />
                      <span>
                        <b>{o.label}</b>
                        <small>{o.hint}</small>
                      </span>
                      <input
                        required
                        type="radio"
                        name="document"
                        checked={label === o.label}
                        onChange={() => select(o.label)}
                      />
                    </label>
                  ))}
              </fieldset>
              <button className={styles.submit} disabled={!label || busy}>
                {busy ? "Submitting…" : "Submit for review"}
                <ArrowRight size={18} />
              </button>
            </form>
          ) : (
            <div className={styles.result}>
              <Icon size={35} />
              <p>{message}</p>
              {receivedDocuments.map((document, index) => (
                <b key={index}>
                  <FileCheck2 size={18} />
                  {document.label} received
                </b>
              ))}
              {!approved && !rejected && retry}
            </div>
          )}
          {data.account_status && (
            <dl
              className={styles.statusSummary}
              aria-label="Application status"
              aria-live="polite"
            >
              <dt>KYC status</dt>
              <dd>{stage}</dd>
              <dt>Account opening</dt>
              <dd>{data.account_status}</dd>
              <dt>Application reference</dt>
              <dd>{data.application_id}</dd>
              {data.account_reference && (
                <>
                  <dt>Demo account reference</dt>
                  <dd>{data.account_reference}</dd>
                </>
              )}
            </dl>
          )}
          {error && (
            <div role="alert">
              {error} {retry}
            </div>
          )}
        </div>
        <aside className={styles.side}>
          <div className={styles.art} aria-hidden="true">
            <div>
              <IdCard size={106} strokeWidth={1.2} />
              <ShieldCheck size={54} />
            </div>
          </div>
          <h2>{needs ? "Before you submit" : "Verification details"}</h2>
          <p>
            {needs
              ? "Your details have been carried over from account opening. You don’t need to enter them again."
              : "Your status is linked to the details you provided during account opening."}
          </p>
          <div className={styles.name}>
            Verifying for<strong>{data.name}</strong>
          </div>
          <p className={styles.note}>
            Simulation only. Use sample documents for this demo.
          </p>
        </aside>
      </section>
    </main>
  );
}
