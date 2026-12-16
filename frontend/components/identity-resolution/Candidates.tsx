import { Case } from "@/lib/api";
export default function Candidates({ rows }: { rows: Case["candidates"] }) {
  return (
    <label>
      Confirmed record
      <select name="party_id">
        <option value="">Create separate party</option>
        {rows?.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} · {c.reason} · {c.id}
          </option>
        ))}
      </select>
    </label>
  );
}
