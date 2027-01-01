import { FullLesson } from '../../types/schema';

export const m09SystemTablesFinops: FullLesson = {
  id: 'm09-l3',
  moduleNumber: '09',
  moduleTitle: 'Observability & FinOps',
  lessonNumber: 3,
  totalInModule: 3,
  title: 'System Tables, Lineage & DBU FinOps',
  subtitle: 'Track every dollar, query, permission event, and silent data drift anomaly using Unity Catalog system tables and Lakehouse Monitoring.',
  duration: '10 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How Databricks exposes account-wide operational telemetry inside the `system` catalog',
    'How `system.billing.usage` joins to `list_prices` for exact team chargeback',
    'How `system.access.audit` & lineage tables power security compliance investigations',
    'How Lakehouse Monitoring detects null spikes and statistical drift automatically',
    'Practical FinOps guardrails: cluster policies, custom tags, and idle alerts',
  ],
  steps: [
    {
      id: 'blind-billing-problem',
      shortTitle: 'Unattributed spend',
      headline: 'Without telemetry, a $65k monthly cloud bill is one giant black box',
      paragraphs: [
        'Finance drops a single invoice on your desk: “Databricks spend jumped +48% this month—who caused it?”',
        'Without unified billing tags, query history, and automated drift monitors, engineers spend days clicking through 40 different job UIs trying to guess which team left an All-Purpose cluster idling or started scanning a 20 TB table every 5 minutes.',
      ],
      kpis: [
        { label: 'MONTHLY BILL', value: '$65,200', tone: 'bad', note: '+48% surprise!' },
        { label: 'COST ATTRIBUTION', value: 'Unknown', tone: 'bad', note: 'No tags / SQL' },
        { label: 'AUDIT LOOKUP', value: 'Days manual', tone: 'bad' },
        { label: 'DRIFT ALERTS', value: 'None', tone: 'warn' },
      ],
      diagram: {
        nodes: [
          { id: 't1', label: 'Team A (ETL)', sublabel: 'Untagged jobs', shape: 'block', tone: 'amber', x: 155, y: 155, w: 138, h: 28 },
          { id: 't2', label: 'Team B (BI)', sublabel: 'Heavy SQL WH', shape: 'block', tone: 'amber', x: 155, y: 245, w: 138, h: 28 },
          { id: 't3', label: 'Team C (ML)', sublabel: 'Idle GPU cluster', shape: 'block', tone: 'coral', x: 155, y: 335, w: 138, h: 28, pulse: true },
          { id: 'inv', label: 'Single Invoice', sublabel: '$65,200 (+48%)', shape: 'cylinder', tone: 'coral', x: 605, y: 245, w: 162, h: 40, badge: 'BLACK BOX', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e1', from: 't1', to: 'inv', color: 'amber', packets: 2 },
          { id: 'e2', from: 't2', to: 'inv', color: 'amber', packets: 2 },
          { id: 'e3', from: 't3', to: 'inv', color: 'red', packets: 3, speed: 'fast' },
        ],
        legend: [
          { color: 'amber', label: 'Unattributed workload spend' },
          { color: 'red', label: 'Runaway idle compute spike' },
        ],
      },
    },
    {
      id: 'system-billing-usage',
      shortTitle: 'system.billing.usage',
      headline: 'Query exact DBU spend by team, job, SKU, and tag using SQL system tables',
      paragraphs: [
        'Unity Catalog mounts account-wide operational logs as governed read-only Delta tables under the **`system`** catalog.',
        'Join `system.billing.usage` with `system.billing.list_prices` to pinpoint *every single dollar* spent by `job_id`, `warehouse_id`, `sku_name`, or custom tag (`custom_tags.cost_center`).',
      ],
      keyInsight: 'System tables require zero log shipping pipelines—you just `GRANT SELECT` to your FinOps / Platform team and build live SQL dashboards.',
      whatChanged: [
        'Enabled Unity Catalog `system.billing.usage` and `list_prices` schemas',
        'Joined DBUs to team `cost_center` tags—100% spend attribution',
        'Immediately spotted the $14,800 idle All-Purpose cluster culprit',
      ],
      kpis: [
        { label: 'ATTRIBUTION', value: '100% tagged', tone: 'good', note: 'SQL-queryable' },
        { label: 'CULPRIT FOUND', value: '45 seconds', tone: 'good', note: 'Was 3 days' },
        { label: 'IDLE SAVINGS', value: '$14,800 / mo', tone: 'good' },
        { label: 'TABLE NAME', value: 'system.billing', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Calculate 30-day USD spend by cost_center & SKU',
        snippet: `SELECT
  u.custom_tags.cost_center AS team,
  u.sku_name,
  ROUND(SUM(u.usage_quantity * p.pricing.default), 2) AS est_usd
FROM system.billing.usage u
JOIN system.billing.list_prices p
  ON u.sku_name = p.sku_name
  AND u.usage_end_time >= p.price_start_time
  AND (p.price_end_time IS NULL OR u.usage_end_time < p.price_end_time)
WHERE u.usage_date >= current_date() - 30
GROUP BY 1, 2
ORDER BY est_usd DESC;`,
      },
      diagram: {
        boundaries: [
          { id: 'b-sys', label: 'Unity Catalog · system Catalog', x: 250, y: 76, w: 350, h: 320, tone: 'lavender' },
        ],
        nodes: [
          { id: 'u', label: 'billing.usage', sublabel: 'DBUs + custom_tags', shape: 'cylinder', tone: 'lavender', x: 425, y: 170, w: 158, h: 34 },
          { id: 'p', label: 'billing.list_prices', sublabel: 'SKU rates USD', shape: 'cylinder', tone: 'sky', x: 425, y: 315, w: 158, h: 34 },
          { id: 'ws', label: 'All Workspaces', sublabel: 'Auto-collected', shape: 'stack', tone: 'amber', x: 115, y: 245, w: 122, h: 34 },
          { id: 'fin', label: 'FinOps Board', sublabel: 'Team chargeback', shape: 'hexagon', tone: 'sage', x: 765, y: 245, w: 148, h: 36, badge: '-$14.8K FOUND', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'ws', to: 'u', color: 'amber', packets: 2 },
          { id: 'e2', from: 'u', to: 'fin', color: 'purple', label: 'DBUs', packets: 2 },
          { id: 'e3', from: 'p', to: 'fin', color: 'blue', label: 'Rate join', packets: 2 },
        ],
        legend: [
          { color: 'purple', label: 'Account-wide DBU usage log' },
          { color: 'blue', label: 'Official SKU pricing join' },
        ],
      },
    },
    {
      id: 'system-access-audit-lineage',
      shortTitle: 'Audit & lineage tables',
      headline: 'Answer “who read this PII table last week?” in one SQL query',
      paragraphs: [
        'Security and compliance teams rely on **`system.access.audit`** (every login, permission grant, table read, and Delta Share query) plus **`system.access.column_lineage`** (exact upstream-to-downstream column dependency graph).',
        'Before renaming or dropping a Silver column, query lineage to see every dashboard and ML pipeline that would break.',
      ],
      whatChanged: [
        'Enabled automated query auditing via `system.access.audit`',
        'Mapped downstream blast radius using `system.access.column_lineage`',
      ],
      kpis: [
        { label: 'AUDIT COVERAGE', value: '100% events', tone: 'good' },
        { label: 'COMPLIANCE Q', value: '2 s SQL query', tone: 'good' },
        { label: 'LINEAGE LEVEL', value: 'Column-level', tone: 'good' },
        { label: 'RETENTION', value: '365 days', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Who queried the PII customers table in the last 7 days?',
        snippet: `SELECT event_time, user_identity.email AS actor, action_name, request_params.full_name_arg
FROM system.access.audit
WHERE event_date >= current_date() - 7
  AND action_name = 'getTable'
  AND request_params.full_name_arg = 'prod.silver.customers'
ORDER BY event_time DESC;`,
      },
      diagram: {
        nodes: [
          { id: 'aud', label: 'access.audit', sublabel: 'Every read & GRANT', shape: 'cylinder', tone: 'lavender', x: 205, y: 175, w: 150, h: 34, badge: 'HIPAA / SOC2', badgeTone: 'lavender' },
          { id: 'lin', label: 'column_lineage', sublabel: 'Upstream → Gold', shape: 'cylinder', tone: 'sky', x: 205, y: 315, w: 150, h: 34 },
          { id: 'sec', label: 'Security SIEM', sublabel: 'Anomaly alerts', shape: 'hexagon', tone: 'sage', x: 645, y: 175, w: 148, h: 32 },
          { id: 'imp', label: 'Impact Check', sublabel: 'Safe schema edits', shape: 'hexagon', tone: 'sage', x: 645, y: 315, w: 148, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'aud', to: 'sec', color: 'purple', label: 'Audit stream', packets: 2 },
          { id: 'e2', from: 'lin', to: 'imp', color: 'blue', label: 'Dependencies', packets: 2 },
        ],
        legend: [
          { color: 'purple', label: 'Immutable access audit trail' },
          { color: 'blue', label: 'Automated column lineage' },
        ],
      },
    },
    {
      id: 'query-history-optimization',
      shortTitle: 'Query history tuning',
      headline: 'Rank your top 10 slowest & most expensive SQL queries automatically',
      paragraphs: [
        'Use **`system.query.history`** across all SQL Warehouses and Serverless Jobs to find the worst offenders: queries scanning terabytes repeatedly with 0% cache hit or overflowing to disk spill.',
        'Fixing just the **top 3 hottest queries** often cuts warehouse spend by 30%+ overnight.',
      ],
      whatChanged: [
        'Queried `system.query.history` sorting by `total_duration_ms` and `read_bytes`',
        'Targeted Liquid Clustering on top 3 hot tables for immediate ROI',
      ],
      kpis: [
        { label: 'TOP 3 FIX ROI', value: '-32% WH cost', tone: 'good' },
        { label: 'TRACKS', value: 'Duration + Spill', tone: 'default' },
        { label: 'PRUNING RATIO', value: 'Visible SQL', tone: 'good' },
        { label: 'SOURCE TABLE', value: 'system.query', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Find top bytes-scanned queries this week',
        snippet: `SELECT
  executed_by,
  ROUND(read_bytes / 1e12, 2) AS tb_scanned,
  ROUND(total_duration_ms / 1000.0, 1) AS sec,
  LEFT(statement_text, 90) AS sql_preview
FROM system.query.history
WHERE start_time >= current_timestamp() - INTERVAL 7 DAYS
ORDER BY read_bytes DESC LIMIT 10;`,
      },
      diagram: {
        nodes: [
          { id: 'qh', label: 'query.history', sublabel: 'All SQL WH logs', shape: 'cylinder', tone: 'sky', x: 185, y: 245, w: 148, h: 36 },
          { id: 'rk', label: 'Top 10 Heavy', sublabel: 'Sorted by TB read', shape: 'diamond', tone: 'amber', x: 465, y: 245, w: 145, h: 34, badge: 'PARETO 80/20', badgeTone: 'amber' },
          { id: 'fix', label: 'Liquid Cluster', sublabel: '-32% warehouse $', shape: 'hexagon', tone: 'sage', x: 755, y: 245, w: 148, h: 36, badge: 'BIG ROI ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'qh', to: 'rk', color: 'blue', packets: 2 },
          { id: 'e2', from: 'rk', to: 'fix', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Query telemetry scan' },
          { color: 'green', label: 'Targeted layout optimization' },
        ],
      },
    },
    {
      id: 'lakehouse-monitoring-drift',
      shortTitle: 'Drift monitoring',
      headline: 'Catch silent data corruption & distribution drift before ML models degrade',
      paragraphs: [
        'Pipelines can finish **100% green** while silently serving garbage—like a payment gateway suddenly sending `null` for `currency` on 18% of EU transactions.',
        '**Lakehouse Monitoring** attaches directly to any Unity Catalog Delta table, computing statistical **profile metrics** (null %, min/max, distinct counts) and **drift metrics** (comparing today vs last month’s baseline).',
      ],
      whatChanged: [
        'Attached Lakehouse Monitoring to `prod.gold.transactions`',
        'Auto-generated `profile_metrics` and `drift_metrics` Delta tables',
        'Fired Slack alert 4 minutes after `percent_null` spiked from 0.1% → 18%',
      ],
      kpis: [
        { label: 'NULL RATE SPIKE', value: '0.1% → 18%', tone: 'bad', note: 'Caught early!' },
        { label: 'JOB STATUS', value: 'Was GREEN', tone: 'warn', note: 'Silent bug' },
        { label: 'DETECT TIME', value: '4 min', tone: 'good', note: 'Automated' },
        { label: 'OUTPUT', value: '2 Delta Tables', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'tbl', label: 'gold.transactions', sublabel: '18% NULL spike!', shape: 'cylinder', tone: 'amber', x: 155, y: 245, w: 148, h: 36, badge: 'SILENT DRIFT', badgeTone: 'coral', pulse: true },
          { id: 'mon', label: 'Lakehouse Monitor', sublabel: 'Profile + Drift', shape: 'hexagon', tone: 'lavender', x: 455, y: 245, w: 155, h: 36, badge: 'VS BASELINE', badgeTone: 'lavender' },
          { id: 'pm', label: 'profile_metrics', sublabel: 'nulls · p50 · p95', shape: 'block', tone: 'sky', x: 745, y: 165, w: 145, h: 28 },
          { id: 'al', label: 'Drift Alert', sublabel: 'Pages Data Eng ✓', shape: 'block', tone: 'sage', x: 745, y: 325, w: 145, h: 28, badge: 'ALERT FIRED', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e1', from: 'tbl', to: 'mon', color: 'amber', packets: 3 },
          { id: 'e2', from: 'mon', to: 'pm', color: 'blue', packets: 2 },
          { id: 'e3', from: 'mon', to: 'al', color: 'red', label: 'Drift > 5%', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Live monitored Delta table' },
          { color: 'red', label: 'Threshold breach alert' },
        ],
      },
    },
    {
      id: 'finops-guardrails',
      shortTitle: 'FinOps guardrails',
      headline: 'Prevent runaway bills proactively with Cluster Policies & budget alerts',
      paragraphs: [
        'Dashboards detect overspend *after* the fact. **Cluster Policies** prevent it automatically: lock down maximum node sizes, require `cost_center` tags before booting any cluster, enforce `autotermination_minutes <= 20` on All-Purpose clusters, and default new jobs to Serverless / Photon.',
      ],
      examTip: 'Remember: the `system` catalog is governed by Unity Catalog, so account admins must explicitly grant `USE CATALOG` + `SELECT` on `system.billing`, `system.access`, or `system.query` to FinOps and Security groups.',
      kpis: [
        { label: 'AUTO-TERMINATE', value: '≤ 20 min', tone: 'good', note: 'Policy enforced' },
        { label: 'REQUIRED TAGS', value: 'cost_center', tone: 'good' },
        { label: 'BUDGET ALERTS', value: '80% / 100%', tone: 'good' },
        { label: 'OVERALL SAVINGS', value: '35–55%', tone: 'good', note: 'Sustained FinOps' },
      ],
      diagram: {
        nodes: [
          { id: 'pol', label: 'Cluster Policies', sublabel: 'Max nodes · tags', shape: 'diamond', tone: 'lavender', x: 165, y: 245, w: 148, h: 36, badge: 'PREVENTIVE', badgeTone: 'lavender' },
          { id: 'sys', label: 'System Tables', sublabel: 'billing · audit · query', shape: 'cylinder', tone: 'sky', x: 455, y: 170, w: 155, h: 32 },
          { id: 'mon', label: 'Drift Monitor', sublabel: 'Quality + SLAs', shape: 'hexagon', tone: 'sky', x: 455, y: 320, w: 155, h: 32 },
          { id: 'ok', label: 'Predictable FinOps', sublabel: '-35% to -55% bill', shape: 'cylinder', tone: 'sage', x: 755, y: 245, w: 152, h: 38, badge: 'GOVERNED ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'pol', to: 'sys', color: 'purple', packets: 2 },
          { id: 'e2', from: 'pol', to: 'mon', color: 'purple', packets: 2 },
          { id: 'e3', from: 'sys', to: 'ok', color: 'green', packets: 2 },
          { id: 'e4', from: 'mon', to: 'ok', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'purple', label: 'Preventive policy enforcement' },
          { color: 'green', label: 'Continuous cost & quality health' },
        ],
      },
    },
  ],
};
