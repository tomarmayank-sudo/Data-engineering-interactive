import { FullLesson } from '../../types/schema';

export const m05LakeflowDlt: FullLesson = {
  id: 'm05-l3',
  moduleNumber: '05',
  moduleTitle: 'Medallion & Transformations',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'Lakeflow Declarative Pipelines (DLT) & Expectations',
  subtitle: 'Declare Streaming Tables, Materialized Views, and data-quality EXPECT rules—and watch DROP, FAIL, and QUARANTINE flows run automatically.',
  duration: '11 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Declarative SQL/Python pipelines vs imperative hand-wired task orchestration',
    'Streaming Tables (incremental once-only) vs Materialized Views (precomputed aggregates)',
    'The three Expectation violation actions: WARN (default), DROP ROW, and FAIL UPDATE',
    'How to build a Quarantine table so bad records are saved without halting SLAs',
    'How DLT event logs power automatic data-quality dashboards & lineage',
  ],
  steps: [
    {
      id: 'declarative-dag',
      shortTitle: 'Declarative DAG',
      headline: 'Tell Databricks WHAT the tables are—it figures out the execution order',
      paragraphs: [
        'In imperative notebooks, *you* wire up task order, checkpoint paths, retries, cluster sizing, and table creation scripts. One missed dependency breaks the entire run.',
        'In **Lakeflow Declarative Pipelines (DLT)**, you simply declare queries referencing `LIVE.upstream_table` (or `STREAM(LIVE.upstream_table)`). The engine automatically builds the dependency DAG, manages checkpoints, scales clusters, and tracks lineage.',
      ],
      keyInsight: 'DLT lets you focus on SQL/PySpark transformation logic while Databricks automates checkpoints, retries, infrastructure, and observability.',
      kpis: [
        { label: 'CHECKPOINT CODE', value: '0 lines', tone: 'good', note: 'Auto-managed' },
        { label: 'DAG ORDERING', value: 'Automatic', tone: 'good' },
        { label: 'MODES', value: 'Triggered / Cont.', tone: 'default' },
        { label: 'RETRIES', value: 'Built-in ✓', tone: 'good' },
      ],
      diagram: {
        boundaries: [
          { id: 'b-dlt', label: 'Lakeflow Declarative Pipeline Graph', x: 55, y: 74, w: 790, h: 325, tone: 'sky' },
        ],
        nodes: [
          { id: 'bz', label: 'bronze_orders', sublabel: 'Streaming Table', shape: 'cylinder', tone: 'amber', x: 175, y: 245, w: 142, h: 34, badge: 'AUTO LOADER', badgeTone: 'amber' },
          { id: 'sv', label: 'silver_orders', sublabel: 'Streaming Table', shape: 'cylinder', tone: 'sky', x: 455, y: 245, w: 142, h: 34, badge: 'AUTO DAG', badgeTone: 'sky' },
          { id: 'gd', label: 'gold_daily_kpi', sublabel: 'Materialized View', shape: 'cylinder', tone: 'sage', x: 735, y: 245, w: 145, h: 34, badge: 'AUTO REFRESH', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'bz', to: 'sv', color: 'blue', label: 'STREAM()', packets: 3 },
          { id: 'e2', from: 'sv', to: 'gd', color: 'green', label: 'Batch/Incr', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Incremental stream edge' },
          { color: 'green', label: 'Materialized rollup refresh' },
        ],
      },
    },
    {
      id: 'st-vs-mv',
      shortTitle: 'ST vs MV',
      headline: 'Pick Streaming Tables for append-once ingestion, Materialized Views for BI rollups',
      paragraphs: [
        'A **Streaming Table (ST)** processes each newly arriving input row **exactly once** incrementally—perfect for Bronze Auto Loader ingestion and row-level Silver cleanses.',
        'A **Materialized View (MV)** precomputes and stores query results (including `GROUP BY`, joins, and deletions), automatically refreshing incrementally when upstream data changes—perfect for Gold dashboards.',
      ],
      whatChanged: [
        'Mapped append-only ingestion & row transforms to Streaming Tables',
        'Mapped multi-table joins & Gold KPI aggregations to Materialized Views',
      ],
      kpis: [
        { label: 'STREAMING TABLE', value: 'Once / row', tone: 'good', note: 'Bronze & Silver' },
        { label: 'MAT. VIEW', value: 'Handles updates', tone: 'good', note: 'Gold & BI' },
        { label: 'SERVERLESS', value: 'Supported ✓', tone: 'good' },
        { label: 'EXPRESSION', value: 'SQL or Python', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Streaming Table feeding a Gold Materialized View',
        snippet: `CREATE OR REFRESH STREAMING TABLE silver_orders
AS SELECT * FROM STREAM(LIVE.bronze_orders);

CREATE OR REFRESH MATERIALIZED VIEW gold_rev_daily AS
SELECT CAST(order_ts AS DATE) AS dt, SUM(amount_usd) AS rev
FROM LIVE.silver_orders GROUP BY 1;`,
      },
      diagram: {
        nodes: [
          { id: 'st', label: 'Streaming Table', sublabel: 'Append-only once', shape: 'hexagon', tone: 'sky', x: 245, y: 245, w: 162, h: 36, badge: 'USES STREAM()', badgeTone: 'sky' },
          { id: 'mv', label: 'Materialized View', sublabel: 'Joins + GROUP BY', shape: 'cylinder', tone: 'sage', x: 645, y: 245, w: 165, h: 36, badge: 'HANDLES DELETES', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'st', to: 'mv', color: 'green', label: 'Upstream feed', packets: 3 },
        ],
        callouts: [
          { id: 'c1', x: 145, y: 332, title: 'Streaming Table Rule', lines: ['Each row processed 1 time', 'Best for massive log ingestion'], tone: 'sky' },
          { id: 'c2', x: 540, y: 332, title: 'Materialized View Rule', lines: ['Always reflects deletes/updates', 'Fastest for BI SQL dashboards'], tone: 'sage' },
        ],
        legend: [
          { color: 'green', label: 'Incremental state promotion' },
        ],
      },
    },
    {
      id: 'expect-drop-row',
      shortTitle: 'EXPECT DROP ROW',
      headline: 'Drop invalid records silently while logging exact violation counts',
      paragraphs: [
        'DLT **Expectations** act like automated unit tests embedded directly inside your table definition. You have three built-in modes:',
        '1) **Default (`EXPECT (...)`)**: *keep* the bad row and log metrics (warn). 2) **`ON VIOLATION DROP ROW`**: exclude bad rows from the Silver table while keeping the pipeline green and recording exact dropped counts in the event log.',
      ],
      whatChanged: [
        'Added `CONSTRAINT valid_amount EXPECT (amount_usd > 0) ON VIOLATION DROP ROW`',
        'Invalid negative orders excluded from `silver_orders` without halting the job',
      ],
      kpis: [
        { label: 'VALID ROWS', value: '99.2% kept', tone: 'good' },
        { label: 'BAD ROWS', value: '0.8% dropped', tone: 'warn', note: 'Metric logged' },
        { label: 'PIPELINE STATUS', value: 'RUNNING ✓', tone: 'good' },
        { label: 'METRIC LOG', value: 'Event Log', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'EXPECT with ON VIOLATION DROP ROW',
        snippet: `CREATE OR REFRESH STREAMING TABLE silver_orders (
  CONSTRAINT valid_id EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW,
  CONSTRAINT valid_amt EXPECT (amount_usd > 0) ON VIOLATION DROP ROW
) AS SELECT * FROM STREAM(LIVE.bronze_orders);`,
      },
      diagram: {
        nodes: [
          { id: 'in', label: '100K Events', sublabel: '800 invalid rows', shape: 'stack', tone: 'amber', x: 155, y: 245, w: 140, h: 32 },
          { id: 'ex', label: 'EXPECT Gate', sublabel: 'amount_usd > 0', shape: 'diamond', tone: 'lavender', x: 435, y: 245, w: 148, h: 34, badge: 'DROP ROW', badgeTone: 'amber' },
          { id: 'ok', label: 'silver_orders', sublabel: '99,200 clean rows', shape: 'cylinder', tone: 'sage', x: 745, y: 170, w: 145, h: 32, badge: 'PASSED ✓', badgeTone: 'sage' },
          { id: 'drp', label: 'Dropped + Logged', sublabel: '800 count metric', shape: 'block', tone: 'amber', x: 745, y: 320, w: 148, h: 28 },
        ],
        edges: [
          { id: 'e1', from: 'in', to: 'ex', color: 'blue', packets: 3 },
          { id: 'e2', from: 'ex', to: 'ok', color: 'green', label: '99.2%', packets: 3 },
          { id: 'e3', from: 'ex', to: 'drp', color: 'amber', dashed: true, label: '0.8% drop', packets: 1 },
        ],
        legend: [
          { color: 'green', label: 'Passed quality rule' },
          { color: 'amber', label: 'Dropped & counted in metrics' },
        ],
      },
    },
    {
      id: 'expect-fail-update',
      shortTitle: 'EXPECT FAIL UPDATE',
      headline: 'Fail-fast when a critical invariant breaks (like NULL primary keys)',
      paragraphs: [
        'For catastrophic upstream corruption—like every `order_id` suddenly turning `NULL`—silently dropping 100% of rows would leave executives staring at an empty dashboard.',
        'Adding **`ON VIOLATION FAIL UPDATE`** halts the pipeline immediately on the first failing batch, rolls back uncommitted writes cleanly via Delta ACID, and pages on-call.',
      ],
      whatChanged: [
        'Configured `ON VIOLATION FAIL UPDATE` on mission-critical primary key check',
        'Pipeline stopped atomically before publishing corrupt empty tables downstream',
      ],
      kpis: [
        { label: 'PIPELINE STATUS', value: 'FAILED SAFE', tone: 'bad', note: 'Halted on bad key' },
        { label: 'SILVER CORRUPTED', value: '0 rows', tone: 'good', note: 'Atomic rollback' },
        { label: 'GOLD IMPACT', value: 'Stale, intact', tone: 'warn' },
        { label: 'ALERTING', value: 'On-call paged', tone: 'warn' },
      ],
      code: {
        language: 'sql',
        title: 'Hard-stop SLA invariant with FAIL UPDATE',
        snippet: `CONSTRAINT critical_pk
  EXPECT (order_id IS NOT NULL)
  ON VIOLATION FAIL UPDATE`,
      },
      diagram: {
        nodes: [
          { id: 'in', label: 'Corrupt Batch', sublabel: 'order_id IS NULL!', shape: 'stack', tone: 'coral', x: 155, y: 245, w: 140, h: 32, badge: 'BAD PK', badgeTone: 'coral' },
          { id: 'ex', label: 'FAIL UPDATE', sublabel: 'Circuit breaker', shape: 'diamond', tone: 'coral', x: 445, y: 245, w: 148, h: 36, badge: 'HALTED!', badgeTone: 'coral', pulse: true },
          { id: 'sv', label: 'silver_orders', sublabel: 'Last good v41 kept', shape: 'cylinder', tone: 'sage', x: 755, y: 245, w: 152, h: 34, badge: 'PROTECTED ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'in', to: 'ex', color: 'red', packets: 3, speed: 'fast' },
          { id: 'e2', from: 'ex', to: 'sv', color: 'red', dashed: true, label: 'Blocked', packets: 1 },
        ],
        legend: [
          { color: 'red', label: 'Halted bad batch before commit' },
        ],
      },
    },
    {
      id: 'quarantine-pattern',
      shortTitle: 'Quarantine pattern',
      headline: 'Best of both worlds: route bad rows to a Quarantine table for replay',
      paragraphs: [
        'Dropping bad rows keeps dashboards clean—but you *still lose* those 800 rows unless you save them. The production **Quarantine Pattern** splits `bronze_orders` using the exact same boolean rule: valid rows flow to `silver_orders`, invalid rows flow to `orders_quarantine` for engineers to inspect and replay later.',
      ],
      keyInsight: 'Never silently throw away revenue rows in production! Route rule violations into a governed Quarantine table and alert if the ratio exceeds your SLA threshold.',
      whatChanged: [
        'Created companion `orders_quarantine` Streaming Table catching invalid rows',
        'Zero data loss AND zero bad records polluting Silver/Gold',
      ],
      kpis: [
        { label: 'VALID → SILVER', value: '99.2%', tone: 'good' },
        { label: 'BAD → QUARANTINE', value: '0.8% saved', tone: 'warn', note: 'Replayable!' },
        { label: 'DATA LOST', value: '0 rows', tone: 'good' },
        { label: 'SLA STATUS', value: 'GREEN ✓', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Dual-branch Quarantine pattern in DLT SQL',
        snippet: `CREATE OR REFRESH STREAMING TABLE silver_orders_clean
AS SELECT * FROM STREAM(LIVE.bronze_orders)
WHERE order_id IS NOT NULL AND amount_usd > 0;

CREATE OR REFRESH STREAMING TABLE orders_quarantine
AS SELECT *, current_timestamp() AS quarantined_at
FROM STREAM(LIVE.bronze_orders)
WHERE order_id IS NULL OR amount_usd <= 0;`,
      },
      diagram: {
        nodes: [
          { id: 'bz', label: 'bronze_orders', sublabel: '100% raw rows', shape: 'cylinder', tone: 'amber', x: 155, y: 245, w: 140, h: 34 },
          { id: 'sp', label: 'Rule Split', sublabel: 'id!=NULL & amt>0', shape: 'diamond', tone: 'lavender', x: 435, y: 245, w: 148, h: 34 },
          { id: 'ok', label: 'silver_orders', sublabel: '99.2% valid', shape: 'cylinder', tone: 'sage', x: 745, y: 165, w: 145, h: 32, badge: 'CLEAN ✓', badgeTone: 'sage' },
          { id: 'qr', label: 'quarantine_tbl', sublabel: '0.8% saved for fix', shape: 'cylinder', tone: 'amber', x: 745, y: 325, w: 145, h: 32, badge: 'REPLAYABLE', badgeTone: 'amber' },
        ],
        edges: [
          { id: 'e1', from: 'bz', to: 'sp', color: 'blue', packets: 3 },
          { id: 'e2', from: 'sp', to: 'ok', color: 'green', label: 'Pass', packets: 3 },
          { id: 'e3', from: 'sp', to: 'qr', color: 'amber', label: 'Isolate', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Healthy Silver stream' },
          { color: 'amber', label: 'Isolated quarantine table' },
        ],
      },
    },
    {
      id: 'dlt-event-log',
      shortTitle: 'Event log metrics',
      headline: 'Query the pipeline event log directly for automated SLA & drift alerts',
      paragraphs: [
        'Every expectation pass/fail count, dropped row percentage, and autoscaling decision is stored as a queryable Delta table inside the pipeline **event log**. Build a SQL alert triggering Slack if `dropped_records / total_records > 0.02`.',
      ],
      examTip: 'Know the 3 DLT Expectation modes for both Associate & Pro exams: Retain (default warn), `ON VIOLATION DROP ROW`, and `ON VIOLATION FAIL UPDATE`. Also know that DLT requires Pro/Advanced edition for CDC and Expectations.',
      kpis: [
        { label: 'OBSERVABILITY', value: 'Delta Event Log', tone: 'good' },
        { label: 'QUALITY TRACKING', value: 'Per constraint', tone: 'good' },
        { label: 'ALERT THRESHOLD', value: '> 2% drop', tone: 'warn' },
        { label: 'MAINTENANCE', value: 'Auto OPTIMIZE', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Monitor expectation pass/fail rates via event log',
        snippet: `SELECT
  details:flow_progress.data_quality.expectations AS checks
FROM event_log('pipeline-id-here')
WHERE event_type = 'flow_progress'
ORDER BY timestamp DESC LIMIT 10;`,
      },
      diagram: {
        nodes: [
          { id: 'dlt', label: 'DLT Pipeline', sublabel: 'Runs expectations', shape: 'hexagon', tone: 'sky', x: 165, y: 245, w: 145, h: 34 },
          { id: 'ev', label: 'Event Log Delta', sublabel: 'pass/fail JSON', shape: 'cylinder', tone: 'lavender', x: 455, y: 245, w: 148, h: 34, badge: 'QUERYABLE SQL', badgeTone: 'lavender' },
          { id: 'al', label: 'SQL Alert', sublabel: 'Drop > 2% → Slack', shape: 'block', tone: 'sage', x: 755, y: 245, w: 142, h: 32, badge: 'PROACTIVE', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'dlt', to: 'ev', color: 'purple', packets: 2 },
          { id: 'e2', from: 'ev', to: 'al', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'purple', label: 'Automated quality telemetry' },
          { color: 'green', label: 'Alerting & dashboard feed' },
        ],
      },
    },
  ],
};
