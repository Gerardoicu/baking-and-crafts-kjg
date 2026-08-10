alter table product_families
    add column normalized_name varchar(120),
    add column created_at timestamp with time zone,
    add column updated_at timestamp with time zone;

update product_families
set normalized_name = lower(display_name),
    created_at = current_timestamp,
    updated_at = current_timestamp;

alter table product_families
    alter column normalized_name set not null,
    alter column created_at set not null,
    alter column updated_at set not null,
    add constraint uq_product_families_normalized_name unique (normalized_name),
    add constraint chk_product_families_normalized_name_not_blank check (length(trim(normalized_name)) > 0),
    add constraint chk_product_families_updated_after_created check (updated_at >= created_at);

create table product_images (
    id uuid primary key,
    product_id uuid not null unique references products (id),
    content bytea not null,
    content_type varchar(32) not null,
    original_filename varchar(255),
    size_bytes bigint not null,
    created_at timestamp with time zone not null,
    updated_at timestamp with time zone not null,
    constraint chk_product_images_content_type check (content_type in ('image/jpeg', 'image/png', 'image/webp')),
    constraint chk_product_images_size_bytes check (size_bytes > 0 and size_bytes <= 5242880),
    constraint chk_product_images_updated_after_created check (updated_at >= created_at)
);

create table product_presentations (
    id uuid primary key,
    product_id uuid not null references products (id),
    label varchar(120) not null,
    normalized_label varchar(120) not null,
    current_price numeric(12,2) not null,
    active boolean not null,
    created_at timestamp with time zone not null,
    updated_at timestamp with time zone not null,
    constraint uq_product_presentations_product_label unique (product_id, normalized_label),
    constraint chk_product_presentations_label_not_blank check (length(trim(label)) > 0),
    constraint chk_product_presentations_normalized_label_not_blank check (length(trim(normalized_label)) > 0),
    constraint chk_product_presentations_current_price_positive check (current_price > 0 and current_price = round(current_price, 2)),
    constraint chk_product_presentations_updated_after_created check (updated_at >= created_at)
);

create index idx_product_presentations_product_id on product_presentations (product_id);
create index idx_product_presentations_active on product_presentations (active);

create table clients (
    id uuid primary key,
    name varchar(160) not null,
    normalized_name varchar(160) not null,
    phone varchar(40) not null,
    normalized_phone varchar(32) not null unique,
    birthday date not null,
    active boolean not null,
    created_at timestamp with time zone not null,
    updated_at timestamp with time zone not null,
    constraint chk_clients_name_not_blank check (length(trim(name)) > 0),
    constraint chk_clients_normalized_name_not_blank check (length(trim(normalized_name)) > 0),
    constraint chk_clients_phone_not_blank check (length(trim(phone)) > 0),
    constraint chk_clients_normalized_phone_not_blank check (length(trim(normalized_phone)) > 0),
    constraint chk_clients_updated_after_created check (updated_at >= created_at)
);

create index idx_clients_active on clients (active);
create index idx_clients_normalized_name on clients (normalized_name);
create index idx_clients_normalized_phone on clients (normalized_phone);

create table client_addresses (
    id uuid primary key,
    client_id uuid not null references clients (id),
    label varchar(80),
    address_text varchar(500) not null,
    sort_order integer not null,
    active boolean not null,
    created_at timestamp with time zone not null,
    updated_at timestamp with time zone not null,
    constraint chk_client_addresses_address_text_not_blank check (length(trim(address_text)) > 0),
    constraint chk_client_addresses_sort_order_positive check (sort_order > 0),
    constraint chk_client_addresses_updated_after_created check (updated_at >= created_at)
);

create index idx_client_addresses_client_id on client_addresses (client_id);

