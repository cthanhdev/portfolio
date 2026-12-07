export interface ProfileSocialLink {
  id: 'github' | 'linkedin' | 'email';
  label: string;
  handle: string;
  href: string;
  icon: 'github' | 'linkedin' | 'email';
}

export interface ProfileKpi {
  id: string;
  value: number;
  suffix: string;
  decimals?: number;
  label: string;
  sublabel: string;
}

export interface EngineeringPrinciple {
  code: string;
  title: string;
  summary: string;
  metric: string;
  tags: string[];
}

export const PROFILE = {
  name: 'Phi Cong Thanh',
  handle: 'cthanhdev',
  displayMark: 'CTHANHDEV',
  role: 'Backend & Data Engineer',
  tagline:
    'Crafting resilient Java/Spring Boot backends, idempotent data pipelines, and observable distributed systems.',
  bio: 'Backend & Data Engineer with a foundation in Java enterprise development, PostgreSQL data modeling, Python ETL/ELT automation, and event-driven architectures across Kafka, Airflow, Spark, and containerized Linux infrastructure.',
  education: {
    institution: 'Ho Chi Minh City Open University (HCMCOU)',
    shortName: 'HCMCOU',
    degree: 'B.Sc. in Information Technology / Computer Science',
    location: 'Ho Chi Minh City, Vietnam',
    status: 'Active Academic & Systems Track',
  },
  contact: {
    email: 'phicongthanh2007@gmail.com',
    github: 'https://github.com/cthanhdev',
    linkedin: 'https://www.linkedin.com/in/phicongthanh/',
    resumeHref: '/resume',
  },
  telemetry: {
    timezone: 'UTC+7 (Ho Chi Minh City)',
    coordinates: '10.7769 N · 106.7009 E',
    latitude: '10.7769 N',
    longitude: '106.7009 E',
    availabilityCode: 'AVAILABLE',
    availabilityDetail: 'Open to Backend & Data Engineering roles, internships, and architecture collaborations',
    systemStatus: 'ALL_SYSTEMS_NOMINAL',
    quote: 'Talk is cheap. Show me the code.',
    quoteAuthor: 'Linus Torvalds',
  },
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      handle: 'github.com/cthanhdev',
      href: 'https://github.com/cthanhdev',
      icon: 'github',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      handle: 'linkedin.com/in/phicongthanh',
      href: 'https://www.linkedin.com/in/phicongthanh/',
      icon: 'linkedin',
    },
    {
      id: 'email',
      label: 'Direct Email',
      handle: 'phicongthanh2007@gmail.com',
      href: 'mailto:phicongthanh2007@gmail.com',
      icon: 'email',
    },
  ] satisfies ProfileSocialLink[],
  kpis: [
    {
      id: 'uptime',
      value: 99.98,
      suffix: '%',
      decimals: 2,
      label: 'TARGET_UPTIME',
      sublabel: 'Resilient API & consumer SLA',
    },
    {
      id: 'latency',
      value: 38,
      suffix: 'ms',
      decimals: 0,
      label: 'P95_GATEWAY_LATENCY',
      sublabel: 'Spring Edge + PG tuned pool',
    },
    {
      id: 'stack-modules',
      value: 12,
      suffix: '+',
      decimals: 0,
      label: 'CORE_STACK_MODULES',
      sublabel: 'Backend, Data & DevOps',
    },
  ] satisfies ProfileKpi[],
  principles: [
    {
      code: 'PRINCIPLE_01',
      title: 'Observability First',
      summary:
        'Every service boundary emits structured logs, correlation IDs, and deterministic health metrics before shipping features.',
      metric: '100% Traceable Requests',
      tags: ['Structured Logs', 'Micrometer', 'SLA Probes'],
    },
    {
      code: 'PRINCIPLE_02',
      title: 'Clean & Resilient Architecture',
      summary:
        'Isolate domain invariants from transport and storage details using explicit contracts, circuit breakers, and bounded retries.',
      metric: 'Zero Cascading Failures',
      tags: ['Spring Boot', 'Outbox Pattern', 'Idempotency'],
    },
    {
      code: 'PRINCIPLE_03',
      title: 'Data Integrity by Design',
      summary:
        'Model schemas, ACID boundaries, and partitioned ETL pipelines so replays and burst writes never corrupt downstream state.',
      metric: 'Deterministic Replays',
      tags: ['PostgreSQL', 'Kafka', 'Airflow / Spark'],
    },
  ] satisfies EngineeringPrinciple[],
} as const;
