import { NextRequest, NextResponse } from "next/server";
import { handleBillStackWebhook } from "@/lib/funding";
import { getBillStackWebhookSignatureFailure, isBillStackEnabled } from "@/lib/services/billstack";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!isBillStackEnabled()) {
    return NextResponse.json({ status: false, message: "BillStack webhook is not configured." }, { status: 503 });
  }
  const rawBody = await req.text();
  const failure = getBillStackWebhookSignatureFailure({
    rawBody,
    timestamp: req.headers.get("x-wiaxy-timestamp"),
    signature: req.headers.get("x-wiaxy-signature-256"),
  });
  if (failure) {
    console.warn(`[billstack-webhook] signature rejected reason=${failure}`);
    return NextResponse.json({ status: false, message: "Invalid webhook signature." }, { status: 401 });
  }
  try {
    const result = await handleBillStackWebhook(rawBody);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    console.error("[billstack-webhook] handler failed", error instanceof Error ? error.message : "Unknown handler error");
    return NextResponse.json({ status: false, message: "Unable to process the BillStack payment. Please retry." }, { status: 503 });
  }
}
