-- IMMO Agency — schéma initial (PostgreSQL).
-- Les entités JPA (package com.immoagency.entity) correspondent à ces tables ;
-- Hibernate valide le schéma au démarrage (ddl-auto=validate), Flyway le crée.

create table users (
    id              uuid primary key,
    email           varchar(254) not null unique,
    password_hash   varchar(100) not null,
    full_name       varchar(120) not null,
    phone           varchar(30),
    role            varchar(20)  not null check (role in ('RESIDENT', 'PENDING_STAFF', 'AGENT', 'ADMIN')),
    pref_report_updates boolean not null default true,
    pref_info_requests  boolean not null default true,
    pref_announcements  boolean not null default true,
    pref_listings       boolean not null default false,
    created_at      timestamptz  not null
);

create table password_reset_tokens (
    id          uuid primary key,
    user_id     uuid not null references users (id) on delete cascade,
    token_hash  varchar(64) not null unique,
    expires_at  timestamptz not null,
    used_at     timestamptz
);

create table residences (
    id              uuid primary key,
    name            varchar(120) not null,
    address         varchar(200) not null default '',
    city            varchar(80)  not null default '',
    manager_name    varchar(120),
    phone           varchar(30),
    email           varchar(254),
    emergency_phone varchar(30),
    guard_phone     varchar(30),
    palette         varchar(20)  not null default 'sand',
    style           varchar(20)  not null default 'block',
    floors          integer      not null default 5 check (floors between 1 and 60),
    created_at      timestamptz  not null
);

create table residence_amenities (
    residence_id uuid not null references residences (id) on delete cascade,
    amenity      varchar(20) not null,
    primary key (residence_id, amenity)
);

create table buildings (
    id           uuid primary key,
    residence_id uuid not null references residences (id) on delete cascade,
    name         varchar(60) not null,
    unique (residence_id, name)
);

create table units (
    id          uuid primary key,
    building_id uuid not null references buildings (id) on delete restrict,
    floor       integer,
    number      varchar(20) not null,
    area_sqm    numeric(7, 2),
    rooms       integer,
    access_code varchar(8) not null unique,
    created_at  timestamptz not null,
    unique (building_id, number)
);

create table memberships (
    id         uuid primary key,
    user_id    uuid not null references users (id) on delete cascade,
    unit_id    uuid not null references units (id) on delete cascade,
    occupancy  varchar(10) not null check (occupancy in ('OWNER', 'TENANT')),
    created_at timestamptz not null,
    unique (user_id, unit_id)
);

create table technicians (
    id         uuid primary key,
    name       varchar(120) not null,
    trade      varchar(30)  not null,
    phone      varchar(30),
    company    varchar(120),
    active     boolean      not null default true,
    created_at timestamptz  not null
);

-- Numéros de signalement : SR-AAAA-NNNN
create sequence report_number_seq start 1;

create table reports (
    id                      uuid primary key,
    number                  bigint       not null unique,
    unit_id                 uuid         not null references units (id) on delete restrict,
    resident_id             uuid         not null references users (id) on delete restrict,
    category                varchar(20)  not null,
    title                   varchar(80)  not null,
    description             varchar(1000) not null,
    location                varchar(20)  not null,
    urgency                 varchar(10)  not null,
    status                  varchar(20)  not null,
    assignee_id             uuid references technicians (id) on delete set null,
    scheduled_at            timestamptz,
    feedback_rating         integer check (feedback_rating between 1 and 5),
    feedback_comment        varchar(500),
    feedback_at             timestamptz,
    resident_activity_kind  varchar(10),
    resident_activity_at    timestamptz,
    resolved_at             timestamptz,
    created_at              timestamptz  not null,
    updated_at              timestamptz  not null
);
create index reports_unit_idx on reports (unit_id);
create index reports_updated_idx on reports (updated_at desc);

create table report_events (
    id              uuid primary key,
    report_id       uuid        not null references reports (id) on delete cascade,
    status          varchar(20) not null,
    note            varchar(500),
    source          varchar(10) not null,
    actor_id        uuid references users (id) on delete set null,
    technician_name varchar(250),
    scheduled_at    timestamptz,
    at              timestamptz not null
);
create index report_events_report_idx on report_events (report_id);

create table report_messages (
    id              uuid primary key,
    report_id       uuid          not null references reports (id) on delete cascade,
    author_kind     varchar(10)   not null,
    author_id       uuid references users (id) on delete set null,
    author_name     varchar(120)  not null,
    body            varchar(1000) not null,
    info_request    boolean       not null default false,
    at              timestamptz   not null
);
create index report_messages_report_idx on report_messages (report_id);

create table report_photos (
    id           uuid primary key,
    report_id    uuid         not null references reports (id) on delete cascade,
    message_id   uuid references report_messages (id) on delete set null,
    name         varchar(200) not null,
    content_type varchar(20)  not null,
    size_bytes   integer      not null,
    data         bytea        not null,
    added_kind   varchar(10)  not null,
    added_by     uuid references users (id) on delete set null,
    at           timestamptz  not null
);
create index report_photos_report_idx on report_photos (report_id);

create table announcements (
    id           uuid primary key,
    residence_id uuid          not null references residences (id) on delete cascade,
    title_fr     varchar(120)  not null,
    title_ar     varchar(120)  not null,
    body_fr      varchar(2000) not null,
    body_ar      varchar(2000) not null,
    important    boolean       not null default false,
    published_at timestamptz   not null
);

create table notifications (
    id              uuid primary key,
    user_id         uuid        not null references users (id) on delete cascade,
    type            varchar(30) not null,
    report_id       uuid references reports (id) on delete cascade,
    unit_id         uuid references units (id) on delete cascade,
    status          varchar(20),
    announcement_id uuid references announcements (id) on delete cascade,
    read            boolean     not null default false,
    at              timestamptz not null
);
create index notifications_user_idx on notifications (user_id, at desc);

create table listings (
    id             uuid primary key,
    title_fr       varchar(160)  not null,
    title_ar       varchar(160)  not null,
    description_fr varchar(2000) not null,
    description_ar varchar(2000) not null,
    kind           varchar(10)   not null,
    transaction    varchar(10)   not null,
    city           varchar(80)   not null,
    district       varchar(80),
    area_sqm       numeric(7, 2),
    rooms          integer,
    bedrooms       integer,
    price          numeric(14, 2),
    palette        varchar(20)   not null default 'sand',
    style          varchar(20)   not null default 'block',
    floors         integer       not null default 4,
    published      boolean       not null default true,
    created_at     timestamptz   not null
);

create table listing_features (
    listing_id uuid not null references listings (id) on delete cascade,
    feature    varchar(20) not null,
    primary key (listing_id, feature)
);

create table interest_requests (
    id                uuid primary key,
    listing_id        uuid not null references listings (id) on delete cascade,
    user_id           uuid references users (id) on delete set null,
    name              varchar(120) not null,
    phone             varchar(30)  not null,
    email             varchar(254),
    message           varchar(800),
    preferred_contact varchar(10)  not null,
    handled           boolean      not null default false,
    at                timestamptz  not null
);
