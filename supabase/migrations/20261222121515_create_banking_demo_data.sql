/*
# Create banking demo data and scoped support messaging

1. New Tables
- `demo_accounts`
  - Stores only the server-side SHA-256 password hash and non-sensitive account metadata used by the demo login function.
  - No browser role receives access to this table.
- `bank_transactions`
  - Stores the seeded JACK WAGNER transaction history, including dates, descriptions, types, amounts, statuses, and running balances.
  - The records are intentionally read-only demo data.
- `support_messages`
  - Stores customer support conversation messages.
  - Each message belongs to the authenticated anonymous session that created it.

2. Security
- Row Level Security is enabled on every table.
- `demo_accounts` is restricted to `service_role` for server-side credential verification.
- `bank_transactions` exposes only the fixed demo account rows as read-only data to the demo client.
- `support_messages` allows authenticated sessions to read and create only their own messages.
- Realtime is enabled for `support_messages` so new replies can appear in the open conversation.

3. Important Notes
- The seed account stores a password hash rather than the plaintext password.
- The transaction history is demonstration data and must not be treated as a live account ledger.
- Customer support messages remain scoped to the session that created them.
*/

CREATE TABLE IF NOT EXISTS public.demo_accounts (
  user_id text PRIMARY KEY,
  account_holder_name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bank_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_key text NOT NULL,
  transaction_date date NOT NULL,
  description text NOT NULL,
  transaction_type text NOT NULL CHECK (transaction_type IN ('deposit', 'payment', 'withdrawal', 'transfer')),
  amount numeric(14, 2) NOT NULL,
  status text NOT NULL CHECK (status IN ('completed', 'pending', 'declined')),
  running_balance numeric(14, 2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('customer', 'support')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.demo_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.bank_transactions TO anon, authenticated;
GRANT SELECT, INSERT ON public.support_messages TO authenticated;
GRANT SELECT ON public.demo_accounts TO service_role;

DROP POLICY IF EXISTS "Read demo transaction history" ON public.bank_transactions;
CREATE POLICY "Read demo transaction history"
ON public.bank_transactions FOR SELECT
TO anon, authenticated
USING (account_key = 'jack-wagner');

DROP POLICY IF EXISTS "Read own support messages" ON public.support_messages;
CREATE POLICY "Read own support messages"
ON public.support_messages FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Create own support messages" ON public.support_messages;
CREATE POLICY "Create own support messages"
ON public.support_messages FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

INSERT INTO public.demo_accounts (user_id, account_holder_name, password_hash, role)
VALUES ('09052887409', 'JACK WAGNER', 'a524e5685ec5310e2c0960bf12f6d3f7d4193be0014e29f0a5ea79b925aeb899', 'customer')
ON CONFLICT (user_id) DO UPDATE SET
  account_holder_name = EXCLUDED.account_holder_name,
  password_hash = EXCLUDED.password_hash,
  role = EXCLUDED.role;

INSERT INTO public.bank_transactions (account_key, transaction_date, description, transaction_type, amount, status, running_balance)
SELECT * FROM (VALUES
  ('jack-wagner', '2019-12-18'::date, 'Monthly telephone bill', 'payment', 184.00::numeric, 'completed', 15981050.00::numeric),
  ('jack-wagner', '2019-11-28'::date, 'Electricity bill payment', 'payment', 420.00::numeric, 'completed', 15981234.00::numeric),
  ('jack-wagner', '2019-11-06'::date, 'Steve Management', 'deposit', 5000000.00::numeric, 'completed', 15981654.00::numeric),
  ('jack-wagner', '2019-10-15'::date, 'Internet subscription', 'payment', 129.00::numeric, 'completed', 10981654.00::numeric),
  ('jack-wagner', '2019-09-20'::date, 'Maintenance expenses', 'payment', 860.00::numeric, 'completed', 10981783.00::numeric),
  ('jack-wagner', '2019-08-08'::date, 'Chris', 'deposit', 860000.00::numeric, 'completed', 10982643.00::numeric),
  ('jack-wagner', '2019-07-02'::date, 'Household utilities', 'payment', 260.00::numeric, 'completed', 10122643.00::numeric),
  ('jack-wagner', '2018-12-21'::date, 'Monthly telephone bill', 'payment', 178.00::numeric, 'completed', 10122903.00::numeric),
  ('jack-wagner', '2018-06-11'::date, 'Steve Management', 'deposit', 2000000.00::numeric, 'completed', 10123081.00::numeric),
  ('jack-wagner', '2017-09-03'::date, 'Home maintenance', 'payment', 1240.00::numeric, 'completed', 8123081.00::numeric),
  ('jack-wagner', '2016-03-17'::date, 'Electricity bill payment', 'payment', 390.00::numeric, 'completed', 8124321.00::numeric),
  ('jack-wagner', '2015-05-24'::date, 'Internet subscription', 'payment', 116.00::numeric, 'completed', 8124711.00::numeric)
) AS seed(account_key, transaction_date, description, transaction_type, amount, status, running_balance)
WHERE NOT EXISTS (SELECT 1 FROM public.bank_transactions);

CREATE INDEX IF NOT EXISTS bank_transactions_account_date_idx
ON public.bank_transactions (account_key, transaction_date DESC);

CREATE INDEX IF NOT EXISTS support_messages_user_created_idx
ON public.support_messages (user_id, created_at ASC);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'support_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.support_messages;
  END IF;
END $$;