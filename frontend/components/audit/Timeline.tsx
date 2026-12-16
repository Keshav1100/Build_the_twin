import { Case } from "@/lib/api";
export default function Timeline({ history }: { history: Case["history"] }) {
  return history?.length ? (
    <section>
      <h3>Case history</h3>
      {history.map((h, i) => (
        <article key={i}>
          <b>{h.action}</b>
          <p>{h.reason}</p>
          <em>
            {h.actor} · {new Date(h.at).toLocaleString("en-GB")}
          </em>
        </article>
      ))}
    </section>
  ) : null;
}
