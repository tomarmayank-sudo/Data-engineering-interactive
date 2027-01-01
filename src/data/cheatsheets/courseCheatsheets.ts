import { Cheatsheet } from '../../types/schema';

export const EXTRA_COURSE_CHEATSHEETS: Cheatsheet[] = [
  {
    id: 'cs-debug',
    group: 'course',
    title: 'Spark & Delta Debugging Playbook',
    subtitle: 'Map production symptoms directly to Spark UI clues, root causes, and copy-ready fixes—with live visual deep links.',
    isFull: true,
    progression: ['Spot Symptom', 'Check Spark UI', 'Isolate Root Cause', 'Apply Targeted Fix', 'Verify SLA'],
    tables: [
      {
        title: 'Symptom → Spark UI Clue → One-Line Fix',
        subtitle: 'Keep this open during on-call triage and performance reviews',
        columns: ['Symptom', 'Spark UI / Error Clue', 'Root Cause', 'First Fix to Try'],
        rows: [
          ['Stage hangs at 199/200 tasks', 'Max task >10x median; Disk Spill GB spikes', 'Data skew on hot join/groupBy key (often NULL)', 'Filter NULLs, enable AQE skewJoin, or salt key'],
          ['SELECT COUNT(*) takes 10+ min', 'DESCRIBE DETAIL shows 100K+ tiny files', 'Uncompacted streaming micro-batches', 'Run OPTIMIZE + enable auto-compaction & Liquid'],
          ['ConcurrentAppendException', 'Two jobs update same table simultaneously', 'File-level OCC collision on overlapping files', 'Enable Deletion Vectors + partition/region ON predicate'],
          ['Executors OOM after 3 days', 'State store memory grows linearly forever', 'Unbounded stream-stream join or window agg', 'Add .withWatermark() on both streams + RocksDB'],
          ['Auto Loader lags 45+ min', 'Executors idle; thousands of S3 LIST calls', 'Directory listing mode on 10M+ object bucket', 'Switch cloudFiles.useNotifications = true'],
          ['Monthly DBU bill spikes 5x', 'system.billing.usage shows All-Purpose 24/7', 'Production ETL left on interactive cluster', 'Move to Job Cluster + Cluster Policy auto-term'],
          ['2 AM UnknownFieldException', 'Upstream added column or changed type', 'Strict schema without evolution mode', 'Set schemaEvolutionMode = "rescue"'],
          ['FileNotFoundException on reads', 'Concurrent reader after aggressive cleanup', 'VACUUM RETAIN 0 HOURS deleted live snapshots', 'Keep default 168h (7 days) retention'],
        ],
        deepLink: { label: 'See Spark UI → step 5', lessonId: 'm09-l1', stepIndex: 4 },
      },
    ],
    cards: [
      {
        title: 'Skew & Disk Spill Triage',
        summary: 'Adding worker nodes never fixes a single skewed partition pinned to one executor core. Confirm skew via the Task Duration Percentile table (min/median/p75/max).',
        tone: 'coral',
        bullets: [
          'Check shuffle read bytes per task for extreme outliers',
          'Handle NULL or default sentinel keys before wide joins',
          'Verify spark.sql.adaptive.skewJoin.enabled is true',
        ],
        deepLinks: [
          { label: 'See it: → step 3', lessonId: 'm02-l3', stepIndex: 2 },
          { label: '→ step 5', lessonId: 'm02-l3', stepIndex: 4 },
        ],
      },
      {
        title: 'Small Files & Slow Metadata',
        summary: 'When average Parquet file size drops under 10 MB, HTTP LIST and footer reads dominate query time instead of actual compute.',
        tone: 'amber',
        code: {
          language: 'sql',
          snippet: `DESCRIBE DETAIL sales.silver.events;
OPTIMIZE sales.silver.events;`,
        },
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm06-l2', stepIndex: 1 },
          { label: '→ step 4', lessonId: 'm06-l2', stepIndex: 3 },
        ],
      },
      {
        title: 'Delta OCC Write Conflicts',
        summary: 'ConcurrentAppendException and ConcurrentDeleteReadException happen on the driver during JSON commit validation inside _delta_log.',
        tone: 'lavender',
        bullets: [
          'Enable Deletion Vectors for Row-Level Concurrency',
          'Add disjoint predicates (e.g. region or date) to MERGE ON',
          'Never switch isolation down from WriteSerializable blindly',
        ],
        deepLinks: [
          { label: 'See it: → step 3', lessonId: 'm03-l2', stepIndex: 2 },
          { label: '→ step 6', lessonId: 'm03-l2', stepIndex: 5 },
        ],
      },
      {
        title: 'Reading Physical Plans Fast',
        summary: 'Read EXPLAIN FORMATTED from the bottom up: start at FileScan pruning stats, then look for Exchange (shuffle) nodes and missing Photon operators.',
        tone: 'sky',
        code: {
          language: 'sql',
          snippet: `EXPLAIN FORMATTED
SELECT region, SUM(amount)
FROM sales.gold.orders
WHERE order_date >= '2026-01-01'
GROUP BY region;`,
        },
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm09-l1', stepIndex: 1 },
          { label: '→ step 3', lessonId: 'm09-l1', stepIndex: 2 },
        ],
      },
      {
        title: 'Streaming Lag & State OOMs',
        summary: 'Always separate ingestion discovery lag (LIST vs SQS) from processing lag (batch duration > trigger interval) and state growth (missing watermarks).',
        tone: 'sage',
        bullets: [
          'Directory listing degrades past ~1M objects in a prefix',
          'Stream-stream joins require watermarks on both inputs',
          'Use availableNow=True for hourly batch cost savings',
        ],
        deepLinks: [
          { label: 'See it: → step 1', lessonId: 'm04-l2', stepIndex: 0 },
          { label: '→ step 4', lessonId: 'm04-l2', stepIndex: 3 },
        ],
      },
      {
        title: 'Runaway DBU Spend Audit',
        summary: 'Most surprise monthly bills stem from idle All-Purpose clusters running overnight with auto-termination disabled or oversized static workers.',
        tone: 'amber',
        code: {
          language: 'sql',
          snippet: `SELECT sku_name, SUM(usage_quantity) AS dbus
FROM system.billing.usage
WHERE usage_date >= current_date() - 30
GROUP BY sku_name
ORDER BY dbus DESC;`,
        },
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm09-l3', stepIndex: 1 },
          { label: '→ step 1', lessonId: 'm07-l2', stepIndex: 0 },
        ],
      },
    ],
  },
  {
    id: 'cs-cert',
    group: 'course',
    title: 'Databricks Certification Track Map',
    subtitle: 'Official exam domain blueprint for both Data Engineer Associate and Data Engineer Professional—mapped straight to animated Learn labs.',
    isFull: true,
    progression: ['Associate Core', 'Delta + DLT', 'Governance & Jobs', 'Pro Streaming', 'Pro Tuning & Ops'],
    tables: [
      {
        title: 'Data Engineer Associate — Exam Domain Weights',
        subtitle: 'Focuses on Lakehouse fundamentals, Medallion pipelines, DLT, Workflows, and Unity Catalog basics',
        columns: ['Exam Domain', 'Weight', 'Core Topics Tested', 'Key Lab'],
        rows: [
          ['Databricks Intelligence Platform', '10%', 'Lakehouse vs Warehouse, compute tiers, Photon basics', 'm01-l4 · m07-l2'],
          ['Development & Ingestion', '30%', 'Auto Loader, COPY INTO, Parquet, _delta_log, JSON parsing', 'm04-l2 · m03-l2'],
          ['Data Processing & Transformations', '31%', 'Medallion, MERGE INTO, SCD Type 1/2, DLT expectations', 'm05-l1 · m05-l2 · m05-l3'],
          ['Productionizing Data Pipelines', '18%', 'Lakeflow Jobs DAGs, retries, Repair & Rerun, DABs intro', 'm07-l1 · m07-l3'],
          ['Data Governance & Quality', '11%', 'Unity Catalog 3-level namespace, Managed vs External, RBAC', 'm08-l1'],
        ],
        deepLink: { label: 'Start Lakehouse → step 4', lessonId: 'm01-l4', stepIndex: 3 },
      },
      {
        title: 'Data Engineer Professional — Exam Domain Weights',
        subtitle: 'Tests production architecture, streaming state, performance tuning, CI/CD, security, and monitoring',
        columns: ['Exam Domain', 'Weight', 'Core Topics Tested', 'Key Lab'],
        rows: [
          ['Data Processing (Streaming + CDC)', '30%', 'Watermarks, RocksDB, SCD2 MERGE, Idempotency, Auto Loader notifications', 'm04-l2 · m05-l2'],
          ['Data Modeling & Storage Layout', '20%', 'Liquid Clustering, Z-Order, Deletion Vectors, UniForm, Star Schema', 'm06-l2 · m03-l2'],
          ['Data Security & Governance', '18%', 'Dynamic Views, Row Filters, Column Masks, Delta Sharing, Audit logs', 'm08-l1 · m09-l3'],
          ['Monitoring & Logging', '12%', 'Spark UI plans, Exchange hotspots, Lakehouse Monitoring, Billing tables', 'm09-l1 · m09-l3'],
          ['Testing, Deployment & FinOps', '20%', 'DABs CI/CD, Repair & Rerun, Job vs Serverless vs All-Purpose, Cluster Policies', 'm07-l3 · m07-l2'],
        ],
        deepLink: { label: 'Start Skew & AQE → step 5', lessonId: 'm02-l3', stepIndex: 4 },
      },
    ],
    cards: [
      {
        title: 'Associate High-Yield Trio',
        summary: 'Nearly two-thirds of Associate exam questions revolve around Lakehouse architecture, Medallion + DLT pipelines, and MERGE INTO idempotency.',
        tone: 'sage',
        bullets: [
          'Know DROP TABLE differences for Managed vs External tables',
          'Know EXPECT DROP ROW vs EXPECT FAIL UPDATE behavior',
          'Know why Job Clusters beat All-Purpose for scheduled ETL',
        ],
        deepLinks: [
          { label: 'See it: → step 6', lessonId: 'm08-l1', stepIndex: 5 },
          { label: '→ step 3', lessonId: 'm05-l3', stepIndex: 2 },
        ],
      },
      {
        title: 'Professional High-Yield Trio',
        summary: 'Pro scenarios present failing production systems and ask for the minimal, lowest-cost, zero-downtime fix rather than simply adding larger clusters.',
        tone: 'lavender',
        bullets: [
          'Diagnose skew, spill, and tiny files from Spark UI stats',
          'Protect PII centrally with Row Filters & Column Masks',
          'Automate promotions across Dev/Stage/Prod with DABs',
        ],
        deepLinks: [
          { label: 'See it: → step 5', lessonId: 'm09-l1', stepIndex: 4 },
          { label: '→ step 4', lessonId: 'm08-l1', stepIndex: 3 },
        ],
      },
      {
        title: 'Common Exam Distractors to Avoid',
        summary: 'Eliminate options that recommend legacy patterns when Databricks-native declarative or serverless defaults exist.',
        tone: 'amber',
        bullets: [
          'Avoid Trigger.Once (prefer trigger(availableNow=True))',
          'Avoid disabling VACUUM retention checks blindly',
          'Avoid manual Hive partitioning under 1 TB (use Liquid)',
        ],
        deepLinks: [
          { label: 'See it: → step 6', lessonId: 'm04-l2', stepIndex: 5 },
          { label: '→ step 4', lessonId: 'm06-l2', stepIndex: 3 },
        ],
      },
    ],
  },
];
