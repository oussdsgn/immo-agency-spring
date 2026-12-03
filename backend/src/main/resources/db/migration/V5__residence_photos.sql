-- Photo importée par l'administrateur pour une résidence (remplace la photo proposée).
-- residences.photo vaut alors « custom-<horodatage> », ce qui versionne l'adresse de l'image.
create table residence_photos (
    residence_id uuid primary key references residences (id) on delete cascade,
    content_type varchar(20) not null,
    data bytea not null,
    updated_at timestamptz not null
);
