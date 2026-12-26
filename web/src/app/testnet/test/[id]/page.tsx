import type { Metadata } from "next";
import { testMetadata } from "@/lib/test-meta";
import { TestStatusView } from "@/views/test-status";

export async function generateMetadata(props: PageProps<"/testnet/test/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  return testMetadata("testnet", id);
}

export default async function TestnetTestPage(props: PageProps<"/testnet/test/[id]">) {
  const { id } = await props.params;
  return <TestStatusView network="testnet" id={id} />;
}
