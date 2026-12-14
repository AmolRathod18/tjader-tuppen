-- Ship the frontend that no longer calls this RPC before applying this migration.
revoke execute on function public.email_exists_in_auth(text) from public, anon, authenticated;
notify pgrst, 'reload schema';
