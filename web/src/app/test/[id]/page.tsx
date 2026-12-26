import type { Metadata } from "next";
import { testMetadata } from "@/lib/test-meta";
import { TestStatusView } from "@/views/test-status";

export async function generateMetadata(props: PageProps<"/test/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  return testMetadata("mainnet", id);
}

export default async function MainnetTestPage(props: PageProps<"/test/[id]">) {
  const { id } = await props.params;
  return <TestStatusView network="mainnet" id={id} />;
}
