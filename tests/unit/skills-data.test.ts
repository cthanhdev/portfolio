import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CREDENTIALS, EXPERIENCE_MILESTONES, TELEMETRY_ASCII_LOG } from '@data/experience';
import { PROFILE } from '@data/profile';
import { FEATURED_SKILLS, SKILL_CATEGORIES, SKILLS, type TechLogoId } from '@data/skills';

const FORBIDDEN_PLACEHOLDERS = [
  '[DEV_HANDLE]',
  '[YOUR_NAME]',
  '[COMPANY_',
  '[UNIVERSITY_NAME]',
  'dev-handle.dev',
];

const SUPPORTED_TECH_LOGO_IDS: readonly TechLogoId[] = [
  'java',
  'spring-boot',
  'spring-security',
  'python',
  'postgresql',
  'sql',
  'apache-kafka',
  'apache-airflow',
  'apache-spark',
  'docker',
  'github-actions',
  'linux',
  'github',
  'linkedin',
];

describe('skills & identity data integrity', () => {
  it('defines exactly 12 skill slots matching the 4x3 matrix layout', () => {
    expect(SKILLS).toHaveLength(12);
    expect(FEATURED_SKILLS).toHaveLength(6);
  });

  it('has unique IDs, slot codes, and display names across all 12 skills', () => {
    const ids = new Set(SKILLS.map((s) => s.id));
    const slots = new Set(SKILLS.map((s) => s.slot));
    const names = new Set(SKILLS.map((s) => s.name));

    expect(ids.size).toBe(SKILLS.length);
    expect(slots.size).toBe(SKILLS.length);
    expect(names.size).toBe(SKILLS.length);
  });

  it('maps every skill to a valid TechLogo ID and valid category', () => {
    const techLogoSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ui/TechLogo.astro'),
      'utf8',
    );

    for (const skill of SKILLS) {
      expect(SUPPORTED_TECH_LOGO_IDS).toContain(skill.id);
      expect(SKILL_CATEGORIES).toContain(skill.category);
      expect(skill.summary.length).toBeGreaterThan(20);
      expect(skill.highlights.length).toBeGreaterThanOrEqual(2);
      expect(techLogoSource).toContain(`'${skill.id}'`);
    }
  });

  it('contains zero Stitch placeholder strings in profile, skills, and experience data', () => {
    const serialized = JSON.stringify({
      PROFILE,
      SKILLS,
      EXPERIENCE_MILESTONES,
      CREDENTIALS,
      TELEMETRY_ASCII_LOG,
    });

    for (const placeholder of FORBIDDEN_PLACEHOLDERS) {
      expect(serialized).not.toContain(placeholder);
    }

    expect(PROFILE.handle).toBe('cthanhdev');
    expect(PROFILE.name).toBe('Phi Cong Thanh');
    expect(PROFILE.contact.email).toBe('phicongthanh2007@gmail.com');
  });
});
