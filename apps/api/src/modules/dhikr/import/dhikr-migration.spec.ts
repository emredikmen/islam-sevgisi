import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('026 predefined dhikr constraints',()=>{
  const migration=readFileSync(resolve(__dirname,'../../../../../../database/liquibase/changelog/026-add-predefined-dhikr-code.yaml'),'utf8');
  it('adds a globally unique stable code',()=>{expect(migration).toContain('name: code');expect(migration).toContain('constraintName: uq_dhikrs_code');});
  it('requires code and source for predefined records',()=>{expect(migration).toContain("kind = 'PREDEFINED' AND owner_user_id IS NULL AND source_id IS NOT NULL AND code IS NOT NULL");});
  it('keeps code and source null for custom records',()=>{expect(migration).toContain("kind = 'CUSTOM' AND owner_user_id IS NOT NULL AND source_id IS NULL AND code IS NULL");});
  it('enforces lowercase ASCII kebab-case',()=>expect(migration).toContain("^[a-z0-9]+(-[a-z0-9]+)*$"));
});
