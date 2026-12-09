begin;

-- Public seller profile fields only. No private phone/email data belongs here.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
    check (char_length(btrim(display_name)) between 2 and 120),
  seller_type text not null
    check (seller_type in ('landlord', 'agent', 'developer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9-]+$'),
  seller_id uuid references public.profiles (id) on delete cascade,
  seller_display_name text,
  is_demo boolean not null default false,

  purpose text not null
    check (purpose in ('sale', 'rent')),
  property_type text not null
    check (property_type in ('Apartment', 'House', 'Development')),
  availability text not null default 'ready'
    check (availability in ('ready', 'offplan')),
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'pending_review', 'approved', 'rejected', 'archived')),

  title text not null
    check (char_length(btrim(title)) between 5 and 180),
  tagline text
    check (tagline is null or char_length(tagline) <= 180),
  description text not null default '',
  highlights text[] not null default '{}'::text[]
    check (cardinality(highlights) <= 12),
  location text not null,
  county text not null default 'Nairobi',

  price_kes numeric(14, 2)
    check (price_kes is null or price_kes >= 0),
  price_period text
    check (price_period is null or price_period in ('one_time', 'month')),
  price_suffix text,
  bedrooms smallint
    check (bedrooms is null or bedrooms between 0 and 50),
  bathrooms smallint
    check (bathrooms is null or bathrooms between 0 and 50),
  area_sqm numeric(10, 2)
    check (area_sqm is null or area_sqm >= 0),

  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint listing_price_period_matches_purpose check (
    price_period is null
    or (purpose = 'rent' and price_period = 'month')
    or (purpose = 'sale' and price_period = 'one_time')
  ),
  constraint approved_listing_has_owner_or_is_demo check (
    publication_status <> 'approved' or seller_id is not null or is_demo
  ),
  constraint demo_listing_has_display_name check (
    not is_demo or seller_display_name is not null
  )
);

create table public.property_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  storage_path text not null,
  alt_text text not null,
  sort_order smallint not null default 0 check (sort_order >= 0),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique (listing_id, sort_order)
);

create unique index property_images_one_primary_per_listing_idx
  on public.property_images (listing_id)
  where is_primary;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  sender_name text not null
    check (char_length(btrim(sender_name)) between 2 and 120),
  sender_contact text not null
    check (char_length(btrim(sender_contact)) between 5 and 200),
  message text not null
    check (char_length(btrim(message)) between 1 and 4000),
  inquiry_type text not null default 'question'
    check (inquiry_type in ('question', 'viewing')),
  preferred_date date,
  preferred_time text
    check (preferred_time is null or preferred_time in ('morning', 'afternoon', 'evening')),
  status text not null default 'new'
    check (status in ('new', 'read', 'responded', 'closed')),
  created_at timestamptz not null default now(),
  constraint inquiry_viewing_preferences_match_type check (
    inquiry_type = 'viewing'
    or (preferred_date is null and preferred_time is null)
  )
);

create index listings_public_browse_idx
  on public.listings (publication_status, purpose, location);
create index listings_price_kes_idx
  on public.listings (price_kes)
  where publication_status = 'approved';
create index property_images_listing_order_idx
  on public.property_images (listing_id, sort_order);
create index inquiries_listing_created_idx
  on public.inquiries (listing_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger listings_set_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.property_images enable row level security;
alter table public.inquiries enable row level security;

-- Grant only the table operations used by the policies below.
revoke all on table public.profiles, public.listings, public.property_images, public.inquiries
  from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on table public.profiles to anon, authenticated;
grant insert, update on table public.profiles to authenticated;
grant select on table public.listings, public.property_images to anon, authenticated;
grant insert, update, delete on table public.listings, public.property_images to authenticated;
grant insert on table public.inquiries to anon, authenticated;
grant select on table public.inquiries to authenticated;
grant all on table public.profiles, public.listings, public.property_images, public.inquiries to service_role;

-- Profiles expose only display_name and seller_type; private contact details are not stored here.
create policy profiles_public_read
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy profiles_insert_self
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy profiles_update_self
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Visitors see approved inventory; sellers can also see their own records.
create policy listings_public_or_owner_read
  on public.listings for select
  to anon, authenticated
  using (
    publication_status = 'approved'
    or seller_id = (select auth.uid())
  );

-- Sellers may submit drafts or send them for review, but cannot approve their own listings.
create policy listings_insert_own_unpublished
  on public.listings for insert
  to authenticated
  with check (
    seller_id = (select auth.uid())
    and not is_demo
    and publication_status in ('draft', 'pending_review')
  );

create policy listings_update_own_unpublished
  on public.listings for update
  to authenticated
  using (
    seller_id = (select auth.uid())
    and not is_demo
    and publication_status in ('draft', 'pending_review')
  )
  with check (
    seller_id = (select auth.uid())
    and not is_demo
    and publication_status in ('draft', 'pending_review')
  );

create policy listings_delete_own_drafts
  on public.listings for delete
  to authenticated
  using (
    seller_id = (select auth.uid())
    and not is_demo
    and publication_status in ('draft', 'rejected')
  );

create policy property_images_public_or_owner_read
  on public.property_images for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.listings as listing
      where listing.id = property_images.listing_id
        and (
          listing.publication_status = 'approved'
          or listing.seller_id = (select auth.uid())
        )
    )
  );

create policy property_images_insert_own_unpublished
  on public.property_images for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.listings as listing
      where listing.id = property_images.listing_id
        and listing.seller_id = (select auth.uid())
        and not listing.is_demo
        and listing.publication_status in ('draft', 'pending_review')
    )
  );

create policy property_images_update_own_unpublished
  on public.property_images for update
  to authenticated
  using (
    exists (
      select 1
      from public.listings as listing
      where listing.id = property_images.listing_id
        and listing.seller_id = (select auth.uid())
        and not listing.is_demo
        and listing.publication_status in ('draft', 'pending_review')
    )
  )
  with check (
    exists (
      select 1
      from public.listings as listing
      where listing.id = property_images.listing_id
        and listing.seller_id = (select auth.uid())
        and not listing.is_demo
        and listing.publication_status in ('draft', 'pending_review')
    )
  );

create policy property_images_delete_own_unpublished
  on public.property_images for delete
  to authenticated
  using (
    exists (
      select 1
      from public.listings as listing
      where listing.id = property_images.listing_id
        and listing.seller_id = (select auth.uid())
        and not listing.is_demo
        and listing.publication_status in ('draft', 'pending_review', 'rejected')
    )
  );

-- Anyone may submit a short enquiry, but only for a publicly approved listing.
create policy inquiries_insert_for_approved_listings
  on public.inquiries for insert
  to anon, authenticated
  with check (
    status = 'new'
    and exists (
      select 1
      from public.listings as listing
      where listing.id = inquiries.listing_id
        and listing.publication_status = 'approved'
    )
  );

-- Only the listing owner can read the private enquiry; there are no client update/delete policies.
create policy inquiries_read_by_listing_owner
  on public.inquiries for select
  to authenticated
  using (
    exists (
      select 1
      from public.listings as listing
      where listing.id = inquiries.listing_id
        and listing.seller_id = (select auth.uid())
    )
  );

commit;
