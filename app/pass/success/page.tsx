import type { Metadata } from "next";
import PassSuccess from "@/components/PassSuccess";

export const metadata: Metadata = { title: "Pass confirmed" };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  return <PassSuccess sessionId={session_id ?? ""} />;
}
