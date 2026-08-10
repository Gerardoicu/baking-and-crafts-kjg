create table product_families (
    id uuid primary key,
    code varchar(64) not null unique,
    display_name varchar(120) not null unique,
    sort_order integer not null unique,
    active boolean not null,
    constraint chk_product_families_code_lowercase check (code = lower(code)),
    constraint chk_product_families_display_name_not_blank check (length(trim(display_name)) > 0)
);

create table products (
    id uuid primary key,
    family_id uuid not null references product_families (id),
    name varchar(120) not null,
    normalized_name varchar(120) not null,
    description varchar(1000),
    active boolean not null,
    created_at timestamp with time zone not null,
    updated_at timestamp with time zone not null,
    constraint uq_products_family_normalized_name unique (family_id, normalized_name),
    constraint chk_products_name_not_blank check (length(trim(name)) > 0),
    constraint chk_products_normalized_name_not_blank check (length(trim(normalized_name)) > 0),
    constraint chk_products_updated_after_created check (updated_at >= created_at)
);

create index idx_products_family_id on products (family_id);
create index idx_products_active on products (active);
create index idx_products_normalized_name on products (normalized_name);

insert into product_families (id, code, display_name, sort_order, active) values
    ('8c2aa388-ffb4-40bd-8edb-4e046c6b9d65', 'pasteles', 'Pasteles', 10, true),
    ('dc8920f7-f923-45ac-a035-c77e4a9b5083', 'cubiletes', 'Cubiletes', 20, true),
    ('75dc8dc7-e4ea-49b2-9c02-7df176d8f48d', 'cupcakes', 'Cupcakes', 30, true),
    ('fd9d4daa-62fb-4568-bb11-8800f3985fe3', 'galletas', 'Galletas', 40, true),
    ('52c715f5-ef3c-44de-9cd6-1353ab2d62a5', 'roles', 'Roles', 50, true),
    ('676788d4-c70a-4e49-8a44-8d9ce33d2257', 'manualidades-flores-limpiapipas', 'Manualidades: flores de limpiapipas', 60, true);
