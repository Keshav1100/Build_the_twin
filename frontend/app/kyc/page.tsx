import Verification from "@/components/customer/Verification";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ case_id?: string | string[] }>;
}) {
  const { case_id } = await searchParams;
  return (
    <Verification
      key={String(case_id)}
      caseId={typeof case_id === "string" ? case_id : ""}
    />
  );
}
