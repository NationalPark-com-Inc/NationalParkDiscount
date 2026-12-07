"use server";
import { getSql } from "@/lib/db";
import { subscribe, type SignupResult } from "@/lib/signup";

export type SignupState = { result: SignupResult | null };

export async function signupAction(_prev: SignupState, form: FormData): Promise<SignupState> {
  const result = await subscribe(getSql(), {
    email: String(form.get("email") ?? ""),
    destination: String(form.get("destination") ?? "") || null,
    consent: form.get("consent") === "yes",
  });
  return { result };
}
