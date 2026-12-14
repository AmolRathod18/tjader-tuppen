import { createClient } from "npm:@supabase/supabase-js@2.117.1";

const configuredOrigins = [
  Deno.env.get("EMPLOYEE_PORTAL_SITE_URL"),
  Deno.env.get("EMPLOYEE_PORTAL_PRODUCTION_URL"),
];
const allowedOrigins = new Set(configuredOrigins.flatMap((value) => {
  if (!value) return [];
  try {
    const url = new URL(value);
    const isLoopback = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
    return (url.protocol === "https:" || isLoopback) && url.origin === value ? [url.origin] : [];
  } catch {
    return [];
  }
}));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  const requestOrigin = req.headers.get('origin');
  const originAllowed = !!requestOrigin && allowedOrigins.has(requestOrigin);
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...(originAllowed ? { "Access-Control-Allow-Origin": requestOrigin! } : {}),
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Vary": "Origin",
  };
  const response = (data: Record<string, unknown>, status = 200) =>
    Response.json(data, { status, headers });

  if (!allowedOrigins.size) return response({ error: "Employee portal invitations are not configured." }, 503);
  if (!originAllowed) return response({ error: "Origin not allowed." }, 403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return response({ error: "Method not allowed." }, 405);
  const authorization = req.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return response({ error: "Sign in as an administrator." }, 401);

  const base = Deno.env.get("SUPABASE_URL")!;
  const auth = { persistSession: false, autoRefreshToken: false };
  const actor = createClient(base, Deno.env.get("SUPABASE_ANON_KEY")!, {
    auth, global: { headers: { Authorization: authorization } },
  });
  const { data: who, error: authError } = await actor.auth.getUser(authorization.slice(7));
  if (authError || !who.user) return response({ error: "Sign in as an administrator." }, 401);
  const { data: isAdmin, error: adminError } = await actor.rpc("is_admin");
  if (adminError || isAdmin !== true) return response({ error: "Administrator access required." }, 403);

  let employeeId: unknown;
  try {
    const body = await req.json();
    if (body.mode !== 'password') return response({ error: 'Refresh the employee portal before creating a login.' }, 400);
    employeeId = body.employeeId;
  } catch {
    return response({ error: "Select an employee." }, 400);
  }
  if (typeof employeeId !== "string" || !uuid.test(employeeId)) return response({ error: "Select an employee." }, 400);
  const backend = createClient(base, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth });

  const { data: employee, error: employeeError } = await backend
    .from("employees").select("id,email,status").eq("id", employeeId).maybeSingle();
  if (employeeError) return response({ error: "Could not read the employee record." }, 503);
  const email = employee?.email?.trim().toLowerCase();
  if (employee?.status !== "Active" || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response({ error: "Add a valid email to an active employee record first." }, 400);
  }

  const { data: uniqueEmail, error: emailError } = await backend.rpc("ep_employee_email_is_unique", { p_employee: employeeId });
  if (emailError) return response({ error: "Could not verify the employee email." }, 503);
  if (uniqueEmail !== true) {
    return response({ error: "This email is shared by employee records. Use a verified email unique to this employee." }, 409);
  }

  // Reserve the employee and email first. No concurrent invitation may attach a
  // second account. The reservation itself does not grant portal access.
  const { error: reservationError } = await backend.from("employee_portal_accounts")
    .insert({ employee_id: employeeId, email });
  if (reservationError) return response({
    error: reservationError.code === "23505"
      ? "An invitation or account already exists for this employee or email."
      : "Unable to start the invitation.",
  }, reservationError.code === "23505" ? 409 : 503);

  const temporaryPassword = crypto.randomUUID() + "aA!7";
  const { data: created, error: createError } = await backend.auth.admin.createUser({
    email, password: temporaryPassword, email_confirm: true,
  });
  const user = created?.user;
  if (createError || !user?.id || user.email?.toLowerCase() !== email) {
    await backend.from("employee_portal_accounts").delete().eq("employee_id", employeeId).eq("email", email).is("auth_user_id", null);
    return response({
      error: "Could not create the employee login. Check whether this email already belongs to an account.",
    }, 409);
  }

  const { data: linked, error: linkError } = await backend.from("employee_portal_accounts")
    .update({ auth_user_id: user.id, must_change_password: true }).eq("employee_id", employeeId).eq("email", email)
    .is("auth_user_id", null).select("employee_id").maybeSingle();
  if (linkError || !linked) {
    // No credentials leave the server unless the employee association was saved.
    const { error: cleanupError } = await backend.auth.admin.deleteUser(user.id);
    if (!cleanupError) {
      await backend.from("employee_portal_accounts").delete().eq("employee_id", employeeId).eq("email", email).is("auth_user_id", null);
    }
    return response({ error: "No credentials were shared. Refresh and check the employee account before retrying." }, 503);
  }
  return response({ email, temporaryPassword });
});
