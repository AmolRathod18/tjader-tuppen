export const EMPLOYEE_LOGIN_URL = '/login?role=employee';

export async function readEmployeeAccess(client) {
  const { data, error } = await client.rpc('ep_employee_access');
  if (!error) return data;
  if (error.code !== 'PGRST202') throw error;
  // Older development databases verify access through the employee home RPC.
  const legacy = await client.rpc('ep_employee_home');
  if (legacy.error) throw legacy.error;
  return legacy.data ? { must_change_password: false } : null;
}

export async function signInForRole(client, credentials, role) {
  if (role !== 'admin' && role !== 'employee') throw new Error('Invalid role');
  const { data, error } = await client.auth.signInWithPassword(credentials);
  if (error) throw error;
  try {
    if (!data?.user?.id) throw new Error('Sign-in could not be verified');
    if (role === 'employee') {
      const access = await readEmployeeAccess(client);
      if (!access) throw new Error('Employee access not verified');
      return access.must_change_password ? '/employee/setup' : '/employee/dashboard';
    }

    const profile = await client.from('admin_profiles')
      .select('id, role').eq('id', data.user.id).maybeSingle();
    if (profile.error || profile.data?.role !== 'admin') throw new Error('Admin access not verified');
    return '/dashboard';
  } catch (error) {
    await client.auth.signOut({ scope: 'local' });
    throw error;
  }
}