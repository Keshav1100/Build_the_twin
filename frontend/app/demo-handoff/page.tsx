"use client";
import BrandLogo from "@/components/BrandLogo";
import Handoff from "@/components/customer/Handoff";
import { useRouter } from "next/navigation";
export default function Demo() {
  const router = useRouter();
  return (
    <main className="wrap">
      <div className="page-brand">
        <BrandLogo />
      </div>
      <h1>Account opening simulator</h1>
      <Handoff
        onStart={(id) => router.push("/kyc?case_id=" + encodeURIComponent(id))}
      />
    </main>
  );
}
