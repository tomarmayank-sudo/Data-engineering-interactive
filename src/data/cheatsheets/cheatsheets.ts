import { Cheatsheet } from '../../types/schema';
import { EXTRA_COURSE_CHEATSHEETS } from './courseCheatsheets';
import { EXTRA_MODULE_CHEATSHEETS } from './moduleCheatsheets';

export const CHEATSHEETS: Cheatsheet[] = [
  /* ===================== ACROSS THE COURSE (4) ===================== */
  {
    id: 'cs-numbers',
    group: 'course',
    title: 'Numbers to Know',
    subtitle: 'The exact Databricks & Spark defaults, thresholds, and sweet spots worth memorizing for production and exams.',
    isFull: true,
    progression: ['10 MB Broadcast', '64 MB AQE Target', '128 MB–1 GB Files', '200 Shuffle Parts', '168 hr VACUUM'],
    numbersToRemember: [
      {
        label: 'Ideal Delta Parquet file size',
        value: '128 MB – 1 GB',
        note: 'Sweet spot balancing HTTP LIST cost against parallel scan granularity.',
        deepLink: { label: '→ step 6', lessonId: 'm01-l3', stepIndex: 5 },
      },
      {
        label: 'Default spark.sql.shuffle.partitions',
        value: '200',
        note: 'Often too big for tiny tables (let AQE coalesce) or too small for multi-TB joins.',
        deepLink: { label: '→ step 2', lessonId: 'm02-l3', stepIndex: 1 },
      },
      {
        label: 'Default autoBroadcastJoinThreshold',
        value: '10 MB',
        note: 'Tables smaller than this broadcast into every executor’s RAM with zero shuffle.',
        deepLink: { label: '→ step 6', lessonId: 'm02-l3', stepIndex: 5 },
      },
      {
        label: 'AQE advisoryPartitionSizeInBytes',
        value: '64 MB',
        note: 'Target size when AQE coalesces tiny post-shuffle partitions.',
        deepLink: { label: '→ step 6', lessonId: 'm02-l3', stepIndex: 5 },
      },
      {
        label: 'AQE skew detection factor & min size',
        value: '5× median & 256 MB',
        note: 'A partition triggers auto-splitting only when exceeding both thresholds.',
        deepLink: { label: '→ step 5', lessonId: 'm02-l3', stepIndex: 4 },
      },
      {
        label: 'Delta checkpoint creation interval',
        value: 'Every 10 commits',
        note: 'Compacts recent JSON logs into a fast binary .checkpoint.parquet.',
        deepLink: { label: '→ step 4', lessonId: 'm03-l2', stepIndex: 3 },
      },
      {
        label: 'Default VACUUM retention period',
        value: '7 days (168 hrs)',
        note: 'Minimum safe default preventing FileNotFoundException on active readers.',
        deepLink: { label: '→ step 5', lessonId: 'm03-l2', stepIndex: 4 },
      },
      {
        label: 'Default Delta log retention',
        value: '30 days',
        note: 'Controls how far back DESCRIBE HISTORY metadata stays readable.',
        deepLink: { label: '→ step 5', lessonId: 'm03-l2', stepIndex: 4 },
      },
      {
        label: 'Max recommended Liquid Clustering keys',
        value: '4 columns',
        note: 'Pick the highest-leverage WHERE / JOIN columns first.',
        deepLink: { label: '→ step 4', lessonId: 'm06-l2', stepIndex: 3 },
      },
    ],
  },
  {
    id: 'cs-pick',
    group: 'course',
    title: 'Which One to Pick?',
    subtitle: 'Side-by-side decision matrices for every common Databricks architecture and exam trade-off.',
    isFull: true,
    progression: ['Ingest', 'Layout', 'Join', 'Table Type', 'Compute'],
    tables: [
      {
        title: 'Auto Loader vs COPY INTO',
        subtitle: 'Incremental cloud file ingestion into Delta Lake',
        columns: ['Dimension', 'Auto Loader (cloudFiles)', 'COPY INTO'],
        rows: [
          ['Scale limit', 'Billions of files (queue mode)', 'Thousands to low millions'],
          ['Syntax', 'PySpark/SQL Streaming Table', 'Idempotent SQL batch command'],
          ['Schema drift', 'Built-in evolution + _rescued_data', 'Basic schema merge'],
          ['Best pick when', 'Continuous or growing production lakes', 'Simple infrequent SQL drops'],
        ],
        deepLink: { label: 'See Auto Loader → step 2', lessonId: 'm04-l2', stepIndex: 1 },
      },
      {
        title: 'Partitioning vs Z-Order vs Liquid Clustering',
        subtitle: 'Physical data skipping strategies',
        columns: ['Strategy', 'Incremental?', 'Key Evolution', 'Recommendation'],
        rows: [
          ['Hive PARTITIONED BY', 'No (rigid dirs)', 'Full table rewrite', 'Legacy >1 TB only'],
          ['OPTIMIZE ZORDER BY', 'No (heavy rewrite)', 'Rewrite required', 'Existing partitioned tables'],
          ['Liquid CLUSTER BY', 'Yes (Hilbert curve)', 'Instant ALTER TABLE', 'Default for all new tables'],
        ],
        deepLink: { label: 'See comparison → step 4', lessonId: 'm06-l2', stepIndex: 3 },
      },
      {
        title: 'Managed vs External Tables (Unity Catalog)',
        subtitle: 'Who owns the underlying cloud Parquet files?',
        columns: ['Behavior', 'Managed Table', 'External Table'],
        rows: [
          ['Location clause', 'No (UC manages path)', 'Explicit LOCATION "s3://..."'],
          ['On DROP TABLE', 'Deletes metadata AND files', 'Deletes metadata ONLY'],
          ['Predictive Optimization', 'Supported automatically', 'Limited / manual'],
        ],
        deepLink: { label: 'See UC behavior → step 6', lessonId: 'm08-l1', stepIndex: 5 },
      },
      {
        title: 'Broadcast vs Sort-Merge vs Shuffle Hash Join',
        subtitle: 'Spark physical join operators',
        columns: ['Strategy', 'Network Shuffle', 'When to Use'],
        rows: [
          ['Broadcast Hash (BHJ)', 'Zero on large table', 'One side fits in RAM (< 10–100 MB)'],
          ['Sort-Merge (SMJ)', 'Both sides shuffled + sorted', 'Default safe join for two huge tables'],
          ['Shuffle Hash (SHJ)', 'Both sides shuffled, no sort', 'One side fits in partition RAM; Photon loves it'],
        ],
        deepLink: { label: 'See Broadcast → step 6', lessonId: 'm02-l3', stepIndex: 5 },
      },
      {
        title: 'Job Cluster vs All-Purpose vs Serverless',
        subtitle: 'Matching compute tier to workload & budget',
        columns: ['Tier', 'Startup', 'DBU Rate', 'Best For'],
        rows: [
          ['All-Purpose Cluster', '3–5 min', 'Highest', 'Interactive dev notebooks only'],
          ['Ephemeral Job Cluster', '2–4 min', 'Low', 'Scheduled production batch ETL'],
          ['Serverless SQL / Jobs', 'Instant', 'Elastic / pay-per-use', 'BI dashboards & bursty pipelines'],
        ],
      },
    ],
  },
  ...EXTRA_COURSE_CHEATSHEETS,

  /* ===================== MODULE CHEATSHEETS (10) ===================== */
  EXTRA_MODULE_CHEATSHEETS[0], // cs-m01
  {
    id: 'cs-m02',
    group: 'module',
    moduleNumber: '02',
    title: 'Apache Spark Internals',
    subtitle: 'Driver/Executor DAG, narrow vs wide, shuffle, skew salting, AQE, Catalyst, and Photon.',
    isFull: true,
    progression: ['DAG Plan', 'Narrow Map', 'Wide Shuffle', 'Skew Split', 'AQE Coalesce'],
    cards: [
      {
        title: 'Narrow vs Wide Transformations',
        summary: 'Narrow ops (filter, select, withColumn) stay inside one partition. Wide ops (groupBy, join, distinct) trigger a network shuffle boundary.',
        tone: 'sky',
        bullets: ['Actions (count, write, show) trigger lazy evaluation', 'Minimize wide boundaries by filtering early'],
        deepLinks: [{ label: 'See it: → step 1', lessonId: 'm02-l3', stepIndex: 0 }, { label: '→ step 2', lessonId: 'm02-l3', stepIndex: 1 }],
      },
      {
        title: 'Spotting 199/200 Data Skew',
        summary: 'When max task duration is >10× median and spill-to-disk spikes, a single hot key (often NULL) is pinning one core.',
        tone: 'coral',
        bullets: ['Adding workers never fixes a single skewed partition', 'Separate NULLs, salt keys, or rely on AQE skew splitting'],
        deepLinks: [{ label: 'See it: → step 3', lessonId: 'm02-l3', stepIndex: 2 }],
      },
      {
        title: 'Adaptive Query Execution (AQE)',
        summary: 'Inspects actual shuffle bytes at runtime to coalesce small partitions, convert SMJ → Broadcast, and split skew.',
        tone: 'sage',
        code: {
          language: 'python',
          snippet: `spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")`,
        },
        deepLinks: [{ label: 'See it: → step 5', lessonId: 'm02-l3', stepIndex: 4 }, { label: '→ step 6', lessonId: 'm02-l3', stepIndex: 5 }],
      },
    ],
  },
  {
    id: 'cs-m03',
    group: 'module',
    moduleNumber: '03',
    title: 'Delta Lake & Storage',
    subtitle: 'ACID _delta_log JSON commits, OCC, checkpoints, Time Travel, VACUUM, and Deletion Vectors.',
    isFull: true,
    progression: ['Raw Parquet', '_delta_log JSON', 'OCC Check', '10-Commit Ckpt', 'Deletion Vectors'],
    cards: [
      {
        title: 'Atomic JSON Commits (_delta_log)',
        summary: 'Data files are written first, invisible to readers. One indivisible JSON commit makes the new snapshot live instantaneously.',
        tone: 'lavender',
        bullets: ['Readers never block writers (MVCC)', 'Checkpoint Parquet created every 10 commits'],
        deepLinks: [{ label: 'See it: → step 2', lessonId: 'm03-l2', stepIndex: 1 }, { label: '→ step 4', lessonId: 'm03-l2', stepIndex: 3 }],
      },
      {
        title: 'Time Travel, RESTORE & VACUUM',
        summary: 'Logical tombstones keep old files safe until VACUUM physically deletes unreferenced files older than 7 days (168 hours).',
        tone: 'amber',
        code: {
          language: 'sql',
          snippet: `RESTORE TABLE sales.orders TO VERSION AS OF 12;
VACUUM sales.orders RETAIN 168 HOURS;`,
        },
        deepLinks: [{ label: 'See it: → step 5', lessonId: 'm03-l2', stepIndex: 4 }],
      },
      {
        title: 'Deletion Vectors & UniForm',
        summary: 'Roaring bitmaps avoid rewriting 1 GB Parquet files during row deletes/merges. UniForm emits Iceberg metadata zero-copy.',
        tone: 'sage',
        code: {
          language: 'sql',
          snippet: `ALTER TABLE sales.orders SET TBLPROPERTIES (
  'delta.enableDeletionVectors' = 'true'
);`,
        },
        deepLinks: [{ label: 'See it: → step 6', lessonId: 'm03-l2', stepIndex: 5 }, { label: '→ step 7', lessonId: 'm03-l2', stepIndex: 6 }],
      },
    ],
  },
  ...EXTRA_MODULE_CHEATSHEETS.slice(1), // cs-m04 through cs-m10
];
