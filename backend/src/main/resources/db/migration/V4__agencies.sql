-- Plusieurs agences : chaque résidence, technicien et bien appartient à une agence ;
-- chaque compte agence (agent, demande d'accès) est rattaché à une agence.
-- Un résident dépend de l'agence de la résidence où il a son logement.
create table agencies (
    id          uuid primary key,
    name        varchar(120) not null unique,
    city        varchar(80)  not null default '',
    phone       varchar(30),
    email       varchar(254),
    created_at  timestamptz  not null
);

-- Les données existantes sont confiées à une première agence.
insert into agencies (id, name, city, created_at)
select gen_random_uuid(), 'Agence Horizon', 'Alger', now()
where exists (select 1 from residences) or exists (select 1 from technicians) or exists (select 1 from listings)
   or exists (select 1 from users where role in ('AGENT', 'PENDING_STAFF'));

alter table residences add column agency_id uuid references agencies (id) on delete restrict;
update residences set agency_id = (select id from agencies limit 1);
alter table residences alter column agency_id set not null;
create index residences_agency_idx on residences (agency_id);

alter table technicians add column agency_id uuid references agencies (id) on delete cascade;
update technicians set agency_id = (select id from agencies limit 1);
alter table technicians alter column agency_id set not null;

alter table listings add column agency_id uuid references agencies (id) on delete cascade;
update listings set agency_id = (select id from agencies limit 1);
alter table listings alter column agency_id set not null;

alter table users add column agency_id uuid references agencies (id) on delete set null;
update users set agency_id = (select id from agencies limit 1) where role in ('AGENT', 'PENDING_STAFF');

-- Annonce : une résidence, ou toutes les résidences d'une agence ; sans agence ni résidence, toutes les agences.
alter table announcements add column agency_id uuid references agencies (id) on delete cascade;
update announcements a set agency_id = coalesce((select r.agency_id from residences r where r.id = a.residence_id), (select id from agencies limit 1));
