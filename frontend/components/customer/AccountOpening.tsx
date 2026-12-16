"use client";

import BrandLogo from "@/components/BrandLogo";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, UserRound } from "lucide-react";
import { api } from "@/lib/api";
import styles from "./verification.module.css";
import wizard from "./account-opening.module.css";

type Opening = { id: string; case_id: string | null };
type Kind = "Individual" | "Organisation";
type Fields = Record<string, string>;
const savedKey = "mirai:last-opening";
const entityTypes = [
  "Private Limited Company",
  "Public Limited Company",
  "LLP",
  "Partnership Firm",
  "Sole Proprietorship",
  "Other Registered Entity",
];
const genders = ["Woman", "Man", "Non-binary", "Other", "Prefer not to say"];
const steps = ["Setup", "Details", "Documents", "Review"];

function Select({
  name,
  label,
  options,
  value,
}: {
  name: string;
  label: string;
  options: string[];
  value?: string;
}) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={value || ""} required>
        <option value="" disabled>
          Select {label.toLowerCase()}
        </option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

export default function AccountOpening({ openingId }: { openingId?: string }) {
  const router = useRouter();
  const requestId = useRef<string | null>(null);
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const [last, setLast] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<Kind | "">("");
  const [setup, setSetup] = useState<Fields>({});
  const [details, setDetails] = useState<Fields>({});
  const [sameAddress, setSameAddress] = useState(true);
  const [documents, setDocuments] = useState<
    Record<string, { name: string; reference: string }>
  >({});
  const [showDigiLockerNote, setShowDigiLockerNote] = useState(false);
  const business = kind === "Organisation";
  const primaryAddressLabel = business
    ? "Registered address"
    : "Residential address";
  const address = (prefix = "") => ({
    line1: details[prefix + "line1"],
    line2: details[prefix + "line2"] || null,
    city: details[prefix + "city"],
    state: details[prefix + "state"],
    pin_code: details[prefix + "pin_code"],
  });
  const labels = {
    identity_reference: business
      ? "Registration or entity proof"
      : "Identity proof",
    address_reference: business ? "Registered address proof" : "Address proof",
  };
  const registrationLabel =
    setup.entity_type === "LLP"
      ? "LLPIN (demo)"
      : setup.entity_type?.includes("Limited Company")
        ? "Company registration / CIN (demo)"
        : setup.entity_type === "Partnership Firm"
          ? "Partnership deed reference (demo)"
          : setup.entity_type === "Sole Proprietorship"
            ? "Business licence or registration reference (demo)"
            : "Entity registration reference (demo)";

  useEffect(() => {
    setLast(localStorage.getItem(savedKey) || "");
  }, []);
  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  function route(result: Opening) {
    localStorage.setItem(savedKey, result.id);
    setLast(result.id);
    if (result.case_id)
      router.replace("/kyc?case_id=" + encodeURIComponent(result.case_id));
    else router.push("/account-opening?id=" + encodeURIComponent(result.id));
  }

  async function openingRequest(run: () => Promise<Opening>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      route(await run());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function start(resume = false) {
    void openingRequest(() => {
      if (resume)
        return api<Opening>(
          "customer",
          "account-openings/" + encodeURIComponent(last),
        );
      requestId.current ??= crypto.randomUUID();
      return api<Opening>("customer", "account-openings", {
        request_id: requestId.current,
      });
    });
  }

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(
      Array.from(form, ([key, value]) => [key, String(value).trim()]),
    );
    if (step === 0) setSetup(values);
    if (step === 1) setDetails((previous) => ({ ...previous, ...values }));
    if (step === 2 && Object.keys(labels).some((key) => !documents[key])) {
      setError("Choose both supporting documents before continuing.");
      return;
    }
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    void openingRequest(() =>
      api<Opening>("customer", `account-openings/${openingId}/details`, {
        kind,
        product: setup.product,
        ...(business
          ? {
              legal_name: details.legal_name,
              trade_name: details.trade_name || null,
              entity_type: setup.entity_type,
              registration_number: details.registration_number,
              industry: details.industry,
              signatory_name: details.signatory_name,
              signatory_role: details.signatory_role,
            }
          : {
              full_name: [details.first_name, details.last_name].join(" "),
              date_of_birth: details.date_of_birth,
              gender: details.gender,
              occupation: details.occupation,
              nationality: details.nationality,
              employer: details.employer || null,
            }),
        email: details.email,
        mobile: "+91" + details.mobile,
        aadhaar_number: details.aadhaar_number,
        pan_number: details.pan_number.toUpperCase(),
        address: address(),
        communication_same_as_primary: sameAddress,
        communication_address: address(sameAddress ? "" : "communication_"),
        documents: Object.fromEntries(
          Object.entries(documents).map(([key, doc]) => [key, doc.reference]),
        ),
      }),
    );
  }

  function choose(kind: Kind) {
    setKind(kind);
    setSetup({});
    setDetails({});
    setSameAddress(true);
    setDocuments({});
  }

  const input = (
    name: string,
    label: string,
    props: React.ComponentProps<"input"> = {},
  ) => (
    <label>
      {label}
      <input
        name={name}
        defaultValue={details[name] || ""}
        required
        maxLength={160}
        {...props}
      />
    </label>
  );
  const group = (title: string, children: ReactNode) => (
    <fieldset>
      <legend>{title}</legend>
      <div className={wizard.fields}>{children}</div>
    </fieldset>
  );
  const addressFields = (prefix = "") => (
    <>
      {input(prefix + "line1", "Street address", { minLength: 2 })}
      {input(prefix + "line2", "Address line 2 (optional)", {
        required: false,
        minLength: 2,
      })}
      {input(prefix + "city", "City", { minLength: 2 })}
      {input(prefix + "state", "State", { minLength: 2 })}
      {input(prefix + "pin_code", "PIN code", {
        inputMode: "numeric",
        pattern: "[1-9][0-9]{5}",
      })}
    </>
  );
  const title = !openingId
    ? "Open an account"
    : [
        "Choose your application type",
        business ? "Business information" : "Personal information",
        "KYC documents",
        "Review your application",
      ][step];

  return (
    <main className={styles.page}>
      <div className="page-brand">
        <BrandLogo />
      </div>
      {openingId && (
        <ol className={wizard.progress} aria-label="Application progress">
          {steps.map((name, index) => (
            <li
              key={name}
              aria-current={index === step ? "step" : undefined}
              className={index < step ? wizard.completed : undefined}
            >
              <span>{index + 1}</span>
              {name}
            </li>
          ))}
        </ol>
      )}
      <section className={styles.panel}>
        <div className={wizard.body}>
          <h1 ref={heading} tabIndex={-1}>
            {title}
          </h1>
          {!openingId ? (
            <>
              <p>
                Apply as an individual or a business and track your KYC status.
              </p>
              <button
                type="button"
                className={styles.submit}
                disabled={busy}
                onClick={() => start()}
              >
                Start new application <ArrowRight size={18} />
              </button>
              {last && (
                <button
                  type="button"
                  className={styles.refresh}
                  disabled={busy}
                  onClick={() => start(true)}
                >
                  Resume or check status
                </button>
              )}
              {error && (
                <p role="alert" className={wizard.error}>
                  {error}
                </p>
              )}
            </>
          ) : (
            <form key={step} onSubmit={advance}>
              {step === 0 && (
                <>
                  <fieldset>
                    <legend>Who is applying?</legend>
                    <div className={wizard.choices}>
                      <label>
                        <input
                          type="radio"
                          name="category"
                          value="Individual"
                          checked={kind === "Individual"}
                          onChange={() => choose("Individual")}
                          required
                        />
                        <UserRound size={20} />
                        Individual
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="category"
                          value="Organisation"
                          checked={business}
                          onChange={() => choose("Organisation")}
                          required
                        />
                        <Building2 size={20} />
                        Business
                      </label>
                    </div>
                  </fieldset>
                  {kind && (
                    <div key={kind} className={wizard.fields}>
                      <Select
                        name="product"
                        label="Account type"
                        options={business ? ["Current"] : ["Savings", "Salary"]}
                        value={setup.product}
                      />
                      {business && (
                        <Select
                          name="entity_type"
                          label="Legal entity type"
                          options={entityTypes}
                          value={setup.entity_type}
                        />
                      )}
                    </div>
                  )}
                </>
              )}
              {step === 1 && (
                <>
                  {business ? (
                    <>
                      {group(
                        "Legal entity",
                        <>
                          {input("legal_name", "Legal business name", {
                            minLength: 2,
                          })}
                          {input("trade_name", "Trade name (optional)", {
                            required: false,
                            minLength: 2,
                          })}
                          {input("registration_number", registrationLabel, {
                            minLength: 2,
                          })}
                          {input("industry", "Industry / nature of business", {
                            minLength: 2,
                          })}
                        </>,
                      )}
                      {group(
                        "Authorised representative",
                        <>
                          {input("signatory_name", "Representative full name", {
                            minLength: 2,
                          })}
                          <Select
                            name="signatory_role"
                            label="Representative role"
                            options={[
                              "Director",
                              "Partner",
                              "Proprietor",
                              "Authorised signatory",
                            ]}
                            value={details.signatory_role}
                          />
                        </>,
                      )}
                    </>
                  ) : (
                    <>
                      {group(
                        "Applicant details",
                        <>
                          {input("first_name", "First name", { maxLength: 79 })}
                          {input("last_name", "Last name", { maxLength: 79 })}
                          {input("date_of_birth", "Date of birth", {
                            type: "date",
                            min: "1900-01-01",
                          })}
                          {input("nationality", "Nationality", {
                            minLength: 2,
                          })}
                          {input("occupation", "Occupation", { minLength: 2 })}
                          {setup.product === "Salary" &&
                            input("employer", "Employer name", {
                              minLength: 2,
                            })}
                        </>,
                      )}
                      <fieldset>
                        <legend>Gender</legend>
                        <div className={wizard.choices}>
                          {genders.map((gender) => (
                            <label key={gender}>
                              <input
                                type="radio"
                                name="gender"
                                value={gender}
                                defaultChecked={details.gender === gender}
                                required
                              />
                              {gender}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    </>
                  )}
                  {group(
                    business ? "Business contact" : "Contact details",
                    <>
                      {input("email", "Email address", { type: "email" })}
                      {input("mobile", "Mobile number (+91)", {
                        type: "tel",
                        inputMode: "numeric",
                        pattern: "[6-9][0-9]{9}",
                      })}
                    </>,
                  )}
                  {group(
                    "Identity and tax details",
                    <>
                      {input(
                        "aadhaar_number",
                        business
                          ? "Representative Aadhaar number"
                          : "Aadhaar number",
                        {
                          inputMode: "numeric",
                          maxLength: 12,
                          pattern: "[0-9]{12}",
                          placeholder: "000000000000",
                        },
                      )}
                      {input(
                        "pan_number",
                        business ? "Business PAN number" : "PAN number",
                        {
                          autoCapitalize: "characters",
                          maxLength: 10,
                          pattern: "[A-Za-z]{5}[0-9]{4}[A-Za-z]",
                          placeholder: "ZZZPZ0000Z",
                        },
                      )}
                      <p>
                        Use fictional Aadhaar and PAN numbers for this demo.
                      </p>
                    </>,
                  )}
                  {group(primaryAddressLabel, addressFields())}
                  <fieldset>
                    <legend>Communication address</legend>
                    <label className={wizard.addressToggle}>
                      <input
                        type="checkbox"
                        checked={sameAddress}
                        onChange={(event) => {
                          const form = event.currentTarget.form;
                          if (form && event.currentTarget.checked) {
                            const saved = Object.fromEntries(
                              [...new FormData(form)].filter(([key]) =>
                                key.startsWith("communication_"),
                              ),
                            ) as Fields;
                            setDetails((previous) => ({
                              ...previous,
                              ...saved,
                            }));
                          }
                          setSameAddress(event.currentTarget.checked);
                        }}
                      />
                      Use the same {primaryAddressLabel.toLowerCase()}
                    </label>
                    <p>Use this address for account correspondence.</p>
                    {!sameAddress && (
                      <div className={wizard.fields}>
                        {addressFields("communication_")}
                      </div>
                    )}
                  </fieldset>
                </>
              )}
              {step === 2 && (
                <>
                  <p>
                    Choose two sample files (PDF, JPG or PNG, up to 10 MB each).
                    The demo records document references.
                  </p>
                  {group(
                    "Supporting documents",
                    Object.entries(labels).map(([key, label]) => (
                      <label key={key}>
                        {label}
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            setError("");
                            if (
                              !file.size ||
                              file.size > 10 * 1024 * 1024 ||
                              !/\.(pdf|jpe?g|png)$/i.test(file.name)
                            ) {
                              setError(
                                "Choose a non-empty PDF, JPG or PNG up to 10 MB.",
                              );
                              event.target.value = "";
                              setDocuments(
                                ({ [key]: removed, ...remaining }) => remaining,
                              );
                              return;
                            }
                            setDocuments((previous) => ({
                              ...previous,
                              [key]: {
                                name: file.name,
                                reference:
                                  "SIM-" + crypto.randomUUID().toUpperCase(),
                              },
                            }));
                          }}
                        />
                        {documents[key] && (
                          <small>Selected: {documents[key].name}</small>
                        )}
                      </label>
                    )),
                  )}
                  <button
                    type="button"
                    className={styles.refresh}
                    onClick={() => setShowDigiLockerNote(true)}
                  >
                    DigiLocker (demo)
                  </button>
                  {showDigiLockerNote && (
                    <p role="status">
                      Choose sample files to continue this demo.
                    </p>
                  )}
                </>
              )}
              {step === 3 && (
                <dl className={wizard.summary}>
                  <dt>Application</dt>
                  <dd>
                    {business ? "Business" : "Individual"} / {setup.product}{" "}
                    account
                  </dd>
                  {business && (
                    <>
                      <dt>Legal entity</dt>
                      <dd>{setup.entity_type}</dd>
                    </>
                  )}
                  <dt>Applicant</dt>
                  <dd>
                    {business
                      ? details.legal_name
                      : [details.first_name, details.last_name].join(" ")}
                  </dd>
                  {!business && (
                    <>
                      <dt>Gender</dt>
                      <dd>{details.gender}</dd>
                    </>
                  )}
                  <dt>Contact</dt>
                  <dd>
                    {details.email} / +91 {details.mobile}
                  </dd>
                  <dt>{business ? "Representative Aadhaar" : "Aadhaar"}</dt>
                  <dd>•••• •••• {details.aadhaar_number.slice(-4)}</dd>
                  <dt>{business ? "Business PAN" : "PAN"}</dt>
                  <dd>••••••{details.pan_number.slice(-4).toUpperCase()}</dd>
                  <dt>{primaryAddressLabel}</dt>
                  <dd>{Object.values(address()).filter(Boolean).join(", ")}</dd>
                  <dt>Communication address</dt>
                  <dd>
                    {Object.values(address(sameAddress ? "" : "communication_"))
                      .filter(Boolean)
                      .join(", ")}
                    {sameAddress && (
                      <div>Same as {primaryAddressLabel.toLowerCase()}.</div>
                    )}
                  </dd>
                  {Object.entries(labels).map(([key, label]) => (
                    <div key={key}>
                      <dt>{label}</dt>
                      <dd>{documents[key]?.name}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {error && (
                <p role="alert" className={wizard.error}>
                  {error}
                </p>
              )}
              <div className={wizard.actions}>
                {step > 0 && (
                  <button
                    type="button"
                    className={styles.refresh}
                    disabled={busy}
                    onClick={() => {
                      setError("");
                      setStep(step - 1);
                    }}
                  >
                    Back
                  </button>
                )}
                <button className={styles.submit} disabled={busy}>
                  {busy
                    ? "Submitting…"
                    : [
                        "Continue",
                        "Continue to KYC",
                        "Review application",
                        "Submit application",
                      ][step]}{" "}
                  <ArrowRight size={18} />
                </button>
              </div>
            </form>
          )}
        </div>
        <aside className={styles.side}>
          <Building2 size={36} aria-hidden="true" />
          <h2>
            {setup.product ? setup.product + " account" : "Application guide"}
          </h2>
          <p>
            {business
              ? "Have the legal entity details, authorised representative, and registered address ready."
              : "Have your personal, contact, and residential details ready."}
          </p>
          <p>
            Use fictional information. The Mumbai demo team reviews submitted
            applications.
          </p>
        </aside>
      </section>
    </main>
  );
}
