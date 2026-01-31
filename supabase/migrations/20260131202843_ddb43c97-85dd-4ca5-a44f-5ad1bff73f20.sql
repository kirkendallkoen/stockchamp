-- Create options table for puts and calls
CREATE TABLE public.options (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  ticker TEXT NOT NULL,
  company_name TEXT NOT NULL,
  option_type TEXT NOT NULL CHECK (option_type IN ('CALL', 'PUT')),
  strike_price NUMERIC NOT NULL,
  premium NUMERIC NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  expiration_date TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'EXERCISED', 'EXPIRED', 'SOLD')),
  purchase_price NUMERIC NOT NULL,
  sold_price NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.options ENABLE ROW LEVEL SECURITY;

-- RLS policies for options
CREATE POLICY "Users can view their own options" 
ON public.options 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own options" 
ON public.options 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own options" 
ON public.options 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own options" 
ON public.options 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_options_updated_at
BEFORE UPDATE ON public.options
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Make profiles username visible for leaderboard (add policy for public read of limited fields)
-- Create a view for leaderboard that only exposes safe data
CREATE OR REPLACE VIEW public.leaderboard_profiles AS
SELECT 
  id,
  user_id,
  username,
  avatar_url,
  cash_balance,
  created_at
FROM public.profiles;

-- Allow everyone to read the leaderboard view
CREATE POLICY "Anyone can view leaderboard profiles"
ON public.profiles
FOR SELECT
USING (true);

-- Reset all user data: clear holdings, transactions, options, reset cash to $1000
DELETE FROM public.holdings;
DELETE FROM public.transactions;
UPDATE public.profiles SET cash_balance = 1000.00, updated_at = now();