-- The fingerprint of the family code, not the code itself. The code is random (about 90 bits), so it cannot be guessed from this.
-- To change the code, add a new migration with a new fingerprint (see README). Never write the code itself in this repository.
insert into settings (key, value) values ('family_code', '5313ab435bc7bab458f1d377ab2badc427f6e93e21ad8d55c5410e0188addc82')
  on conflict (key) do update set value = excluded.value;
