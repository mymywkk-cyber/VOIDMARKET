create type public.app_role as enum ('admin', 'moderator', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.admin_emails (
  email text primary key
);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;

insert into public.admin_emails (email) values ('karar010120@gmail.com');

create or replace function public.grant_admin_on_confirmed_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from public.admin_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role)
    values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.grant_admin_on_confirmed_email() from public, anon, authenticated;

create trigger grant_admin_on_confirmed_email
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.grant_admin_on_confirmed_email();

create table public.products (
  id text primary key default gen_random_uuid()::text,
  category text not null check (category in ('cards', 'tools', 'tiktok')),
  name text not null,
  short text not null default '',
  description text not null default '',
  price integer not null default 0 check (price >= 0),
  price_usd numeric(10,2) not null default 0 check (price_usd >= 0),
  features text[] not null default '{}',
  art_label text not null default '',
  art_value text not null default '',
  art_variant smallint not null default 1 check (art_variant between 1 and 4),
  badge text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
comment on column public.products.price is 'DEPRECATED: replaced by price_usd';
create index products_sort_idx on public.products (sort_order, created_at, id);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Visitors can read products" on public.products
  for select to anon using (true);
create policy "Signed-in users can read products" on public.products
  for select to authenticated using (true);
create policy "Admins can add products" on public.products
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can edit products" on public.products
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete products" on public.products
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

insert into public.products (id, category, name, short, description, price_usd, features, art_label, art_value, art_variant, badge, sort_order) values
('visa-10', 'cards', 'بطاقة فيزا مسبقة الدفع 10$', 'بطاقة فيزا افتراضية للشراء والاشتراكات من الإنترنت.', 'بطاقة فيزا افتراضية مسبقة الدفع برصيد 10 دولار، تستخدمها للشراء من المواقع والاشتراكات. توصلك بيانات البطاقة بعد تأكيد الطلب.', 12, array['تسليم سريع للبيانات', 'تقبلها أغلب المواقع', 'شرح طريقة الاستخدام'], 'VISA', '$10', 4, null, 1),
('visa-25', 'cards', 'بطاقة فيزا مسبقة الدفع 25$', 'رصيد أكبر للاشتراكات والمشتريات الأونلاين.', 'بطاقة فيزا افتراضية مسبقة الدفع برصيد 25 دولار، مناسبة لاشتراكات التطبيقات والمشتريات من الإنترنت.', 28, array['تسليم سريع للبيانات', 'تقبلها أغلب المواقع', 'شرح طريقة الاستخدام'], 'VISA', '$25', 2, 'الأكثر طلباً', 2),
('mastercard-25', 'cards', 'بطاقة ماستر كارد مسبقة الدفع 25$', 'بطاقة ماستر كارد افتراضية للدفع الأونلاين.', 'بطاقة ماستر كارد افتراضية مسبقة الدفع برصيد 25 دولار، للدفع في المتاجر والخدمات على الإنترنت.', 28, array['تسليم سريع للبيانات', 'تقبلها أغلب المواقع', 'شرح طريقة الاستخدام'], 'Mastercard', '$25', 1, null, 3),
('mastercard-50', 'cards', 'بطاقة ماستر كارد مسبقة الدفع 50$', 'رصيد 50 دولار للمشتريات والاشتراكات.', 'بطاقة ماستر كارد افتراضية مسبقة الدفع برصيد 50 دولار، مناسبة للمشتريات الأكبر والاشتراكات السنوية.', 55, array['تسليم سريع للبيانات', 'تقبلها أغلب المواقع', 'شرح طريقة الاستخدام'], 'Mastercard', '$50', 3, null, 4),
('telegram-shop-bot', 'tools', 'بوت تيليجرام للمتاجر', 'بوت جاهز يستقبل طلبات زبائنك على تيليجرام.', 'بوت تيليجرام مكتوب ببايثون يعرض منتجاتك ويستقبل الطلبات ويرسلها إلك مباشرة. يجي مع ملف إعداد بسيط وشرح التشغيل.', 30, array['كود مصدري كامل', 'شرح التشغيل خطوة بخطوة', 'قابل للتعديل'], 'shop_bot.py', 'bot.run()', 1, 'جديد', 5),
('excel-automation', 'tools', 'أداة أتمتة ملفات إكسل', 'تدمج وتنظّف ملفات إكسل بضغطة وحدة.', 'أداة بايثون تدمج عدة ملفات إكسل، تحذف التكرار وترتّب البيانات وتطلع ملف نهائي جاهز.', 18, array['تعمل على ويندوز وماك', 'بدون خبرة برمجية', 'شرح التشغيل خطوة بخطوة'], 'excel_tool.py', 'merge(files)', 2, null, 6),
('pdf-report-generator', 'tools', 'مولّد تقارير PDF', 'يحوّل بياناتك لتقارير PDF مرتبة تلقائياً.', 'سكربت بايثون يقرأ بياناتك من جدول ويطلع تقارير PDF بتصميم مرتب، مع دعم اللغة العربية.', 22, array['يدعم العربية', 'قوالب قابلة للتعديل', 'كود مصدري كامل'], 'report.py', 'to_pdf(data)', 3, null, 7),
('file-organizer', 'tools', 'أداة تنظيم الملفات', 'ترتّب ملفات جهازك حسب النوع والتاريخ.', 'أداة بايثون خفيفة ترتّب الملفات داخل أي مجلد حسب النوع أو التاريخ، وتعيد تسميتها بنمط موحّد.', 9, array['خفيفة وسريعة', 'تعمل على ويندوز وماك', 'شرح التشغيل خطوة بخطوة'], 'organizer.py', 'sort(folder)', 4, null, 8),
('tiktok-100', 'tiktok', 'شحن تيك توك 100 عملة', 'باقة صغيرة لتجربة الهدايا والدعم.', 'شحن 100 عملة تيك توك. توصلك بيانات الشحن بصفحة الطلب بعد تأكيد الدفع.', 1.5, array['تسليم سريع', 'شحن آمن', 'شرح طريقة الاستخدام'], 'TikTok', '100', 1, null, 9),
('tiktok-500', 'tiktok', 'شحن تيك توك 500 عملة', 'باقة مناسبة لدعم صنّاع المحتوى.', 'شحن 500 عملة تيك توك. توصلك بيانات الشحن بصفحة الطلب بعد تأكيد الدفع.', 7, array['تسليم سريع', 'شحن آمن', 'شرح طريقة الاستخدام'], 'TikTok', '500', 2, 'الأكثر طلباً', 10),
('tiktok-1000', 'tiktok', 'شحن تيك توك 1000 عملة', 'ألف عملة للهدايا والبثوث المباشرة.', 'شحن 1000 عملة تيك توك. توصلك بيانات الشحن بصفحة الطلب بعد تأكيد الدفع.', 13.5, array['تسليم سريع', 'شحن آمن', 'شرح طريقة الاستخدام'], 'TikTok', '1,000', 3, null, 11),
('tiktok-5000', 'tiktok', 'شحن تيك توك 5000 عملة', 'أكبر باقة بأفضل سعر للعملة.', 'شحن 5000 عملة تيك توك. توصلك بيانات الشحن بصفحة الطلب بعد تأكيد الدفع.', 65, array['تسليم سريع', 'شحن آمن', 'شرح طريقة الاستخدام'], 'TikTok', '5,000', 4, 'جديد', 12);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  items jsonb not null,
  total integer not null default 0 check (total >= 0),
  amount_usd numeric(10,2) not null check (amount_usd > 0),
  contact text not null default '',
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired')),
  track_id text,
  payment_url text,
  sandbox boolean not null default false,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
comment on column public.orders.total is 'DEPRECATED: replaced by amount_usd';
comment on column public.orders.contact is 'DEPRECATED: delivery happens on the order page from product_codes';
create index orders_created_at_idx on public.orders (created_at desc, id);
create index orders_track_id_idx on public.orders (track_id);
grant select on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Admins can read orders" on public.orders
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.product_codes (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  content text not null check (char_length(content) between 1 and 2000),
  order_id uuid references public.orders(id),
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);
create index product_codes_available_idx on public.product_codes (product_id, created_at, id) where order_id is null;
create index product_codes_order_id_idx on public.product_codes (order_id);
grant select, insert, delete on public.product_codes to authenticated;
grant all on public.product_codes to service_role;
alter table public.product_codes enable row level security;
create policy "Admins read delivery codes" on public.product_codes
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add unsold delivery codes" on public.product_codes
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')) and order_id is null and delivered_at is null);
create policy "Admins delete unsold delivery codes" on public.product_codes
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')) and order_id is null);

create or replace function public.deliver_order(_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item record;
  have integer;
begin
  perform 1 from public.orders where id = _order_id and status = 'paid' for update;
  if not found then
    return;
  end if;
  for item in
    select e->>'id' as product_id, (e->>'qty')::integer as qty
    from public.orders o, jsonb_array_elements(o.items) e
    where o.id = _order_id
  loop
    select count(*) into have from public.product_codes
      where order_id = _order_id and product_id = item.product_id;
    if have < item.qty then
      update public.product_codes set order_id = _order_id, delivered_at = now()
      where id in (
        select id from public.product_codes
        where product_id = item.product_id and order_id is null
        order by created_at, id
        limit item.qty - have
        for update skip locked
      );
    end if;
  end loop;
end;
$$;
revoke all on function public.deliver_order(uuid) from public, anon, authenticated;
grant execute on function public.deliver_order(uuid) to service_role;