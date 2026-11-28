-- Temporarily enabled so the database could download data/kea/kcet_2025.json from GitHub
-- (commit 569ec1e) and load the KEA 2025 cutoffs. Dropped again in the next migration.
create extension if not exists http with schema extensions;
