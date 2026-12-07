import type { NextRequest } from "next/server";
import { returnFromStripe } from "@/lib/payments/routes";

export const GET = (req: NextRequest) => returnFromStripe(req);
