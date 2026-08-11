alter table quotation_draft_lines
    add column quoted_unit_price numeric(12,2);

update quotation_draft_lines draft_line
set quoted_unit_price = presentation.current_price
from product_presentations presentation
where presentation.id = draft_line.presentation_id;

alter table quotation_draft_lines
    alter column quoted_unit_price set not null,
    add constraint chk_quotation_draft_lines_quoted_unit_price_nonnegative check (quoted_unit_price >= 0),
    add constraint chk_quotation_draft_lines_quoted_unit_price_scale check (quoted_unit_price = round(quoted_unit_price, 2));

alter table quotation_version_lines
    add column presentation_id uuid references product_presentations (id);

create index idx_quotation_version_lines_presentation_id on quotation_version_lines (presentation_id);
