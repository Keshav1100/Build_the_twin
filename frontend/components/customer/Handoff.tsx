import { useState } from "react";
import { api, Case } from "@/lib/api";
export default function Handoff({
  onStart,
}: {
  onStart: (id: string) => void;
}) {
  const [error, set] = useState(""),
    [busy, wait] = useState(false);
  async function start() {
    wait(true);
    try {
      const n = crypto
        .getRandomValues(new Uint32Array(1))[0]
        .toString(16)
        .padStart(8, "0")
        .toUpperCase();
      const c = await api<Case>("origin", "kyc-cases", {
        user_id: "customer-01",
        application_id: "APP-" + n,
        name: "Demo-" + n + " Rao",
        identifier: "SIM-" + n,
        kind: "Individual",
      });
      onStart(c.id);
    } catch (e) {
      set((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="handoff">
      <div>
        <h2>Group 2 handoff</h2>Start a new application with simulated applicant
        details. {error}
      </div>
      <button disabled={busy} className="primary" onClick={start}>
        Continue to KYC
      </button>
    </section>
  );
}
