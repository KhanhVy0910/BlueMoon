alter table invoices drop constraint ck_invoices_issued;

alter table invoices add constraint ck_invoices_issued check (
    (status = 'CANCELLED')
    or (status = 'DRAFT' and issued_at is null)
    or (status in ('ISSUED', 'PARTIALLY_PAID', 'PAID') and issued_at is not null)
);
