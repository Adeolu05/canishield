import "server-only";
import { depositService, acceptedOutcomes, liveStatusFor, withdrawalEvidence } from "./queries";
import { liveJson, presentLive } from "./live";
import { publishedDeposits } from "./deposit-checks";
import { outcomeReportsEnabled } from "./network";
import { SITE_URL } from "./site";
import { embedSummary, withdrawalSummary, type EmbedSummary } from "./embed";

/** The before-you-send summary for a mainnet exchange or swap; null for anything else. */
export async function loadEmbed(slug: string): Promise<EmbedSummary | null> {
  const service = await depositService(slug);
  if (!service) return null;
  const [deposits, outcomes, evidence, live] = await Promise.all([
    publishedDeposits("mainnet", service.id),
    acceptedOutcomes("mainnet", service.id),
    withdrawalEvidence("mainnet", service.id),
    liveStatusFor(service.id).catch(() => null), // extra: never breaks the card
  ]);
  const summary = embedSummary({ service, deposits, outcomes, siteUrl: SITE_URL, reportOpen: outcomeReportsEnabled() });
  return { ...summary, withdrawal: withdrawalSummary(evidence.verified, evidence.visible), live: live ? liveJson(presentLive(live, new Date())) : null };
}
