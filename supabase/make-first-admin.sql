-- Run AFTER creating your own login under Authentication > Users in Supabase.
-- Replace the email address, then run this in the SQL Editor.
update public.users set role = 'admin' where email = 'you@example.com' returning email, role;
