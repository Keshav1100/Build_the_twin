export const roles = {
  maker: "KYC Maker",
  checker: "KYC Checker",
  auditor: "KYC Auditor",
  manager: "Branch Manager",
  customer: "Customer",
};
export type Role = keyof typeof roles;
export type Case = {
  id: string;
  name?: string;
  kind: string;
  stage: string;
  request?: string;
  account_status?: string;
  account_reference?: string | null;
  party_id?: string;
  application_id: string;
  created: string;
  maker: string;
  branch: string;
  risk?: string;
  match?: string;
  documents?: { label: string; reference: string; status: string }[];
  history?: { action: string; actor: string; reason: string; at: string }[];
  checks?: Record<string, string>;
  candidates?: { id: string; name: string; reason: string }[];
};
export async function api<T>(
  role: Role | "origin",
  path: string,
  body?: object,
): Promise<T> {
  const res = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-Demo-Actor": role },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok)
    throw Error(
      res.status === 403
        ? "Access denied"
        : (await res.json().catch(() => null))?.detail ||
            "Cannot reach the Group 1 service. Check the backend and retry.",
    );
  return res.json();
}
