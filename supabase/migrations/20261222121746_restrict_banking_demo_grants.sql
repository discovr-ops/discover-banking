/*
# Restrict browser grants for banking demo tables

1. Modified Tables
- `demo_accounts`
  - Removes all browser grants; only `service_role` can read it for server-side login verification.
- `bank_transactions`
  - Keeps browser read access for the seeded demo account and removes browser insert, update, and delete access.
- `support_messages`
  - Keeps authenticated read and customer-message insert access and removes anonymous access plus browser update and delete access.

2. Security
- Revokes default Data API grants that could otherwise make tables writable even when policies are narrow.
- Adds explicit deny policies for read-only transaction writes and browser access to credentials.

3. Important Notes
- The browser never receives password hashes or account credential rows.
- Transaction history remains immutable demonstration data.
- Support conversation history remains append-only from the browser.
*/

REVOKE ALL ON public.demo_accounts FROM anon, authenticated;
GRANT SELECT ON public.demo_accounts TO service_role;

DROP POLICY IF EXISTS "Browser cannot read demo accounts" ON public.demo_accounts;
CREATE POLICY "Browser cannot read demo accounts"
ON public.demo_accounts FOR SELECT
TO anon, authenticated
USING (false);

DROP POLICY IF EXISTS "Browser cannot insert demo accounts" ON public.demo_accounts;
CREATE POLICY "Browser cannot insert demo accounts"
ON public.demo_accounts FOR INSERT
TO anon, authenticated
WITH CHECK (false);

DROP POLICY IF EXISTS "Browser cannot update demo accounts" ON public.demo_accounts;
CREATE POLICY "Browser cannot update demo accounts"
ON public.demo_accounts FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Browser cannot delete demo accounts" ON public.demo_accounts;
CREATE POLICY "Browser cannot delete demo accounts"
ON public.demo_accounts FOR DELETE
TO anon, authenticated
USING (false);

REVOKE INSERT, UPDATE, DELETE ON public.bank_transactions FROM anon, authenticated;

DROP POLICY IF EXISTS "Browser cannot insert demo transactions" ON public.bank_transactions;
CREATE POLICY "Browser cannot insert demo transactions"
ON public.bank_transactions FOR INSERT
TO anon, authenticated
WITH CHECK (false);

DROP POLICY IF EXISTS "Browser cannot update demo transactions" ON public.bank_transactions;
CREATE POLICY "Browser cannot update demo transactions"
ON public.bank_transactions FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Browser cannot delete demo transactions" ON public.bank_transactions;
CREATE POLICY "Browser cannot delete demo transactions"
ON public.bank_transactions FOR DELETE
TO anon, authenticated
USING (false);

REVOKE ALL ON public.support_messages FROM anon;
REVOKE UPDATE, DELETE ON public.support_messages FROM authenticated;