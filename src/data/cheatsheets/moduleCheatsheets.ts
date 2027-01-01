import { Cheatsheet } from '../../types/schema';

export const EXTRA_MODULE_CHEATSHEETS: Cheatsheet[] = [
  {
    id: 'cs-m01',
    group: 'module',
    moduleNumber: '01',
    title: 'Foundations & Parquet',
    subtitle: 'OLTP vs OLAP, Star Schema, SCD Type 1/2, columnar Parquet compression, and the Lakehouse paradigm.',
    isFull: true,
    progression: ['OLTP Row Store', 'Star & SCD2', 'Parquet Columnar', 'Data Lake', 'Unified Lakehouse'],
    cards: [
      {
        title: 'OLTP vs OLAP Workloads',
        summary: 'OLTP databases optimize single-row ACID lookups using row-oriented storage. OLAP engines scan millions of rows across a few columns—running BI directly on production checkout locks users out.',
        tone: 'sky',
        bullets: [
          'Always isolate analytics behind a read replica or CDC feed',
          'Row stores waste 90%+ disk I/O on wide analytical SUM queries',
        ],
        deepLinks: [
          { label: 'See it: → step 1', lessonId: 'm01-l1', stepIndex: 0 },
          { label: '→ step 3', lessonId: 'm01-l1', stepIndex: 2 },
        ],
      },
      {
        title: 'Star Schema & SCD Type 2',
        summary: 'Star schemas pair a narrow fact table with wide denormalized dimensions for fewer joins. SCD Type 2 preserves full historical truth using effective_start, effective_end, and is_current flags.',
        tone: 'lavender',
        code: {
          language: 'sql',
          snippet: `-- Current active row per customer
SELECT * FROM dim_customer
WHERE is_current = true;`,
        },
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm01-l2', stepIndex: 1 },
          { label: '→ step 6', lessonId: 'm01-l2', stepIndex: 5 },
        ],
      },
      {
        title: 'Parquet Columnar Pruning & Stats',
        summary: 'Parquet groups rows into row groups, stores min/max statistics per column chunk, and compresses repeated values with Dictionary and RLE encoding—cutting cloud scan I/O up to 98%.',
        tone: 'sage',
        bullets: [
          'Column pruning skips unread columns entirely',
          'Predicate pushdown skips entire row groups via min/max stats',
        ],
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm01-l3', stepIndex: 1 },
          { label: '→ step 3', lessonId: 'm01-l3', stepIndex: 2 },
        ],
      },
      {
        title: 'Warehouse vs Lake vs Lakehouse',
        summary: 'The Lakehouse removes the two-tier ETL tax by layering ACID transactions, schema governance, and fast SQL performance directly atop cheap open cloud object storage.',
        tone: 'amber',
        bullets: [
          'One governed copy serves BI, Spark ETL, streaming, and ML',
          'Zero proprietary vendor storage lock-in (Parquet/Delta/Iceberg)',
        ],
        deepLinks: [
          { label: 'See it: → step 3', lessonId: 'm01-l4', stepIndex: 2 },
          { label: '→ step 4', lessonId: 'm01-l4', stepIndex: 3 },
        ],
      },
    ],
  },
  {
    id: 'cs-m04',
    group: 'module',
    moduleNumber: '04',
    title: 'Ingestion & Streaming',
    subtitle: 'Auto Loader discovery modes, schema rescue, watermarks, exactly-once checkpoints, and trigger(availableNow).',
    isFull: true,
    progression: ['Discovery Mode', 'Schema Rescue', 'Watermarks', 'Checkpoints', 'availableNow'],
    cards: [
      {
        title: 'Auto Loader: Listing vs Notifications',
        summary: 'Directory listing recursively scans cloud prefixes on every trigger and stalls past millions of objects. File notification mode listens to SQS/Event Grid queues in O(new files) time.',
        tone: 'sky',
        code: {
          language: 'python',
          snippet: `(spark.readStream.format("cloudFiles")
  .option("cloudFiles.format", "json")
  .option("cloudFiles.useNotifications", "true")
  .load("/Volumes/raw/events"))`,
        },
        deepLinks: [
          { label: 'See it: → step 1', lessonId: 'm04-l2', stepIndex: 0 },
          { label: '→ step 2', lessonId: 'm04-l2', stepIndex: 1 },
        ],
      },
      {
        title: 'Schema Drift & _rescued_data',
        summary: 'Unexpected upstream fields or bad type casts never have to crash a 2 AM pipeline. Rescue mode captures drifted data safely inside a JSON _rescued_data column for replay.',
        tone: 'amber',
        bullets: [
          'Always specify cloudFiles.schemaLocation in persistent storage',
          'Use addNewColumns for expected additive fields',
        ],
        deepLinks: [{ label: 'See it: → step 3', lessonId: 'm04-l2', stepIndex: 2 }],
      },
      {
        title: 'Watermarks & Bounded State',
        summary: 'Stateful aggregations and stream-stream joins grow memory forever without a watermark. A watermark defines how late an event can arrive before Spark evicts old window state.',
        tone: 'coral',
        code: {
          language: 'python',
          snippet: `events.withWatermark("event_ts", "10 minutes")`,
        },
        deepLinks: [{ label: 'See it: → step 4', lessonId: 'm04-l2', stepIndex: 3 }],
      },
      {
        title: 'Checkpoints & trigger(availableNow)',
        summary: 'RocksDB checkpointing guarantees end-to-end exactly-once writes to Delta. Pair it with trigger(availableNow=True) to process all queued files incrementally at batch-job cost.',
        tone: 'sage',
        bullets: [
          'Never delete or share checkpointLocation across two streams',
          'Replaces deprecated Trigger.Once completely',
        ],
        deepLinks: [
          { label: 'See it: → step 5', lessonId: 'm04-l2', stepIndex: 4 },
          { label: '→ step 6', lessonId: 'm04-l2', stepIndex: 5 },
        ],
      },
    ],
  },
  {
    id: 'cs-m05',
    group: 'module',
    moduleNumber: '05',
    title: 'Medallion & DLT',
    subtitle: 'Bronze/Silver/Gold design, idempotent MERGE INTO upserts, Lakeflow Declarative Pipelines, and quality expectations.',
    isFull: true,
    progression: ['Bronze Raw', 'Silver Clean', 'Gold BI', 'Idempotent MERGE', 'DLT Expectations'],
    cards: [
      {
        title: 'Bronze → Silver → Gold Responsibilities',
        summary: 'Bronze preserves immutable raw history for bug replay. Silver deduplicates, enforces types, and conforms entities. Gold serves pre-aggregated, low-latency business KPIs.',
        tone: 'sage',
        bullets: [
          'Never transform or drop bad payloads before landing Bronze',
          'Restrict analyst read access on raw Bronze PII layers',
        ],
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm05-l1', stepIndex: 1 },
          { label: '→ step 5', lessonId: 'm05-l1', stepIndex: 4 },
        ],
      },
      {
        title: 'Idempotent MERGE INTO Rules',
        summary: 'Retries must never duplicate rows. Deduplicate your staging source before merging, and add partition/cluster filters to the ON clause so Delta skips untouched Parquet files.',
        tone: 'sky',
        code: {
          language: 'sql',
          snippet: `MERGE INTO silver.orders t
USING deduped_updates s
ON t.order_id = s.order_id AND t.order_date >= '2026-10-01'
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;`,
        },
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm05-l2', stepIndex: 1 },
          { label: '→ step 4', lessonId: 'm05-l2', stepIndex: 3 },
        ],
      },
      {
        title: 'Streaming Tables vs Materialized Views',
        summary: 'In Lakeflow Declarative Pipelines (DLT), Streaming Tables process append-only inputs incrementally exactly once. Materialized Views handle joins and aggregations automatically.',
        tone: 'lavender',
        bullets: [
          'Use Streaming Tables for Bronze ingestion & CDC feeds',
          'Use Materialized Views for Silver/Gold BI rollups',
        ],
        deepLinks: [
          { label: 'See it: → step 1', lessonId: 'm05-l3', stepIndex: 0 },
          { label: '→ step 2', lessonId: 'm05-l3', stepIndex: 1 },
        ],
      },
      {
        title: 'Expectations & Quarantine Pattern',
        summary: 'Choose WARN (log only), DROP ROW (clean silently), or FAIL UPDATE (halt on critical SLA break). Route dropped rows to a separate quarantine table when you need replayability.',
        tone: 'amber',
        code: {
          language: 'sql',
          snippet: `CONSTRAINT valid_amount EXPECT (amount_usd > 0) ON VIOLATION DROP ROW`,
        },
        deepLinks: [
          { label: 'See it: → step 3', lessonId: 'm05-l3', stepIndex: 2 },
          { label: '→ step 5', lessonId: 'm05-l3', stepIndex: 4 },
        ],
      },
    ],
  },
  {
    id: 'cs-m06',
    group: 'module',
    moduleNumber: '06',
    title: 'Optimization & Clustering',
    subtitle: 'Avoiding over-partitioning, Z-Order vs Liquid Clustering, automatic clustering, and Broadcast joins.',
    isFull: true,
    progression: ['Unclustered Scan', 'Over-Partition Trap', 'Z-Order Rewrite', 'Liquid Clustering', 'Auto Optimize'],
    cards: [
      {
        title: 'Over-Partitioning Small-Files Trap',
        summary: 'Partitioning by high-cardinality columns (user_id, exact timestamp) explodes millions of tiny 25 KB files. Never partition tables smaller than 1 TB or where partitions average under 1 GB.',
        tone: 'coral',
        bullets: [
          'File listing latency dominates short dashboard queries',
          'Use DESCRIBE DETAIL to monitor avg file size',
        ],
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm06-l2', stepIndex: 1 },
          { label: '→ step 1', lessonId: 'm06-l2', stepIndex: 0 },
        ],
      },
      {
        title: 'Liquid Clustering (Default Layout)',
        summary: 'Liquid Clustering replaces both rigid Hive partitioning and expensive full-table Z-Order rewrites. Keys cluster incrementally using Hilbert curves and can evolve with zero rewrite.',
        tone: 'sage',
        code: {
          language: 'sql',
          snippet: `CREATE TABLE sales.silver.orders (
  order_date DATE, region STRING, amount DOUBLE
) USING DELTA
CLUSTER BY (order_date, region);`,
        },
        deepLinks: [
          { label: 'See it: → step 4', lessonId: 'm06-l2', stepIndex: 3 },
          { label: '→ step 5', lessonId: 'm06-l2', stepIndex: 4 },
        ],
      },
      {
        title: 'Eliminating Shuffles with Broadcast',
        summary: 'When joining a massive fact table with a small dimension (<10 MB default threshold, or tunable safely up to ~100 MB), broadcasting sends the small table to every executor and avoids shuffling facts.',
        tone: 'sky',
        bullets: [
          'AQE automatically converts Sort-Merge to Broadcast post-filter',
          'Never broadcast multi-GB tables (causes Driver/Executor OOM)',
        ],
        deepLinks: [{ label: 'See it: → step 6', lessonId: 'm02-l3', stepIndex: 5 }],
      },
    ],
  },
  {
    id: 'cs-m07',
    group: 'module',
    moduleNumber: '07',
    title: 'Orchestration & DataOps',
    subtitle: 'Lakeflow Jobs DAGs, Repair & Rerun, compute tier selection, Databricks Asset Bundles (DABs), and CI/CD promotion.',
    isFull: true,
    progression: ['Task DAG', 'Branch & Loop', 'Repair & Rerun', 'Right Compute', 'DABs CI/CD'],
    cards: [
      {
        title: 'Multi-Task DAGs & Repair-and-Rerun',
        summary: 'Orchestrate Bronze, Silver, Gold, and BI refresh in a single Lakeflow Job with conditional If/Else checks, For-Each loops, and Repair-and-Rerun so failed steps retry without paying to recompute succeeded tasks.',
        tone: 'sky',
        bullets: [
          'File-arrival triggers beat polling cron schedules',
          'Share Job Clusters across tasks to avoid repeated cold boots',
        ],
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm07-l1', stepIndex: 1 },
          { label: '→ step 5', lessonId: 'm07-l1', stepIndex: 4 },
        ],
      },
      {
        title: 'Compute Tier Selection Rules',
        summary: 'All-Purpose clusters charge interactive DBU rates and stay running if forgotten. Run predictable long ETL on ephemeral Job Clusters and bursty short jobs or BI SQL on Serverless.',
        tone: 'amber',
        bullets: [
          'Enforce auto-termination max via Cluster Policies',
          'Use Spot instances on fault-tolerant workers—never on the Driver',
        ],
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm07-l2', stepIndex: 1 },
          { label: '→ step 3', lessonId: 'm07-l2', stepIndex: 2 },
        ],
      },
      {
        title: 'Databricks Asset Bundles (DABs)',
        summary: 'Replace manual ClickOps UI edits with databricks.yml checked into Git. Deploy isolated Dev sandboxes, run automated PR tests, and promote cleanly through Staging to Prod.',
        tone: 'sage',
        code: {
          language: 'yaml',
          snippet: `bundle:
  name: orders_etl
targets:
  dev:
    mode: development
  prod:
    mode: production`,
        },
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm07-l3', stepIndex: 1 },
          { label: '→ step 5', lessonId: 'm07-l3', stepIndex: 4 },
        ],
      },
    ],
  },
  {
    id: 'cs-m08',
    group: 'module',
    moduleNumber: '08',
    title: 'Unity Catalog Governance',
    subtitle: 'Central metastore, 3-level namespace, Managed vs External tables, Volumes, Row Filters, Column Masks, and Delta Sharing.',
    isFull: true,
    progression: ['Single Metastore', 'catalog.schema.table', 'Row/Col Masks', 'Auto Lineage', 'Delta Sharing'],
    cards: [
      {
        title: '3-Level Namespace & Central RBAC',
        summary: 'Unity Catalog unifies governance across workspaces using catalog.schema.table. Grant privileges to groups and Service Principals using least privilege instead of individual users.',
        tone: 'lavender',
        bullets: [
          'Requires USE CATALOG + USE SCHEMA + SELECT to read a table',
          'Volumes govern raw unstructured files (PDFs, JSON, models)',
        ],
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm08-l1', stepIndex: 1 },
          { label: '→ step 3', lessonId: 'm08-l1', stepIndex: 2 },
        ],
      },
      {
        title: 'Dynamic Row Filters & Column Masks',
        summary: 'Protect PII in one single copy of the table rather than maintaining risky cloned views. Masks redact SSN/email and filters scope rows by region automatically across SQL, Python, and BI.',
        tone: 'sage',
        code: {
          language: 'sql',
          snippet: `ALTER TABLE crm.silver.customers
ALTER COLUMN ssn SET MASK security.fn_mask_ssn;`,
        },
        deepLinks: [{ label: 'See it: → step 4', lessonId: 'm08-l1', stepIndex: 3 }],
      },
      {
        title: 'Managed vs External & Delta Sharing',
        summary: 'Dropping a Managed table deletes both metadata and cloud files; dropping an External table removes metadata only. Use Delta Sharing to expose live tables externally with zero copies.',
        tone: 'sky',
        bullets: [
          'Prefer Managed tables to unlock full Predictive Optimization',
          'Always restrict raw Bronze Volume reads away from BI groups',
        ],
        deepLinks: [
          { label: 'See it: → step 5', lessonId: 'm08-l1', stepIndex: 4 },
          { label: '→ step 6', lessonId: 'm08-l1', stepIndex: 5 },
        ],
      },
    ],
  },
  {
    id: 'cs-m09',
    group: 'module',
    moduleNumber: '09',
    title: 'Observability & FinOps',
    subtitle: 'Spark UI query plans, Exchange hotspots, Photon checks, system.billing.usage chargeback, and Lakehouse Monitoring.',
    isFull: true,
    progression: ['Catalyst Plan', 'Scan Pruning', 'Exchange Audit', 'Billing Tables', 'Drift Alerts'],
    cards: [
      {
        title: '2-Minute Spark UI Diagnostic Flow',
        summary: 'Start at the SQL/DataFrame DAG tab, verify FileScan pruned unnecessary files, spot Exchange nodes shuffling huge GBs, confirm Photon execution, and inspect task percentiles for skew.',
        tone: 'sky',
        bullets: [
          'Watch for Python UDFs breaking Photon vectorized operators',
          'Compare Shuffle Write bytes against filtered input size',
        ],
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm09-l1', stepIndex: 1 },
          { label: '→ step 6', lessonId: 'm09-l1', stepIndex: 5 },
        ],
      },
      {
        title: 'DBU FinOps via System Tables',
        summary: 'Join system.billing.usage with system.billing.list_prices and custom workspace/cluster tags to attribute exact monthly dollars per team, pipeline, or business domain.',
        tone: 'amber',
        code: {
          language: 'sql',
          snippet: `SELECT custom_tags['cost_center'] AS team,
       SUM(usage_quantity) AS dbus
FROM system.billing.usage
GROUP BY team ORDER BY dbus DESC;`,
        },
        deepLinks: [
          { label: 'See it: → step 2', lessonId: 'm09-l3', stepIndex: 1 },
          { label: '→ step 6', lessonId: 'm09-l3', stepIndex: 5 },
        ],
      },
      {
        title: 'Audit Logs & Drift Monitoring',
        summary: 'Use system.access.audit to answer who read sensitive PII, and attach Lakehouse Monitoring to Gold tables to catch null spikes and statistical drift before dashboards go wrong.',
        tone: 'lavender',
        bullets: [
          'Alert when percent_null or row counts breach historical bounds',
          'Retain audit trails in immutable storage for compliance',
        ],
        deepLinks: [
          { label: 'See it: → step 3', lessonId: 'm09-l3', stepIndex: 2 },
          { label: '→ step 5', lessonId: 'm09-l3', stepIndex: 4 },
        ],
      },
    ],
  },
  {
    id: 'cs-m10',
    group: 'module',
    moduleNumber: '10',
    title: 'Large-Scale Systems',
    subtitle: 'Petabyte clickstream, real-time fraud feature stores, enterprise Data Mesh, and governed production RAG architectures.',
    isFull: true,
    progression: ['Clickstream Edge', 'Online Features', 'Data Mesh', 'Clean Rooms', 'Production RAG'],
    cards: [
      {
        title: 'Petabyte Clickstream Design',
        summary: 'At millions of events/sec, batch protobuf telemetry at the edge, align Kafka partitions with Spark consumer cores, auto-compact micro-batches, and cluster by (event_date, tenant_id).',
        tone: 'sky',
        bullets: [
          'Pair watermarks + RocksDB for bounded 5-min session windows',
          'Enable Predictive Optimization across hot/cold Delta tables',
        ],
        deepLinks: [
          { label: 'See it: → step 4', lessonId: 'm04-l2', stepIndex: 3 },
          { label: '→ step 4', lessonId: 'm06-l2', stepIndex: 3 },
        ],
      },
      {
        title: 'Real-Time Fraud Feature Store',
        summary: 'Compute velocity features once in streaming Delta tables with Change Data Feed enabled, then mirror to Online Tables so Model Serving scores card auths in under 30 ms end-to-end.',
        tone: 'sage',
        bullets: [
          'Point-in-time ASOF joins prevent future label leakage',
          'Champion/Challenger shadow traffic validates new models safely',
        ],
        deepLinks: [
          { label: 'See it: → step 5', lessonId: 'm04-l2', stepIndex: 4 },
          { label: '→ step 5', lessonId: 'm09-l3', stepIndex: 4 },
        ],
      },
      {
        title: 'Multi-Domain Data Mesh & AI RAG',
        summary: 'Unify dozens of domain catalogs under one UC metastore using DABs, Delta Sharing, and Lakehouse Federation—and feed governed UC Volumes directly into Delta Sync Vector Search.',
        tone: 'lavender',
        bullets: [
          'Propagate user ACL groups into Vector Search pre-filters',
          'Deduplicate document chunks by content hash before embedding',
        ],
        deepLinks: [
          { label: 'See it: → step 5', lessonId: 'm08-l1', stepIndex: 4 },
          { label: '→ step 2', lessonId: 'm07-l3', stepIndex: 1 },
        ],
      },
    ],
  },
];
