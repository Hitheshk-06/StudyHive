/*
  # Security Hardening Migration

  1. Prevent privilege escalation on `profiles`:
     - Users cannot change their own `role` via UPDATE.
     - Direct INSERT must match the email-derived role.
  2. Harden `handle_new_user()` trigger function:
     - Case-insensitive `.edu.in` check (`ILIKE`).
     - Pin `search_path = public` on `SECURITY DEFINER` function.
*/

-- Prevent users from escalating their own role via direct UPDATE
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM profiles p WHERE p.id = auth.uid())
  );

-- Ensure direct profile INSERT cannot spoof role
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id
    AND role = CASE
      WHEN email ILIKE '%.edu.in' THEN 'student'
      ELSE 'teacher'
    END
  );

-- Harden handle_new_user trigger function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role, full_name)
  VALUES (
    new.id,
    new.email,
    CASE
      WHEN new.email ILIKE '%.edu.in' THEN 'student'
      ELSE 'teacher'
    END,
    new.raw_user_meta_data->>'full_name'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
