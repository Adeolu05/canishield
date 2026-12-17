// The lean list for wallets and apps: every mainnet service with one plain
// verdict. GET /api/v1/services.json
// Download it whole and filter on the device: no request ever names the
// exchange a user is looking at. No cookies, no query parameters, no tracking.
// Everything here is already public on the board and service pages.
import { getResults } from "@/lib/queries";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/site";
import { NU8_MAINNET_HEIGHT } from "@/lib/nu8";
import { VERDICT_MEANING, WALLET_LIST_FORMAT, walletListItems } from "@/lib/wallet-list";

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=3600",
};

export async function GET() {
  try {
    const { summary, verified } = await getResults("mainnet");
    const services = walletListItems(summary.rows, verified, SITE_URL, NU8_MAINNET_HEIGHT);
    return Response.json(
      {
        format: WALLET_LIST_FORMAT,
        source: { name: BRAND.name, url: SITE_URL, docs: `${SITE_URL}/developers` },
        generatedAt: new Date().toISOString(),
        network: "mainnet",
        verdicts: VERDICT_MEANING,
        services,
        license: { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/", attribution: BRAND.compact },
      },
      { headers: HEADERS },
    );
  } catch {
    return Response.json({ error: "The results couldn't be read right now. Try again shortly." }, { status: 503, headers: { ...HEADERS, "Cache-Control": "no-store" } });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: HEADERS });
}
