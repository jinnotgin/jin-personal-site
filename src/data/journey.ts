import type { JourneyEntry } from './types'

/**
 * Career timeline and older context. These are evidence for the thread map,
 * including work that cannot be shown as a public tool.
 *
 * Jobs run newest first. Work that ran alongside all of them comes last.
 */
export const journey: JourneyEntry[] = [
  {
    id: 'applied-innovation-lead',
    marker: 'Now',
    period: 'Jun 2023 – now',
    role: 'Applied Innovation Lead, Corporate Strategy & AI',
    org: 'Ufinity, Singapore',
    summary: [
      'I work in Corporate Strategy, focusing on applied innovation: assessing emerging opportunities, building internal capabilities, and helping the organisation decide what is worth adopting.',
      'This includes operating PromptPal, an internal Generative AI product that gives staff access to LLMs while preserving data confidentiality and residency. I also evaluate emerging capabilities across AI, automation, research, and new operating models against business viability and proof of value, while supporting organisational readiness and change management.',
    ],
    threads: ['applied-ai'],
    projects: ['promptpal', 'pete', 'testforge'],
  },
  {
    id: 'training-allowance-system',
    period: 'Mar 2024 – Oct 2025',
    role: 'Product Co-Lead, SkillsFuture Training Allowance System',
    org: 'SSG, WSG, GovTech',
    summary: [
      'I co-led product development of the SkillsFuture Training Allowance System, a national platform serving mid-career Singaporeans. I owned upstream discovery, authored the Scope of Work, facilitated the MVP workshop, established gating criteria, and carried that understanding into delivery with designers, developers, QA, and agency stakeholders.',
      'The hardest work was aligning policy requirements that pulled features in different directions, then reframing decisions around citizen outcomes and reusable platform architecture.',
    ],
    threads: ['public-platforms'],
    projects: ['training-allowance-system'],
  },
  {
    id: 'student-learning-space',
    period: 'Mar 2020 – May 2023',
    role: 'Product Co-Lead, MOE Student Learning Space',
    org: 'MOE, GovTech',
    summary: [
      'I shaped features for Singapore’s national online learning platform during a period when it became critical infrastructure for continuity of learning.',
      'I progressed from senior contributor to team lead, built shared practices in behaviour-driven specification, partnered closely with UX/UI and technical leads, and used structured scenarios to reduce ambiguity between policy intent, design behaviour, development, and QA.',
    ],
    threads: ['public-platforms'],
    projects: ['student-learning-space'],
  },
  {
    id: 'digital-village-developer',
    period: 'Oct 2019 – Mar 2020',
    role: 'Full Stack Developer',
    org: 'KPMG Singapore - Digital Village',
    summary: [
      'I built iOS and Android mobile applications for BMW Vantage, a blockchain-based rewards programme by BMW South Korea, using React Native, Ethereum, and Node.js microservices.',
      'I also prototyped an Expo mobile app that could dynamically update its visual system from InVision Design System Manager tokens, an early exploration into reusable design consistency across products.',
    ],
    threads: ['human'],
    projects: ['bmw-vantage'],
  },
  {
    id: 'audit-modernisation',
    period: 'Jul 2018 – Dec 2019',
    role: 'Associate Product Manager',
    org: 'KPMG Singapore - Digital Village',
    summary:
      'I worked on modernising KPMG Audit’s legacy enterprise software, replacing end-of-life systems with bespoke tools for budgeting, resourcing, and performance tracking across the audit engagement lifecycle.',
    threads: ['human'],
  },
  {
    id: 'forensic-analytics',
    period: 'May 2017 – Jul 2017',
    role: 'Summer Internship, Forensic Services and Digital Village',
    org: 'KPMG Singapore',
    summary: [
      'I analysed employee working environments to estimate true working hours and identify potential lost revenue.',
      'I built ETL and automation scripts over SQL data sources including Oracle and SAP, designed Tableau visualisations, and supported anomaly detection work for clients.',
    ],
    threads: ['signals'],
  },
  {
    id: 'mindef-procurement',
    period: 'May 2013 – Apr 2014',
    role: 'Procurement Controller',
    org: 'Ministry of Defence Singapore',
    summary: [
      'I built an Excel VBA purchase-order tracking system for ammunition transfers, vehicle purchases, and military camp maintenance work.',
      'I also automated the report generation around those processes to cut down manual coordination.',
    ],
    threads: ['human'],
  },
  {
    id: 'ncs-deployment',
    period: 'Dec 2011 – Mar 2012',
    role: 'Deployment Engineer',
    org: 'NCS Singapore',
    summary:
      'I performed software and hardware upgrades for MOE schools and used robotic process automation to reduce manual intervention in upgrade workflows.',
    threads: ['human'],
  },
  {
    id: 'signals-and-research',
    marker: 'All along',
    alongside: true,
    period: '2011 – now',
    role: 'Personal projects in signals and research',
    org: 'Independent',
    summary:
      'I maintain a small practice of learning new technology through shipped experiments: Now In Singapore for AI-assisted event discovery, and Skills Framework Explorer for navigating a complex national skills taxonomy with clearer search, synthesis, and exploration paths.',
    threads: ['signals'],
    projects: ['now-in-singapore', 'skills-framework-explorer', 'coingossip'],
  },
]
