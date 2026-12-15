# Password recovery

Admin and employee logins share /forgot-password and /reset-password. Employee first-time setup still uses /employee/setup.

1. In production Supabase Auth, add the exact redirect https://www.tjadersvets.com/reset-password. Keep other redirects intact. Use a separate development project for localhost tests.
2. In Auth > Emails > SMTP Settings, connect the approved provider and verified sender. Enter credentials directly in Supabase, not in source files. SMTP is project-wide and also affects other Auth emails.
3. Keep the recovery email template on Supabase ConfirmationURL (implicit recovery link). Disable the mail provider's click tracking for auth mail.
4. Test with designated admin and employee accounts whose inboxes you control: receipt, HTTPS destination, expired-link handling, successful change, and sign-in with the new password.

The public request message does not confirm account existence or inbox delivery. Diagnose delivery from Auth and mail provider logs.
