alter table access_cards add column card_type varchar(20) not null default 'ELEVATOR';
alter table access_cards add constraint ck_access_cards_card_type check (card_type in ('ELEVATOR', 'VEHICLE'));
update access_cards c set card_type = 'VEHICLE' where exists (
    select 1 from card_assignments a where a.card_id = c.id and a.usage_type in ('PARKING', 'MULTI_PURPOSE')
);
