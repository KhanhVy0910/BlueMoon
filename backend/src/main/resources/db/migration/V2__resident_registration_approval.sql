-- Blue Moon - Bo sung luong dang ky tai khoan cu dan va phe duyet thu cong

alter table users add column approval_status varchar(20) not null default 'APPROVED';
alter table users add column requested_apartment_code varchar(20);
alter table users add column requested_id_number varchar(30);
alter table users add column rejection_reason varchar(255);
alter table users add column approved_by bigint;
alter table users add column approved_at timestamp;

alter table users add constraint fk_users_approved_by
    foreign key (approved_by) references users(id) on delete set null;

alter table users add constraint ck_users_approval_status
    check (approval_status in ('PENDING', 'APPROVED', 'REJECTED'));

create index idx_users_approval_status on users(approval_status);

