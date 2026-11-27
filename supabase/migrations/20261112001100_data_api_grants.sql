-- New Supabase projects require explicit Data API grants. Existing RLS policies
-- still determine which rows each caller can read and write.
grant usage on schema public to anon, authenticated, service_role;

grant select on public.settings, public.projects, public.project_images,
  public.testimonials, public.faqs, public.product_media to anon;
-- The earlier migrations grant only the public columns of sections, products
-- and product_variants. Keep those column-level grants.

grant select, insert, update, delete on public.profiles, public.sections,
  public.settings, public.media, public.projects, public.project_images,
  public.testimonials, public.faqs, public.threads, public.messages, public.products,
  public.product_variants, public.product_media, public.customer_addresses,
  public.favorites, public.coupons to authenticated;
grant select, insert, update on public.customers to authenticated;
grant select, insert on public.audit_log, public.stock_movements to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.coupon_redemptions to authenticated;

grant select, insert, update on public.profiles, public.threads, public.messages,
  public.orders to service_role;
grant select, insert, update, delete on public.coupons to service_role;
grant select on public.product_variants, public.media_categories,
  public.coupon_redemptions to service_role;
grant insert on public.stock_movements to service_role;
grant usage on sequence public.order_number_seq to service_role;

grant execute on function public.is_staff(), public.is_admin() to authenticated;
grant execute on function public.media_category_key(text) to authenticated, service_role;
