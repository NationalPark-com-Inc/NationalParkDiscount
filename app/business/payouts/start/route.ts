import type { NextRequest } from "next/server";
import { goToStripe } from "@/lib/payments/routes";

export const POST = (req: NextRequest) => goToStripe(req);
