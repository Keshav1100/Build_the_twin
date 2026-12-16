import AccountOpening from "@/components/customer/AccountOpening";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const openingId =
    typeof id === "string" && /^[a-f0-9-]{36}$/i.test(id) ? id : undefined;
  return <AccountOpening key={openingId} openingId={openingId} />;
}
