export const PASSWORD_RECOVERY_PATH = "/reset-password";

export async function requestPasswordRecovery(auth, email, origin) {
  try {
    // Account-specific outcomes intentionally share exactly the same public message.
    await auth.resetPasswordForEmail(email, { redirectTo: new URL(PASSWORD_RECOVERY_PATH, origin).href });
    return "requested";
  } catch {
    // Also keep unexpected SDK failures indistinguishable from account-specific failures.
    return typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "requested";
  }
}

export async function openPasswordRecovery(location, history, createClient) {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const access = fragment.get("access_token");
  const refresh = fragment.get("refresh_token");
  if (location.hash || location.search) history.replaceState(history.state, "", location.pathname);
  if (fragment.get("type") !== "recovery" || !access || !refresh) return null;
  try {
    const { auth } = createClient();
    const { data, error } = await auth.setSession({ access_token: access, refresh_token: refresh });
    return !error && data?.session ? auth : null;
  } catch {
    return null;
  }
}
