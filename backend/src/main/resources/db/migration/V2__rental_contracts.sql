alter table rental_contracts add column rent_amount numeric(16, 2) not null default 0;
alter table rental_contracts add column deposit numeric(16, 2) not null default 0;
alter table rental_contracts add column note varchar(500);
alter table rental_contracts add column created_at timestamp not null default current_timestamp;
