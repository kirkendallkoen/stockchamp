-- Ensure new users get a profile row automatically
-- Update the existing function to also set username from signup metadata when available
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, cash_balance, username)
  VALUES (
    NEW.id,
    1000.00,
    COALESCE(NEW.raw_user_meta_data->>'first_name', NULL)
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Create the auth trigger that calls the function (was missing)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'on_auth_user_created'
  ) THEN
    CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();
  END IF;
END;
$$;

-- Add constraints needed for UPSERTs used by trading logic
-- Holdings: allow upsert on (user_id, ticker)
CREATE UNIQUE INDEX IF NOT EXISTS holdings_user_id_ticker_key
  ON public.holdings (user_id, ticker);

-- Watchlist: prevent duplicates + allow future upserts if needed
CREATE UNIQUE INDEX IF NOT EXISTS watchlist_user_id_ticker_key
  ON public.watchlist (user_id, ticker);

-- Optional: make profiles.user_id unique to support ON CONFLICT safely
CREATE UNIQUE INDEX IF NOT EXISTS profiles_user_id_key
  ON public.profiles (user_id);
