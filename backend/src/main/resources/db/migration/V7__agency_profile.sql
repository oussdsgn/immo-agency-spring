-- Fiche client complète des agences : identité légale, interlocuteur, contrat, logo / photo et documents.
alter table agencies
    add column address varchar(300),
    add column website varchar(200),
    add column legal_name varchar(200),
    add column legal_form varchar(40),
    add column rc_number varchar(40),
    add column nif varchar(40),
    add column nis varchar(40),
    add column tax_article varchar(40),
    add column legal_rep_name varchar(120),
    add column legal_rep_title varchar(80),
    add column contact_name varchar(120),
    add column contact_phone varchar(30),
    add column contact_email varchar(254),
    add column contract_number varchar(60),
    add column contract_plan varchar(60),
    add column contract_start date,
    add column contract_end date,
    add column contract_auto_renew boolean not null default false,
    add column monthly_fee numeric(12, 2),
    add column billing_email varchar(254),
    add column notes varchar(2000),
    add column logo_version bigint,
    add column cover_version bigint;

-- Logo et photo de couverture (une image de chaque type par agence).
create table agency_images (
    id uuid primary key,
    agency_id uuid not null references agencies (id) on delete cascade,
    kind varchar(10) not null,
    content_type varchar(20) not null,
    data bytea not null,
    updated_at timestamptz not null,
    unique (agency_id, kind)
);

-- Documents du dossier client (contrat signé, avenants, registre de commerce, factures…).
create table agency_documents (
    id uuid primary key,
    agency_id uuid not null references agencies (id) on delete cascade,
    name varchar(200) not null,
    category varchar(20) not null,
    content_type varchar(100) not null,
    size_bytes integer not null,
    data bytea not null,
    uploaded_at timestamptz not null,
    uploaded_by varchar(120)
);
create index agency_documents_agency_idx on agency_documents (agency_id);
