import { NextRequest, NextResponse } from "next/server";
import { getProvider } from "@/lib/providers";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string; id: string }> }
) {
  try {
    const { provider, id } = await params;
    const providerInstance = getProvider(provider);
    if (!providerInstance.getSimilar) {
      return NextResponse.json({ success: true, data: [] });
    }

    const similar = await providerInstance.getSimilar(id);
    return NextResponse.json({ success: true, data: similar });
  } catch (error: any) {
    console.error("API Similar Error:", error);
    return NextResponse.json({ success: true, data: [] });
  }
}

