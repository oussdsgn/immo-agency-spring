-- Suspension d'une agence par l'administrateur (motif interne, visible de l'administration seulement).
alter table agencies add column active boolean not null default true;
alter table agencies add column suspended_at timestamptz;
alter table agencies add column suspension_reason varchar(500);

-- Résidents importés depuis un fichier Excel : compte créé sans mot de passe, activé par le
-- résident lui-même à l'inscription (même e-mail + code de son logement).
alter table users alter column password_hash drop not null;
