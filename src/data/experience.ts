export interface ExperienceMilestone {
  id: string;
  period: string;
  code: string;
  role: string;
  organization: string;
  location: string;
  type: 'Education' | 'Engineering' | 'Architecture';
  summary: string;
  outcomes: string[];
  stack: string[];
}

export interface CredentialItem {
  id: string;
  code: string;
  title: string;
  issuer: string;
  year: string;
  status: 'VERIFIED' | 'ACTIVE_TRACK';
  detail: string;
}

export const EXPERIENCE_MILESTONES: readonly ExperienceMilestone[] = [
  {
    id: 'distributed-data-systems',
    period: '2025 — PRESENT',
    code: 'NODE_03',
    role: 'Backend & Data Engineering Focus',
    organization: 'Independent Systems Lab · cthanhdev',
    location: 'Ho Chi Minh City, VN',
    type: 'Architecture',
    summary:
      'Designing and benchmarking fault-tolerant Java 21 / Spring Boot services, transactional PostgreSQL outbox pipelines, and Kafka/Airflow/Spark data workflows.',
    outcomes: [
      'Engineered an API Gateway with Redis/Bucket-style rate limiting, Spring Security JWT filters, and structured telemetry.',
      'Built idempotent Kafka-to-PostgreSQL ingestion workers eliminating duplicate ledger writes under consumer rebalances.',
      'Documented WAL bloat diagnostics, JVM cgroup OOM postmortems, and Virtual Thread throughput benchmarks.',
    ],
    stack: ['Java', 'Spring Boot', 'PostgreSQL', 'Apache Kafka', 'Python', 'Docker'],
  },
  {
    id: 'enterprise-backend-track',
    period: '2024 — 2025',
    code: 'NODE_02',
    role: 'Enterprise Java & Relational Data Modeling',
    organization: 'Applied Engineering Projects',
    location: 'Ho Chi Minh City, VN',
    type: 'Engineering',
    summary:
      'Transitioned from core OOP foundations into multi-module Spring Boot REST services, relational schema normalization, and containerized CI workflows.',
    outcomes: [
      'Designed normalized PostgreSQL schemas with composite indexes and verified execution plans via EXPLAIN ANALYZE.',
      'Standardized multi-stage Docker builds and GitHub Actions CI pipelines for reproducible test environments.',
    ],
    stack: ['Java', 'Spring Security', 'SQL', 'PostgreSQL', 'Docker', 'GitHub Actions'],
  },
  {
    id: 'hcmcou-foundation',
    period: 'FOUNDATION',
    code: 'NODE_01',
    role: 'Information Technology / Computer Science Track',
    organization: 'Ho Chi Minh City Open University (HCMCOU)',
    location: 'Ho Chi Minh City, VN',
    type: 'Education',
    summary:
      'Building strong theoretical and practical grounding in data structures, algorithms, operating systems, computer networks, and database management systems.',
    outcomes: [
      'Focused academic coursework on software engineering, database internals, and Linux systems administration.',
      'Maintained public engineering documentation and open-source architecture prototypes on GitHub.',
    ],
    stack: ['Java', 'Python', 'SQL', 'Linux', 'GitHub'],
  },
] as const;

export const CREDENTIALS: readonly CredentialItem[] = [
  {
    id: 'hcmcou-degree',
    code: 'EDU_01',
    title: 'Information Technology & Computer Science',
    issuer: 'Ho Chi Minh City Open University (HCMCOU)',
    year: 'Active Track',
    status: 'ACTIVE_TRACK',
    detail: 'Core focus on Backend Systems, Relational Databases, Distributed Data Processing, and Linux.',
  },
  {
    id: 'backend-architecture-track',
    code: 'SPEC_02',
    title: 'Java / Spring Boot & Security Architecture',
    issuer: 'cthanhdev Engineering Lab',
    year: '2025',
    status: 'VERIFIED',
    detail: 'Production-grade REST services, Spring Security JWT filter chains, and JVM container tuning.',
  },
  {
    id: 'data-pipeline-track',
    code: 'SPEC_03',
    title: 'PostgreSQL, Kafka, Airflow & Spark Pipelines',
    issuer: 'cthanhdev Engineering Lab',
    year: '2025',
    status: 'VERIFIED',
    detail: 'Idempotent ETL/ELT design, partitioned SQL modeling, and event-driven consumer reliability.',
  },
] as const;

export const TELEMETRY_ASCII_LOG = [
  '$ cthanhdev --inspect-node',
  '[OK] HOST       : hcmc-vn.cthanhdev.local (10.7769 N · 106.7009 E)',
  '[OK] TIMEZONE   : UTC+7 (Asia/Ho_Chi_Minh)',
  '[OK] EDUCATION  : Ho Chi Minh City Open University (HCMCOU)',
  '[OK] PRIMARY    : Java 21 · Spring Boot · Spring Security · PostgreSQL',
  '[OK] DATA_MESH  : Python · SQL · Apache Kafka · Airflow · Spark',
  '[OK] INFRA      : Docker · GitHub Actions · Linux',
  '[OK] STATUS     : ALL_SYSTEMS_NOMINAL // AVAILABLE_FOR_COLLABORATION',
] as const;
