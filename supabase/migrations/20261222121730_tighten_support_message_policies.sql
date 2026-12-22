/*
# Tighten support message write permissions

1. Modified Tables
- `support_messages`
  - Customer sessions may insert only messages marked `customer`.
  - Service-side staff access may read and write support messages through `service_role`.
  - Browser sessions cannot update or delete conversation history.

2. Security
- Replaces the insert policy with a sender-restricted policy.
- Adds explicit deny policies for browser updates and deletes.
- Grants service-side read and insert access without exposing the table to `anon`.

3. Important Notes
- A support response is an operator action and must be written by a trusted server-side staff workflow.
- Conversation history is append-only for the browser to protect the audit trail.
*/

DROP POLICY IF EXISTS "Create own support messages" ON public.support_messages;
CREATE POLICY "Create own customer messages"
ON public.support_messages FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND sender = 'customer');

DROP POLICY IF EXISTS "Browser cannot update support messages" ON public.support_messages;
CREATE POLICY "Browser cannot update support messages"
ON public.support_messages FOR UPDATE
TO authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Browser cannot delete support messages" ON public.support_messages;
CREATE POLICY "Browser cannot delete support messages"
ON public.support_messages FOR DELETE
TO authenticated
USING (false);

GRANT SELECT, INSERT ON public.support_messages TO service_role;