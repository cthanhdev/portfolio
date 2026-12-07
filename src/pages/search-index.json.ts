import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { PROFILE } from '@data/profile';
import { SKILLS, type TechLogoId } from '@data/skills';

export const prerender = true;

export type SearchItemGroup = 'Pages & Actions' | 'Tech Stack' | 'Projects' | 'Lab Notes';

export interface SearchIndexItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  href: string;
  group: SearchItemGroup;
  iconId?: TechLogoId;
  action?: 'replay-intro';
  tags: string[];
}

export async function buildSearchIndex(): Promise<SearchIndexItem[]> {
  const pageItems: SearchIndexItem[] = [
    {
      id: 'page-home',
      title: 'Home Overview',
      subtitle: '01*/ OVERVIEW · /',
      description: `${PROFILE.name} (${PROFILE.handle}) — ${PROFILE.role}. Selected systems and core stack.`,
      href: '/',
      group: 'Pages & Actions',
      tags: ['home', 'overview', 'cthanhdev', 'portfolio'],
    },
    {
      id: 'page-about',
      title: 'About & Engineering Philosophy',
      subtitle: '02*/ ABOUT & PHILOSOPHY · /about',
      description: `Engineering principles, timeline, and ${PROFILE.education.institution} credentials.`,
      href: '/about',
      group: 'Pages & Actions',
      tags: ['about', 'philosophy', 'hcmcou', 'timeline', 'experience'],
    },
    {
      id: 'page-skills',
      title: 'Tech Stack & Capabilities Matrix',
      subtitle: '03*/ TECH STACK · /skills',
      description: '12 modular technology slots across Backend Runtimes, Data & Messaging, Cloud & DevOps, and Linux.',
      href: '/skills',
      group: 'Pages & Actions',
      tags: ['skills', 'stack', 'matrix', 'capabilities'],
    },
    {
      id: 'page-projects',
      title: 'System Architecture & Projects',
      subtitle: '04*/ PROJECTS · /projects',
      description: 'Production backend architectures, event-driven data pipelines, and sanitized NDA case studies.',
      href: '/projects',
      group: 'Pages & Actions',
      tags: ['projects', 'architecture', 'case studies', 'nda'],
    },
    {
      id: 'page-lab',
      title: 'Engineering Notes & Experiments Lab',
      subtitle: '05*/ BLOG / LAB · /lab',
      description: 'Benchmarks, PostgreSQL WAL tuning experiments, Kafka RFCs, and Docker postmortems.',
      href: '/lab',
      group: 'Pages & Actions',
      tags: ['lab', 'blog', 'rfc', 'postmortem', 'benchmarks'],
    },
    {
      id: 'page-contact',
      title: 'Terminal Contact & Direct Channels',
      subtitle: '06*/ CONTACT · /contact',
      description: `Send an encrypted dispatch or reach ${PROFILE.contact.email} directly.`,
      href: '/contact',
      group: 'Pages & Actions',
      tags: ['contact', 'email', 'hire', 'walkthrough'],
    },
    {
      id: 'page-resume',
      title: 'Printable Resume / CV',
      subtitle: 'DOC // RESUME · /resume',
      description: `Printable Sky-Tech Editorial CV and downloadable PDF for ${PROFILE.name}.`,
      href: '/resume',
      group: 'Pages & Actions',
      tags: ['resume', 'cv', 'pdf', 'print'],
    },
    {
      id: 'action-replay-intro',
      title: 'Replay Intro Boot Gate',
      subtitle: 'ACTION // MOTION_ENGINE · 2.5D Aperture',
      description: 'Re-trigger the Anime.js v4 Boot Preloader and 2.5D Aperture reveal on the home route.',
      href: '/?intro=1',
      group: 'Pages & Actions',
      action: 'replay-intro',
      tags: ['intro', 'boot', 'gate', 'replay', 'animejs', 'aperture'],
    },
  ];

  const skillItems: SearchIndexItem[] = SKILLS.map((skill) => ({
    id: `skill-${skill.id}`,
    title: skill.name,
    subtitle: `${skill.slot} · ${skill.category}`,
    description: skill.summary,
    href: `/skills?q=${encodeURIComponent(skill.name)}`,
    group: 'Tech Stack',
    iconId: skill.id,
    tags: [skill.category, skill.proficiency, ...skill.highlights],
  }));

  const projects = (await getCollection('projects')).sort(
    (a, b) => a.data.order - b.data.order,
  );
  const projectItems: SearchIndexItem[] = projects.map((project) => ({
    id: `project-${project.id}`,
    title: project.data.title,
    subtitle: `${project.data.code} · ${project.data.status}`,
    description: project.data.summary,
    href: `/projects/${project.id}`,
    group: 'Projects',
    iconId: project.data.stack[0],
    tags: [project.data.category, project.data.status, ...project.data.stack],
  }));

  const labNotes = (await getCollection('lab')).sort(
    (a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime(),
  );
  const labItems: SearchIndexItem[] = labNotes.map((note) => ({
    id: `lab-${note.id}`,
    title: note.data.title,
    subtitle: `${note.data.code} · ${note.data.category}`,
    description: note.data.summary,
    href: `/lab/${note.id}`,
    group: 'Lab Notes',
    iconId: note.data.stack[0],
    tags: [note.data.category, note.data.readTime, ...note.data.stack],
  }));

  return [...pageItems, ...skillItems, ...projectItems, ...labItems];
}

export const GET: APIRoute = async () => {
  const items = await buildSearchIndex();
  return new Response(
    JSON.stringify({
      version: 1,
      items,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    },
  );
};
