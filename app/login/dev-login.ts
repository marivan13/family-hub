"use server";

import { redirect } from "next/navigation";
import { isDevLoginAllowed } from "@/lib/dev-login";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Instant local sign-in for the single email in DEV_LOGIN_EMAIL.
// Never runs in production (NODE_ENV !== development) and never for
// any other email — even if someone tampers with the form.
export async function devLogin() {
  if (!isDevLoginAllowed()) {
    return { error: "Dev login is only available in local development." };
  }

  const allowedEmail = process.env.DEV_LOGIN_EMAIL?.trim().toLowerCase();
  if (!allowedEmail) {
    return { error: "DEV_LOGIN_EMAIL is not set in .env.local." };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      error:
        "SUPABASE_SERVICE_ROLE_KEY is not set. Copy it from Supabase → Project Settings → API → service_role.",
    };
  }

  try {
    const admin = createAdminClient();

    // Ensure the user exists (first-time local use).
    const { data: listed } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const existing = listed?.users.find(
      (user) => user.email?.toLowerCase() === allowedEmail,
    );

    if (!existing) {
      const { error: createError } = await admin.auth.admin.createUser({
        email: allowedEmail,
        email_confirm: true,
      });
      if (createError) return { error: createError.message };
    }

    // Generate a one-time magic-link token without sending an email.
    const { data: linkData, error: linkError } =
      await admin.auth.admin.generateLink({
        type: "magiclink",
        email: allowedEmail,
      });

    if (linkError || !linkData?.properties?.hashed_token) {
      return { error: linkError?.message ?? "Could not generate login token." };
    }

    // Exchange the token for a real session in cookies (same as clicking the email link).
    const supabase = await createClient();
    const { error: verifyError } = await supabase.auth.verifyOtp({
      type: "email",
      token_hash: linkData.properties.hashed_token,
    });

    if (verifyError) return { error: verifyError.message };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Dev login failed.",
    };
  }

  redirect("/");
}
