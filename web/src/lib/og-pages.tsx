// Link-preview cards that need the database: the board, a service, a test receipt.
import { boardCard, receiptCard, serviceCard, testCard } from "./cards";
import { publishedDeposits } from "./deposit-checks";
import { depositSummary, newestDeposit } from "./deposit-core";
import { readinessOf } from "./evidence";
import { ADDRESS_TYPE_LABEL, POOL_LABEL } from "./labels";
import { formatAmount, type NetworkId } from "./network";
import { OUTCOME_VISUAL, verdictFor } from "./present";
import { officialRule, officialSentence } from "./official";
import { getBoard, getServiceDetail, getTest } from "./queries";
import { isPublishedReceipt } from "./receipt-meta";

export async function boardOgImage(network: NetworkId) {
  const { rows, counts, total } = await getBoard(network);
  return boardCard({ network, total, proven: counts.ironwood, tiles: rows.map((r) => ({ slug: r.service.slug, verdict: r.readiness })) });
}

export async function serviceOgImage(network: NetworkId, slug: string) {
  const detail = await getServiceDetail(network, slug);
  if (!detail) return boardOgImage(network);
  const visible = [...detail.communityReports, ...detail.listings];
  const verdict = readinessOf(detail.tests, visible);
  const v = verdictFor(verdict, detail.tests, visible, new Date(), detail.research);
  // A published deposit check is evidence too: one line under the verdict, as on the service page.
  const deposit = newestDeposit(await publishedDeposits(network, detail.service.id).catch(() => []));
  const summary = deposit ? depositSummary(deposit) : null;
  const rule = verdict === "untested" ? officialRule(detail.service.slug, network) : null;
  return serviceCard({
    network,
    slug: detail.service.slug,
    name: detail.service.name,
    verdict,
    detail: rule ? officialSentence(rule, detail.service.name) : v.detail,
    deposits: summary?.status,
  });
}

/** A test's receipt. Only a published result is drawn, by the same rule as its title (receipt-meta.ts). */
export async function receiptOgImage(network: NetworkId, id: string) {
  const row = await getTest(network, id).catch(() => null);
  if (!row || !isPublishedReceipt(row.test) || !row.test.receivedPool) return testCard(network);
  const { test, service } = row;
  const pool = row.test.receivedPool;
  const rows: [string, string][] = [["Sent to", ADDRESS_TYPE_LABEL[test.addressType]]];
  if (test.receivedHeight != null) rows.push(["Block", test.receivedHeight.toLocaleString("en-US")]);
  if (test.receivedAmountZat != null) rows.push(["Amount", formatAmount(test.receivedAmountZat, network)]);
  return receiptCard({ network, name: service.name, pool: POOL_LABEL[pool], tone: OUTCOME_VISUAL[pool].tone, rows });
}
