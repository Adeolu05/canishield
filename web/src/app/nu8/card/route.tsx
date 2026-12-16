// Live share card: GET /nu8/card?f=wide|square|story (PNG). Extra query
// parameters (the page adds ?b=<blocks left>) only vary the URL, so social
// sites that cache previews by URL fetch a fresh card as the count drops.
import { type NextRequest } from "next/server";
import { isCardFormat } from "@/lib/card-formats";
import { NU8_MAINNET_HEIGHT } from "@/lib/nu8";
import { nu8Card } from "@/lib/nu8-card";
import { readNu8 } from "@/lib/nu8-data";

export async function GET(request: NextRequest) {
  const f = request.nextUrl.searchParams.get("f");
  const format = isCardFormat(f) ? f : "wide";
  return nu8Card(format, await readNu8("mainnet", NU8_MAINNET_HEIGHT));
}
