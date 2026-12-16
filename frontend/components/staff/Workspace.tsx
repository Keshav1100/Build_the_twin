"use client";
import { useState, useEffect } from "react";
import {
  Layers3,
  Files,
  ScanFace,
  History,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Search,
  Clock3,
  ShieldCheck,
  AlertTriangle,
  Building2,
  SlidersHorizontal,
  Landmark,
} from "lucide-react";
import { api, Case, Role, roles } from "@/lib/api";
import Status from "../kyc/Status";
import Detail from "../kyc/Detail";
import Handoff from "../customer/Handoff";

export default function Workspace({ area }: { area: string }) {
  const customer = area === "customer" || area === "kyc",
    audit = area === "audit",
    identity = area === "identity-resolution";
  const [role, setRole] = useState<Role>(
    customer ? "customer" : audit ? "auditor" : identity ? "checker" : "maker",
  );
  const [rows, setRows] = useState<Case[]>([]),
    [query, search] = useState(""),
    [stage, filter] = useState(""),
    [error, fail] = useState(""),
    [busy, loading] = useState(true),
    [selected, open] = useState(""),
    [revision, refresh] = useState(0),
    [page, go] = useState(0);
  useEffect(() => {
    let active = true;
    loading(true);
    fail("");
    api<Case[]>(role, "kyc-cases")
      .then((r) => {
        if (active) setRows(r);
      })
      .catch((e) => {
        if (active) fail(e.message);
      })
      .finally(() => {
        if (active) loading(false);
      });
    return () => {
      active = false;
    };
  }, [role, revision]);
  const cases = rows.filter((c) => !identity || c.stage === "Identity review");
  const visible = cases.filter(
    (c) =>
      (!stage || c.stage === stage) &&
      [c.name, c.id, c.party_id, c.application_id, c.branch, c.maker]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const count = (s: string) => cases.filter((c) => c.stage === s).length;
  const metrics = [
    { name: "All cases", n: cases.length, icon: Files, color: "blue", key: "" },
    {
      name: "In review",
      n: count("In review"),
      icon: Clock3,
      color: "amber",
      key: "In review",
    },
    {
      name: "Checker review",
      n: count("Checker review"),
      icon: ShieldCheck,
      color: "purple",
      key: "Checker review",
    },
    {
      name: "Escalated",
      n: count("Escalated"),
      icon: AlertTriangle,
      color: "red",
      key: "Escalated",
    },
  ];
  function select(s: string) {
    filter(s);
    go(0);
  }
  const title = customer
    ? "Your KYC applications"
    : audit
      ? "Audit history"
      : identity
        ? "Identity review"
        : role === "manager"
          ? "Branch workload"
          : "Case queue";
  return (
    <>
      <header>
        <div className="wrap top">
          <a className="logo" href="/">
            <Layers3 size={29} strokeWidth={2.6} />
            MIRAI
          </a>
          <span className="product">Customer & KYC</span>
          <nav>
            {customer ? (
              <a className="active" href="/customer">
                Customer portal
              </a>
            ) : (
              <>
                {[
                  ["staff", "Case queue", Files],
                  ["identity-resolution", "Identity review", ScanFace],
                  ["audit", "Audit history", History],
                ].map(([path, label, Icon]) => (
                  <a
                    key={String(path)}
                    className={area === path ? "active" : ""}
                    href={"/" + path}
                  >
                    <Icon size={16} />
                    {String(label)}
                  </a>
                ))}
              </>
            )}
          </nav>
          <a className="switch" href={customer ? "/staff" : "/customer"}>
            {customer ? "Staff" : "Customer"} portal <ArrowUpRight size={15} />
          </a>
        </div>
      </header>
      <main className="wrap">
        <div className="bar">
          <div>
            <div className="eyebrow">
              <span className="dot" />
              SIMULATED DATA <span> / </span> {customer ? "CUSTOMER" : "STAFF"}{" "}
              PORTAL
            </div>
            <h1>{title}</h1>
          </div>
          {area === "staff" ? (
            <label className="role">
              <span className="avatar">
                <Landmark size={18} />
              </span>
              <span>
                Demo role
                <select
                  aria-label="Demo role"
                  value={role}
                  onChange={(e) => {
                    setRows([]);
                    setRole(e.target.value as Role);
                    select("");
                    search("");
                  }}
                >
                  {Object.entries(roles)
                    .filter(([k]) => k !== "customer")
                    .map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                </select>
              </span>
              <ChevronDown size={15} />
            </label>
          ) : (
            <span className="role">{roles[role]}</span>
          )}
        </div>
        {customer && (
          <Handoff
            onStart={(id) => {
              refresh((x) => x + 1);
              open(id);
            }}
          />
        )}
        {!customer && !identity && !audit && (
          <section className="metrics">
            {metrics.map((m) => (
              <button
                key={m.name}
                className={stage === m.key ? "chosen" : ""}
                onClick={() => select(m.key)}
              >
                <span className={"tile " + m.color}>
                  <m.icon size={21} />
                </span>
                <span>
                  {m.name}
                  <strong>{busy || error ? "—" : m.n}</strong>
                </span>
              </button>
            ))}
          </section>
        )}
        <section className="panel">
          <div className="tools">
            <h2>
              {customer
                ? "Applications"
                : identity
                  ? "Possible matches"
                  : audit
                    ? "Case records"
                    : "KYC cases"}{" "}
              <small>{visible.length}</small>
            </h2>
            <label className="search">
              <Search size={17} />
              <input
                aria-label="Search cases"
                placeholder="Search name or reference"
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  go(0);
                }}
              />
            </label>
            <label className="filter">
              <SlidersHorizontal size={15} />
              <select
                aria-label="Status"
                value={stage}
                onChange={(e) => select(e.target.value)}
              >
                <option value="">All statuses</option>
                {Array.from(new Set([...cases.map((c) => c.stage), stage]))
                  .filter(Boolean)
                  .map((s) => (
                    <option key={s}>{s}</option>
                  ))}
              </select>
              <ChevronDown size={14} />
            </label>
            <button
              className="icon"
              aria-label="Refresh cases"
              onClick={() => {
                go(0);
                refresh((x) => x + 1);
              }}
            >
              <RefreshCw size={16} />
            </button>
          </div>
          {busy || error || !visible.length ? (
            <p className="empty" role="status">
              {busy ? "Loading cases…" : error || "No cases match this view."}
            </p>
          ) : (
            <>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>{role === "manager" ? "Assignment" : "Applicant"}</th>
                      <th>Case ID</th>
                      <th>Application</th>
                      <th>Status</th>
                      {!customer && role !== "manager" && <th>Risk</th>}
                      <th>Received</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {visible.slice(page * 8, page * 8 + 8).map((c, i) => (
                      <tr key={c.id} onClick={() => open(c.id)}>
                        <td>
                          <button className="person">
                            <span
                              className={
                                "avatar " +
                                ["blue", "purple", "green", "amber"][i % 4]
                              }
                            >
                              {c.kind === "Organisation" ? (
                                <Building2 size={17} />
                              ) : (
                                c.name
                                  ?.split(" ")
                                  .map((n) => n[0])
                                  .slice(0, 2)
                                  .join("") || "MH"
                              )}
                            </span>
                            <span>
                              {c.name || c.maker}
                              <em>{c.kind}</em>
                            </span>
                          </button>
                        </td>
                        <td className="mono">{c.id}</td>
                        <td>{c.application_id}</td>
                        <td>
                          <Status stage={c.stage} />
                        </td>
                        {!customer && role !== "manager" && (
                          <td className={"risk " + c.risk}>{c.risk}</td>
                        )}
                        <td>
                          {new Date(c.created).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td>
                          <ChevronRight size={16} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <footer>
                <span>
                  Showing {page * 8 + 1}–
                  {Math.min(visible.length, page * 8 + 8)} of {visible.length}
                </span>
                <button disabled={!page} onClick={() => go(page - 1)}>
                  Previous
                </button>
                <button
                  disabled={page * 8 + 8 >= visible.length}
                  onClick={() => go(page + 1)}
                >
                  Next
                </button>
              </footer>
            </>
          )}
        </section>
        {selected && (
          <Detail
            key={selected}
            id={selected}
            role={role}
            close={() => open("")}
            changed={() => {
              go(0);
              refresh((x) => x + 1);
            }}
          />
        )}
      </main>
    </>
  );
}
