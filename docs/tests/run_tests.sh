#!/bin/bash
service postgresql start >/dev/null 2>&1; sleep 2; rm -f /tmp/test_out.txt
set -e
su postgres -c "psql -q -c 'drop database if exists hb_test' -c 'create database hb_test'" >/dev/null
for r in anon authenticated service_role; do su postgres -c "psql -q -c 'drop owned by $r cascade' -c 'drop role if exists $r'" >/dev/null 2>&1 || true; done
cat supabase_stub.sql schema.sql > /tmp/full.sql
su postgres -c "psql -q -v ON_ERROR_STOP=1 -d hb_test -f /tmp/full.sql"
cp test_scenario.sql /tmp/
su postgres -c "psql -q -d hb_test -f /tmp/test_scenario.sql" > /tmp/test_out.txt 2>&1 || true
