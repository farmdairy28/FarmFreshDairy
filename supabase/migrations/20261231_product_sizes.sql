-- =============================================================================
-- Product sizes: ½ kg / 1 kg / 2 kg / custom amount, 6 / 12 / 30 eggs...
-- =============================================================================
-- 1. products.size_options (jsonb) holds each product's sizes, set in the admin
--    panel (Products -> edit -> "Sizes"). Empty = sold per unit, exactly as before.
--    Shape: { "options": [{ "id", "label", "amount", "price" }],
--             "default_id": "...",
--             "custom": { "min", "max", "step" } | null }
--    Prices are always read from here by the server when an order is placed.
--
-- 2. products.stock becomes a decimal, so selling ½ kg leaves 9.5 kg in stock.
--    Existing whole numbers are kept as they are.
--
-- Order lines need no change: the size is saved with the product name
-- ("Farm Fresh Desi Ghee (½ kg)"), and quantity stays the number of packs.
--
-- Safe to run more than once. Run it in Supabase -> SQL Editor.
-- =============================================================================

BEGIN;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS size_options jsonb;

ALTER TABLE public.products
  ALTER COLUMN stock TYPE numeric(12, 2) USING stock::numeric;

COMMIT;
