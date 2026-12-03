-- Annonce sans résidence = envoyée à toutes les résidences.
alter table announcements alter column residence_id drop not null;
-- Nombre de résidents notifiés au moment de la publication.
alter table announcements add column recipients integer not null default 0;
-- Photo de la résidence ou du bien (fichier de photos/ dans l’application, ex. « villa-2 »).
alter table residences add column photo varchar(20);
alter table listings add column photo varchar(20);
