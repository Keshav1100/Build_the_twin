import Verification from "@/components/customer/Verification";
import AccountOpening from "@/components/customer/AccountOpening";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ case_id?: string | string[] }>;
}) {
  const { case_id } = await searchParams;
  if (case_id === undefined) return <AccountOpening />;
  const id = case_id;
  return (
    <Verification key={String(id)} caseId={typeof id === "string" ? id : ""} />
  );
}
