import { RunTestView } from "@/views/run-test";

export const metadata = { title: "Run a test" };

export default async function MainnetRunTestPage(props: PageProps<"/test">) {
  const { service, type, busy } = await props.searchParams;
  return (
    <RunTestView
      network="mainnet"
      preselected={typeof service === "string" ? service : undefined}
      preselectedType={typeof type === "string" ? type : undefined}
      busy={typeof busy === "string" ? busy : undefined}
    />
  );
}
