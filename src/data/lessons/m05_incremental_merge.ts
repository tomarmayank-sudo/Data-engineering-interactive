import { FullLesson } from '../../types/schema';

export const m05IncrementalMerge: FullLesson = {
  id: 'm05-l2',
  moduleNumber: '05',
  moduleTitle: 'Medallion & Transformations',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Incremental Processing & MERGE INTO Idempotency',
  subtitle: 'Write pipelines that safely retry on failure without duplicating rows—and prune target files 99% inside MERGE ON clauses.',
  duration: '10 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Why naive APPEND jobs silently double-count revenue when retried',
    'What “idempotent” means—running a job 1× or 5× produces the exact same table',
    'Why you MUST deduplicate your source micro-batch before MERGE INTO',
    'How adding a partition/cluster filter to the ON clause avoids full-table MERGE scans',
    'How Deletion Vectors turn slow copy-on-write MERGEs into sub-10-second updates',
  ],
  steps: [
    {
      id: 'append-duplicate-bug',
      shortTitle: 'Duplicate retry bug',
      headline: 'Retrying a failed APPEND job silently duplicates yesterday’s orders',
      paragraphs: [
        'Suppose a nightly batch job reads yesterday’s 1 million orders and runs `write.mode("append")`. It finishes 95% of writes, hits a transient network glitch, and Airflow/Jobs retries the task.',
        'Because `APPEND` has zero memory of what already landed, **1.95 million rows** are now inside Silver—inflating executive revenue dashboards until someone notices.',
      ],
      kpis: [
        { label: 'IDEMPOTENT?', value: 'NO ✗', tone: 'bad', note: 'Unsafe retry' },
        { label: 'ROW COUNT', value: '1.95M / 1M', tone: 'bad', note: '+95% duplicates!' },
        { label: 'REVENUE ERROR', value: '+$4.8M fake', tone: 'bad' },
        { label: 'DETECTION', value: 'Late (CEO)', tone: 'bad' },
      ],
      diagram: {
        nodes: [
          { id: 'b1', label: 'Run #1 (95%)', sublabel: '950K rows landed', shape: 'block', tone: 'amber', x: 175, y: 175, w: 145, h: 30 },
          { id: 'b2', label: 'Retry #2 (100%)', sublabel: '1M rows again!', shape: 'block', tone: 'coral', x: 175, y: 315, w: 145, h: 30, badge: 'RETRY DUPE', badgeTone: 'coral' },
          { id: 'tbl', label: 'silver.orders', sublabel: 'mode("append")', shape: 'cylinder', tone: 'coral', x: 545, y: 245, w: 162, h: 40, badge: '1.95M ROWS!', badgeTone: 'coral', pulse: true },
          { id: 'bi', label: 'Finance KPI', sublabel: 'Double counted', shape: 'hexagon', tone: 'coral', x: 790, y: 245, w: 126, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'b1', to: 'tbl', color: 'amber', packets: 2 },
          { id: 'e2', from: 'b2', to: 'tbl', color: 'red', label: 'Appends dupes', packets: 3, speed: 'fast' },
          { id: 'e3', from: 'tbl', to: 'bi', color: 'red', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Initial partial batch' },
          { color: 'red', label: 'Duplicate retry write' },
        ],
      },
    },
    {
      id: 'idempotent-merge-basics',
      shortTitle: 'Idempotent MERGE',
      headline: 'Delta MERGE INTO inserts new keys and updates matching keys safely',
      paragraphs: [
        'An **idempotent** pipeline gives the exact same table state whether it runs once, fails halfway, or runs ten times in a row.',
        '`MERGE INTO` checks each incoming `order_id` against the target table: **when matched** and newer (`s.updated_at > t.updated_at`), update it; **when not matched**, insert it. Re-running the same batch becomes a safe no-op.',
      ],
      keyInsight: 'Always guard updates with a monotonic check like `AND s.updated_at > t.updated_at` so stale retries never overwrite newer edits.',
      whatChanged: [
        'Replaced blind `mode("append")` with key-based `MERGE INTO`',
        'Added freshness guard preventing older records from overwriting newer rows',
        'Re-running the exact same batch now produces 0 duplicate rows',
      ],
      kpis: [
        { label: 'IDEMPOTENT?', value: 'YES ✓', tone: 'good', note: 'Safe to retry' },
        { label: 'DUPLICATES', value: '0', tone: 'good' },
        { label: 'RETRY RESULT', value: 'No-op ✓', tone: 'good' },
        { label: 'ATOMICY', value: 'Single commit', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Idempotent upsert using Delta MERGE INTO',
        snippet: `MERGE INTO commerce.silver.orders AS t
USING deduped_batch AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.updated_at > t.updated_at THEN
  UPDATE SET *
WHEN NOT MATCHED THEN
  INSERT *;`,
      },
      diagram: {
        nodes: [
          { id: 'src', label: 'Retry Batch', sublabel: '1M orders (again)', shape: 'block', tone: 'sky', x: 155, y: 245, w: 145, h: 32 },
          { id: 'm', label: 'MERGE Check', sublabel: 'Match on order_id', shape: 'diamond', tone: 'lavender', x: 445, y: 245, w: 148, h: 34, badge: 'IDEMPOTENT', badgeTone: 'sage' },
          { id: 'upd', label: 'WHEN MATCHED', sublabel: 'Skip if older ts', shape: 'block', tone: 'sage', x: 745, y: 165, w: 148, h: 30, badge: '0 DUPLICATES', badgeTone: 'sage' },
          { id: 'ins', label: 'NOT MATCHED', sublabel: 'Insert new only', shape: 'block', tone: 'sky', x: 745, y: 320, w: 148, h: 30 },
        ],
        edges: [
          { id: 'e1', from: 'src', to: 'm', color: 'blue', packets: 2 },
          { id: 'e2', from: 'm', to: 'upd', color: 'green', label: 'Existing', packets: 2 },
          { id: 'e3', from: 'm', to: 'ins', color: 'blue', label: 'Brand new', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Safe update / no-op guard' },
          { color: 'blue', label: 'New record insert' },
        ],
      },
    },
    {
      id: 'dedup-source-trap',
      shortTitle: 'Source dedup trap',
      headline: 'Two copies of the same key inside the source batch will CRASH MERGE',
      paragraphs: [
        'One of the most frequent production Delta errors is: `UnsupportedOperationException: Cannot perform Merge as multiple source rows matched and attempted to modify the same target row`.',
        'Before calling `MERGE INTO`, always deduplicate the *source* batch using `ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) = 1` (or `dropDuplicates` after sorting).',
      ],
      whatChanged: [
        'Added pre-MERGE window deduplication picking the latest event per `order_id`',
        'Eliminated multi-match Delta MERGE runtime crashes',
      ],
      kpis: [
        { label: 'MERGE ERROR', value: 'Eliminated', tone: 'good', note: '1 row / key' },
        { label: 'WIN LOGIC', value: 'Latest ts wins', tone: 'good' },
        { label: 'PRE-STEP', value: 'ROW_NUMBER=1', tone: 'default' },
        { label: 'RELIABILITY', value: '100%', tone: 'good' },
      ],
      code: {
        language: 'python',
        title: 'Deduplicate incoming batch before MERGE',
        snippet: `from pyspark.sql import Window, functions as F

w = Window.partitionBy("order_id").orderBy(F.col("updated_at").desc())
deduped = (raw_batch
  .withColumn("_rn", F.row_number().over(w))
  .filter("_rn = 1")
  .drop("_rn"))`,
      },
      diagram: {
        nodes: [
          { id: 'dup', label: 'Source Batch', sublabel: '2× order_id=881', shape: 'stack', tone: 'coral', x: 155, y: 245, w: 145, h: 34, badge: 'DUPE IN BATCH', badgeTone: 'coral' },
          { id: 'win', label: 'ROW_NUMBER=1', sublabel: 'Keep latest updated_at', shape: 'hexagon', tone: 'sage', x: 455, y: 245, w: 155, h: 36, badge: '1 ROW / KEY', badgeTone: 'sage' },
          { id: 'm', label: 'Delta MERGE', sublabel: 'Succeeds cleanly ✓', shape: 'cylinder', tone: 'sage', x: 755, y: 245, w: 145, h: 36 },
        ],
        edges: [
          { id: 'e1', from: 'dup', to: 'win', color: 'amber', packets: 3 },
          { id: 'e2', from: 'win', to: 'm', color: 'green', label: 'Unique keys', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Batch containing duplicate keys' },
          { color: 'green', label: 'Deduplicated unique keys' },
        ],
      },
    },
    {
      id: 'merge-partition-pruning',
      shortTitle: 'Prune ON clause',
      headline: 'Without a date filter in the ON clause, MERGE scans the entire 10 TB history',
      paragraphs: [
        'Running `MERGE ... ON t.order_id = s.order_id` forces Delta Lake to scan **every single file** of a 10 TB target table just to check if any old 2021 row shares an ID with today’s batch.',
        'Adding `AND t.order_date >= current_date() - 7` (matching your clustering/partition key) lets Delta skip 99% of historical files—turning a 22-minute MERGE into 18 seconds.',
      ],
      whatChanged: [
        'Added cluster-key predicate (`t.order_date >= ...`) directly into the MERGE `ON` clause',
        'Files scanned fell from 10,000 down to 14',
      ],
      kpis: [
        { label: 'FILES SCANNED', value: '14 / 10,000', tone: 'good', note: '99.86% pruned' },
        { label: 'MERGE TIME', value: '18 s', tone: 'good', note: 'Was 22 min' },
        { label: 'WRITE AMP.', value: 'Tiny', tone: 'good', note: 'Recent slice only' },
        { label: 'OCC CONFLICTS', value: 'Much lower', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Add date pruning predicate inside ON clause',
        snippet: `MERGE INTO commerce.silver.orders AS t
USING deduped_batch AS s
ON t.order_id = s.order_id
  AND t.order_date >= DATE '2026-10-01' -- Prunes 99% of files!
WHEN MATCHED AND s.updated_at > t.updated_at THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;`,
      },
      diagram: {
        nodes: [
          { id: 'old', label: '2021–2025 Files', sublabel: '9,986 Parquet files', shape: 'grid', tone: 'neutral', x: 455, y: 155, w: 158, h: 30, dimmed: true, badge: 'PRUNED ✓', badgeTone: 'neutral' },
          { id: 'hot', label: 'Oct 2026 Slice', sublabel: '14 Parquet files', shape: 'grid', tone: 'sage', x: 455, y: 315, w: 158, h: 32, badge: 'SCANNED (18 s)', badgeTone: 'sage' },
          { id: 's', label: 'Daily Batch', sublabel: 'order_date >= Oct', shape: 'block', tone: 'sky', x: 145, y: 245, w: 140, h: 32 },
          { id: 'ok', label: 'Committed', sublabel: '99.86% skipped', shape: 'cylinder', tone: 'sage', x: 755, y: 315, w: 138, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 's', to: 'hot', color: 'green', label: 'Pruned ON', packets: 3 },
          { id: 'e2', from: 'hot', to: 'ok', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Targeted cluster-pruned MERGE' },
        ],
      },
    },
    {
      id: 'merge-with-dvs',
      shortTitle: 'Deletion Vectors boost',
      headline: 'Pair MERGE with Deletion Vectors to skip rewriting untouched rows',
      paragraphs: [
        'In classic copy-on-write Delta, updating 3 rows inside a 512 MB file rewrote the entire 512 MB file. With **Deletion Vectors** enabled, Delta marks those 3 old row offsets in a tiny 2 KB bitmap and appends only the 3 updated rows.',
      ],
      kpis: [
        { label: 'BYTES REWRITTEN', value: '12 KB', tone: 'good', note: 'Was 512 MB' },
        { label: 'MERGE LATENCY', value: '4.1 s', tone: 'good', note: '4× faster' },
        { label: 'BITMAP FORMAT', value: 'Roaring', tone: 'default' },
        { label: 'CLEANUP', value: 'Next OPTIMIZE', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'u', label: '3 Row Updates', shape: 'block', tone: 'amber', x: 165, y: 245, w: 138, h: 30 },
          { id: 'dv', label: 'DV Bitmap', sublabel: 'Mark 3 old rows', shape: 'block', tone: 'lavender', x: 455, y: 165, w: 148, h: 28, badge: '2 KB SIDECAR', badgeTone: 'lavender' },
          { id: 'ap', label: 'Tiny Append', sublabel: '3 new rows only', shape: 'block', tone: 'sage', x: 455, y: 320, w: 148, h: 28, badge: '10 KB WRITE', badgeTone: 'sage' },
          { id: 't', label: '512 MB File', sublabel: 'Untouched!', shape: 'grid', tone: 'sky', x: 755, y: 245, w: 142, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 'u', to: 'dv', color: 'purple', packets: 2 },
          { id: 'e2', from: 'u', to: 'ap', color: 'green', packets: 2 },
          { id: 'e3', from: 'dv', to: 't', color: 'purple', dashed: true, packets: 1 },
        ],
        legend: [
          { color: 'purple', label: 'Tiny bitmap tombstone' },
          { color: 'green', label: 'Minimal new row write' },
        ],
      },
    },
    {
      id: 'replace-where-pattern',
      shortTitle: 'replaceWhere pattern',
      headline: 'Know the fast alternative for full-day recomputes: replaceWhere',
      paragraphs: [
        'If your job always recomputes an **entire day** from scratch (no row-level updates outside that day), `replaceWhere` is even faster and cleaner than `MERGE INTO`—it atomically swaps that single day’s slice with zero join shuffle.',
      ],
      examTip: 'Remember: `MERGE INTO` requires matching keys (ideal for scattered updates/upserts/CDC). For complete immutable partition/day overwrites, `.option("replaceWhere", "order_date = \'2026-10-12\'")` is faster and strictly idempotent!',
      kpis: [
        { label: 'SHUFFLE JOIN', value: '0 B', tone: 'good', note: 'Atomic slice swap' },
        { label: 'BEST FOR', value: 'Full day reload', tone: 'good' },
        { label: 'IDEMPOTENT?', value: 'YES ✓', tone: 'good' },
        { label: 'ATOMIC?', value: '1 Delta Commit', tone: 'good' },
      ],
      code: {
        language: 'python',
        title: 'Atomic idempotent single-day overwrite',
        snippet: `(daily_df.write
  .format("delta")
  .mode("overwrite")
  .option("replaceWhere", "order_date = '2026-10-12'")
  .saveAsTable("commerce.gold.daily_orders"))`,
      },
      diagram: {
        nodes: [
          { id: 'd', label: 'Oct 12 Output', sublabel: 'Recomputed clean', shape: 'grid', tone: 'sage', x: 185, y: 245, w: 148, h: 32 },
          { id: 'rw', label: 'replaceWhere', sublabel: 'date = Oct 12', shape: 'diamond', tone: 'sky', x: 460, y: 245, w: 145, h: 34, badge: 'ZERO JOIN', badgeTone: 'sage' },
          { id: 'tb', label: 'Gold Table', sublabel: 'Other days untouched', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 152, h: 36, badge: 'ATOMIC SWAP', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'd', to: 'rw', color: 'blue', packets: 2 },
          { id: 'e2', from: 'rw', to: 'tb', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Scoped daily dataframe' },
          { color: 'green', label: 'Atomic metadata swap' },
        ],
      },
    },
  ],
};
