-- Hides five bags whose photos show a famous designer's emblem.
-- They stay in the database (and in old orders) but no longer show in the shop.
-- Run once in the Supabase SQL Editor. To show one again: set active = true for its id.
update public.products
   set active = false
 where id in ('bag4', 'bag22', 'bag29', 'bag35', 'bag40');
