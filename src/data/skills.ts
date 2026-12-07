export type SkillCategory =
  | 'Backend Runtimes'
  | 'Data & Messaging'
  | 'Cloud & DevOps'
  | 'Tools & Systems';

export type TechLogoId =
  | 'java'
  | 'spring-boot'
  | 'spring-security'
  | 'python'
  | 'postgresql'
  | 'sql'
  | 'apache-kafka'
  | 'apache-airflow'
  | 'apache-spark'
  | 'docker'
  | 'github-actions'
  | 'linux'
  | 'github'
  | 'linkedin';

export interface SkillSlot {
  id: TechLogoId;
  slot: string;
  name: string;
  category: SkillCategory;
  proficiency: 'Core' | 'Production' | 'Ecosystem';
  summary: string;
  highlights: string[];
  featured: boolean;
}

export const SKILL_CATEGORIES: readonly SkillCategory[] = [
  'Backend Runtimes',
  'Data & Messaging',
  'Cloud & DevOps',
  'Tools & Systems',
] as const;

export const SKILLS: readonly SkillSlot[] = [
  {
    id: 'java',
    slot: 'SLOT_01',
    name: 'Java',
    category: 'Backend Runtimes',
    proficiency: 'Core',
    summary:
      'Primary systems language for enterprise backend services, concurrency with Virtual Threads, and JVM memory tuning.',
    highlights: ['Java 21 LTS', 'Virtual Threads', 'JVM Profiling'],
    featured: true,
  },
  {
    id: 'spring-boot',
    slot: 'SLOT_02',
    name: 'Spring Boot',
    category: 'Backend Runtimes',
    proficiency: 'Core',
    summary:
      'Production REST APIs, microservice edge gateways, transactional outbox workers, and Actuator observability.',
    highlights: ['REST & WebFlux', 'Data JPA', 'Actuator'],
    featured: true,
  },
  {
    id: 'spring-security',
    slot: 'SLOT_03',
    name: 'Spring Security',
    category: 'Backend Runtimes',
    proficiency: 'Production',
    summary:
      'Stateless JWT authentication, RBAC policy enforcement, filter chain hardening, and zero-trust service boundaries.',
    highlights: ['JWT / OAuth2', 'Filter Chains', 'RBAC'],
    featured: false,
  },
  {
    id: 'python',
    slot: 'SLOT_04',
    name: 'Python',
    category: 'Backend Runtimes',
    proficiency: 'Core',
    summary:
      'Automated ETL/ELT pipelines, async data ingestion workers, schema validators, and operational tooling scripts.',
    highlights: ['ETL/ELT', 'Async Workers', 'Automation'],
    featured: true,
  },
  {
    id: 'postgresql',
    slot: 'SLOT_05',
    name: 'PostgreSQL',
    category: 'Data & Messaging',
    proficiency: 'Core',
    summary:
      'Relational schema design, B-tree/GIN indexing, EXPLAIN ANALYZE query tuning, partitioning, and WAL maintenance.',
    highlights: ['Query Tuning', 'Partitioning', 'WAL & Vacuum'],
    featured: true,
  },
  {
    id: 'sql',
    slot: 'SLOT_06',
    name: 'SQL',
    category: 'Data & Messaging',
    proficiency: 'Core',
    summary:
      'Window functions, CTE analytical transformations, transactional isolation guarantees, and warehouse modeling.',
    highlights: ['Window Funcs', 'ACID Isolation', 'Star Schema'],
    featured: false,
  },
  {
    id: 'apache-kafka',
    slot: 'SLOT_07',
    name: 'Apache Kafka',
    category: 'Data & Messaging',
    proficiency: 'Production',
    summary:
      'Event-driven streaming topics, idempotent producers, dead-letter queues, and partitioned consumer groups.',
    highlights: ['Idempotency', 'DLQ Topology', 'Outbox CDC'],
    featured: true,
  },
  {
    id: 'apache-airflow',
    slot: 'SLOT_08',
    name: 'Apache Airflow',
    category: 'Data & Messaging',
    proficiency: 'Ecosystem',
    summary:
      'DAG orchestration for scheduled batch ingestion, backfill-safe tasks, SLA alerts, and warehouse refreshes.',
    highlights: ['DAG Pipelines', 'Backfill Safe', 'Sensors'],
    featured: false,
  },
  {
    id: 'apache-spark',
    slot: 'SLOT_09',
    name: 'Apache Spark',
    category: 'Data & Messaging',
    proficiency: 'Ecosystem',
    summary:
      'Distributed batch aggregations, Parquet lakehouse transformations, and skew-resistant partition joins.',
    highlights: ['PySpark', 'Parquet', 'Batch Joins'],
    featured: false,
  },
  {
    id: 'docker',
    slot: 'SLOT_10',
    name: 'Docker',
    category: 'Cloud & DevOps',
    proficiency: 'Production',
    summary:
      'Multi-stage container builds, Compose topologies for local Kafka/PG stacks, and cgroup-aware JVM runtime limits.',
    highlights: ['Multi-Stage', 'Compose Stacks', 'cgroup Limits'],
    featured: true,
  },
  {
    id: 'github-actions',
    slot: 'SLOT_11',
    name: 'GitHub Actions',
    category: 'Cloud & DevOps',
    proficiency: 'Production',
    summary:
      'Automated CI/CD pipelines running static checks, unit/integration suites, container image builds, and releases.',
    highlights: ['CI Matrix', 'Build Cache', 'Release Gates'],
    featured: false,
  },
  {
    id: 'linux',
    slot: 'SLOT_12',
    name: 'Linux',
    category: 'Tools & Systems',
    proficiency: 'Production',
    summary:
      'Shell automation, systemd service administration, network/port diagnostics, and container host troubleshooting.',
    highlights: ['Bash / POSIX', 'Process & Net', 'Systemd'],
    featured: false,
  },
] as const;

export const FEATURED_SKILLS = SKILLS.filter((skill) => skill.featured);
