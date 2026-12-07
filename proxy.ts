import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Signed-in areas. The proxy refreshes the Supabase session cookie and sends signed-out
// visitors to sign in. Pages check access again themselves; this is not the only gate.
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const toSignIn = () => {
    const dest = new URL("/sign-in/", request.url);
    dest.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(dest, 303);
  };
  if (!url || !key) return toSignIn();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  if (!data.user) return toSignIn();
  return response;
}

export const config = { matcher: ["/business/:path*", "/admin/:path*"] };