create table quotations (
    id uuid primary key,
    client_id uuid not null references clients (id),
    quotation_number varchar(15) unique,
    status varchar(16) not null,
    current_revision integer not null,
    draft_validity_days integer not null,
    draft_deposit_percent numeric(5,2) not null,
    draft_notes varchar(1000),
    version bigint not null,
    created_at timestamp with time zone not null,
    updated_at timestamp with time zone not null,
    constraint chk_quotations_status check (status in ('DRAFT', 'ISSUED')),
    constraint chk_quotations_revision_positive check (current_revision > 0),
    constraint chk_quotations_validity_days_positive check (draft_validity_days > 0),
    constraint chk_quotations_deposit_percent check (draft_deposit_percent >= 0 and draft_deposit_percent <= 100 and draft_deposit_percent = round(draft_deposit_percent, 2)),
    constraint chk_quotations_updated_after_created check (updated_at >= created_at)
);

create index idx_quotations_client_id on quotations (client_id);
create index idx_quotations_status on quotations (status);
create index idx_quotations_quotation_number on quotations (quotation_number);

create table quotation_draft_lines (
    id uuid primary key,
    quotation_id uuid not null references quotations (id),
    presentation_id uuid not null references product_presentations (id),
    quantity integer not null,
    customization_note varchar(500),
    sort_order integer not null,
    constraint chk_quotation_draft_lines_quantity_positive check (quantity > 0),
    constraint chk_quotation_draft_lines_sort_order_positive check (sort_order > 0)
);

create index idx_quotation_draft_lines_quotation_id on quotation_draft_lines (quotation_id);
create index idx_quotation_draft_lines_presentation_id on quotation_draft_lines (presentation_id);

create table quotation_number_sequences (
    year integer primary key,
    last_value integer not null,
    constraint chk_quotation_number_sequences_year check (year >= 2000),
    constraint chk_quotation_number_sequences_last_value check (last_value >= 0)
);

create table quotation_versions (
    id uuid primary key,
    quotation_id uuid not null references quotations (id),
    quotation_number varchar(15) not null,
    revision integer not null,
    issued_at timestamp with time zone not null,
    expires_on date not null,
    client_name varchar(160) not null,
    client_phone varchar(40) not null,
    client_birthday date not null,
    deposit_percent numeric(5,2) not null,
    subtotal numeric(12,2) not null,
    total numeric(12,2) not null,
    deposit_amount numeric(12,2) not null,
    notes varchar(1000),
    constraint uq_quotation_versions_quotation_revision unique (quotation_id, revision),
    constraint uq_quotation_versions_number_revision unique (quotation_number, revision),
    constraint chk_quotation_versions_revision_positive check (revision > 0),
    constraint chk_quotation_versions_deposit_percent check (deposit_percent >= 0 and deposit_percent <= 100 and deposit_percent = round(deposit_percent, 2)),
    constraint chk_quotation_versions_amounts_nonnegative check (subtotal >= 0 and total >= 0 and deposit_amount >= 0),
    constraint chk_quotation_versions_amounts_scale check (subtotal = round(subtotal, 2) and total = round(total, 2) and deposit_amount = round(deposit_amount, 2))
);

create index idx_quotation_versions_quotation_id on quotation_versions (quotation_id);
create index idx_quotation_versions_quotation_number on quotation_versions (quotation_number);

create table quotation_version_lines (
    id uuid primary key,
    version_id uuid not null references quotation_versions (id),
    product_name varchar(120) not null,
    presentation_label varchar(120) not null,
    quantity integer not null,
    unit_price numeric(12,2) not null,
    line_total numeric(12,2) not null,
    customization_note varchar(500),
    sort_order integer not null,
    constraint chk_quotation_version_lines_quantity_positive check (quantity > 0),
    constraint chk_quotation_version_lines_prices_nonnegative check (unit_price >= 0 and line_total >= 0),
    constraint chk_quotation_version_lines_prices_scale check (unit_price = round(unit_price, 2) and line_total = round(line_total, 2)),
    constraint chk_quotation_version_lines_sort_order_positive check (sort_order > 0)
);

create index idx_quotation_version_lines_version_id on quotation_version_lines (version_id);
