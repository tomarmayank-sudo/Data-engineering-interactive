import { FullLesson } from '../../types/schema';

export const m03DeltaLogAcid: FullLesson = {
  id: 'm03-l2',
  moduleNumber: '03',
  moduleTitle: 'Delta Lake & Storage',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Delta Lake _delta_log & ACID',
  subtitle: 'How atomic JSON commit logs, optimistic concurrency, checkpoints, and Deletion Vectors bring warehouse reliability to cloud storage.',
  duration: '12 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Why raw Parquet suffers from partial-write corruption on job failures',
    'How `_delta_log/000000.json` tracks add/remove actions atomically',
    'How Optimistic Concurrency Control (OCC) isolates simultaneous readers and writers',
    'Why Delta checkpoints every 10 commits into Parquet for fast metadata reads',
    'How Time Travel, VACUUM retention, and Deletion Vectors work together',
  ],
  steps: [
    {
      id: 'raw-parquet-corruption',
      shortTitle: 'Partial write failure',
      headline: 'A crashed Spark writer leaves raw Parquet half-written and corrupt',
      paragraphs: [
        'Cloud object stores like S3 or ADLS have no multi-file transactions. Suppose a nightly job intends to overwrite 100 Parquet files, writes 37 files, and then hits an OutOfMemory crash.',
        'Downstream BI analysts querying that folder immediately see either duplicate rows, missing orders, or hard schema errors—because there is no commit pointer separating “in-flight” files from “finished” files.',
      ],
      kpis: [
        { label: 'ACID STATUS', value: 'BROKEN', tone: 'bad', note: 'Half-written dir' },
        { label: 'FILES VISIBLE', value: '37 / 100', tone: 'bad', note: 'Corrupt reads' },
        { label: 'ROLLBACK', value: 'Manual', tone: 'bad' },
        { label: 'READERS AFFECTED', value: '12 BI apps', tone: 'warn' },
      ],
      diagram: {
        boundaries: [
          { id: 'b-raw', label: 's3://lake/orders_raw/ (No Log)', x: 310, y: 80, w: 320, h: 310, tone: 'coral' },
        ],
        nodes: [
          { id: 'w', label: 'Spark Job', sublabel: 'Crashed at 37%', shape: 'hexagon', tone: 'coral', x: 135, y: 235, w: 135, h: 36, badge: 'OOM FAIL', badgeTone: 'coral', pulse: true },
          { id: 'f1', label: 'part-001..037', sublabel: 'Partial new data', shape: 'stack', tone: 'amber', x: 470, y: 175, w: 145, h: 30, badge: 'COMMITTED?', badgeTone: 'coral' },
          { id: 'f2', label: 'old-part-001', sublabel: 'Stale leftover', shape: 'stack', tone: 'coral', x: 470, y: 310, w: 145, h: 30, badge: 'STALE MIX', badgeTone: 'coral' },
          { id: 'bi', label: 'BI Dashboard', sublabel: 'Reads mixed state', shape: 'block', tone: 'coral', x: 785, y: 235, w: 140, h: 32, badge: 'BAD TOTALS', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e1', from: 'w', to: 'f1', color: 'red', label: 'Aborted', dashed: true, packets: 2 },
          { id: 'e2', from: 'f1', to: 'bi', color: 'red', packets: 2 },
          { id: 'e3', from: 'f2', to: 'bi', color: 'red', packets: 2 },
        ],
        legend: [
          { color: 'red', label: 'Inconsistent partial read/write' },
        ],
      },
    },
    {
      id: 'json-commit-log',
      shortTitle: '_delta_log JSON',
      headline: 'Every change is committed atomically via a numbered JSON log entry',
      paragraphs: [
        'Delta Lake adds a `_delta_log/` subdirectory right next to the Parquet data files. Every write writes its new Parquet files first—**completely invisible to readers**.',
        'Only when every single task succeeds does the driver write a single immutable JSON file like `00000000000000000004.json` listing `add` and `remove` actions plus min/max column stats. If the job crashes before that JSON commit lands, readers never see the orphaned files.',
      ],
      keyInsight: 'Atomicity comes from a single indivisible PUT-if-absent operation on the next sequential log number.',
      whatChanged: [
        'Added `_delta_log/` directory tracking every file add/remove',
        'Uncommitted Parquet files remain invisible until JSON commit succeeds',
        'BI readers always see a consistent point-in-time snapshot',
      ],
      kpis: [
        { label: 'ACID STATUS', value: 'ATOMIC', tone: 'good', note: 'All-or-nothing' },
        { label: 'CURRENT VERSION', value: 'v4', tone: 'good', note: '000004.json' },
        { label: 'DIRTY READS', value: '0', tone: 'good' },
        { label: 'STATS STORED', value: 'min/max/null', tone: 'default' },
      ],
      code: {
        language: 'json',
        title: '_delta_log/00000000000000000004.json',
        snippet: `{"commitInfo":{"timestamp":1762019200,"operation":"MERGE"}}
{"remove":{"path":"part-0001.snappy.parquet","deletionTimestamp":1762019200}}
{"add":{"path":"part-0009.snappy.parquet","size":134217728,"stats":"{\\"numRecords\\":820000}"}}`,
      },
      diagram: {
        boundaries: [
          { id: 'b-dt', label: 'Delta Table Directory', x: 265, y: 72, w: 365, h: 332, tone: 'sage' },
        ],
        nodes: [
          { id: 'w', label: 'Spark Writer', sublabel: '1. Write Parquet', shape: 'hexagon', tone: 'sky', x: 120, y: 240, w: 132, h: 34 },
          { id: 'log', label: '_delta_log/', sublabel: '000004.json', shape: 'block', tone: 'lavender', x: 445, y: 155, w: 155, h: 34, badge: 'ATOMIC COMMIT', badgeTone: 'sage' },
          { id: 'pq', label: 'Parquet Files', sublabel: 'part-0009.parquet', shape: 'grid', tone: 'sage', x: 445, y: 315, w: 155, h: 34, badge: 'ACTIVE SNAPSHOT', badgeTone: 'sage' },
          { id: 'bi', label: 'SQL Reader', sublabel: 'Snapshot v4', shape: 'cylinder', tone: 'sage', x: 785, y: 240, w: 135, h: 36, badge: 'CONSISTENT ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'w', to: 'pq', color: 'blue', label: 'Write files', packets: 2 },
          { id: 'e2', from: 'w', to: 'log', color: 'purple', label: '2. Commit JSON', packets: 1 },
          { id: 'e3', from: 'log', to: 'bi', color: 'purple', label: 'File list', dashed: true, packets: 1 },
          { id: 'e4', from: 'pq', to: 'bi', color: 'green', label: 'Clean rows', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Immutable Parquet write' },
          { color: 'purple', label: 'JSON commit metadata' },
          { color: 'green', label: 'Verified snapshot read' },
        ],
      },
    },
    {
      id: 'occ-concurrency',
      shortTitle: 'Optimistic concurrency',
      headline: 'Multiple writers race cleanly without holding blocking table locks',
      paragraphs: [
        'Delta Lake uses **Optimistic Concurrency Control (OCC)**: writers assume conflicts are rare, do their heavy Parquet writes in parallel without locking the table, and check for conflicts only at commit time.',
        'If Job A appends US orders and Job B appends EU orders simultaneously, Delta checks whether their read/write file sets overlap. Since they touch disjoint files/partitions, both commits succeed seamlessly—only conflicting updates to the *same* file trigger a retry or `ConcurrentAppendException`.',
      ],
      whatChanged: [
        'Added concurrent Writer A (US stream) and Writer B (EU batch)',
        'OCC compares file-level metadata in `_delta_log` at commit time',
        'Disjoint commits both land cleanly (v5 and v6) without table locks',
      ],
      kpis: [
        { label: 'TABLE LOCKS', value: '0', tone: 'good', note: 'Optimistic OCC' },
        { label: 'COMMIT VERSIONS', value: 'v5 → v6', tone: 'good' },
        { label: 'READER BLOCKING', value: 'None', tone: 'good', note: 'MVCC snapshot' },
        { label: 'CONFLICT RETRY', value: 'Auto', tone: 'default' },
      ],
      examTip: 'Remember: Readers NEVER block writers, and writers NEVER block readers in Delta Lake thanks to Multi-Version Concurrency Control (MVCC).',
      diagram: {
        nodes: [
          { id: 'wa', label: 'Writer A', sublabel: 'Append US rows', shape: 'hexagon', tone: 'sky', x: 145, y: 155, w: 135, h: 32, badge: 'READ v4', badgeTone: 'sky' },
          { id: 'wb', label: 'Writer B', sublabel: 'Append EU rows', shape: 'hexagon', tone: 'amber', x: 145, y: 320, w: 135, h: 32, badge: 'READ v4', badgeTone: 'amber' },
          { id: 'occ', label: 'OCC Check', sublabel: 'Disjoint files?', shape: 'diamond', tone: 'lavender', x: 445, y: 240, w: 138, h: 34, badge: 'NO OVERLAP ✓', badgeTone: 'sage' },
          { id: 'v5', label: '000005.json', sublabel: 'Writer A wins', shape: 'block', tone: 'sage', x: 735, y: 170, w: 135, h: 28, badge: 'COMMIT v5', badgeTone: 'sage' },
          { id: 'v6', label: '000006.json', sublabel: 'Writer B auto-rebased', shape: 'block', tone: 'sage', x: 735, y: 310, w: 145, h: 28, badge: 'COMMIT v6', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'ea', from: 'wa', to: 'occ', color: 'blue', label: 'Try v5', packets: 2 },
          { id: 'eb', from: 'wb', to: 'occ', color: 'amber', label: 'Try v5 → retry v6', packets: 2 },
          { id: 'o5', from: 'occ', to: 'v5', color: 'green', packets: 2 },
          { id: 'o6', from: 'occ', to: 'v6', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'First writer commit' },
          { color: 'amber', label: 'Concurrent write checked' },
          { color: 'green', label: 'Conflict-free commit' },
        ],
      },
    },
    {
      id: 'parquet-checkpoint',
      shortTitle: '10-commit checkpoint',
      headline: 'Every 10 commits, Delta rolls up JSON logs into a fast Parquet checkpoint',
      paragraphs: [
        'After 50,000 streaming micro-batches, replaying 50,000 tiny JSON files just to figure out which Parquet files belong to the table would be painfully slow.',
        'So every **10 commits** (configurable), Delta writes a compacted `00000000000000000010.checkpoint.parquet` file capturing the complete table state and column stats. Readers jump straight to the latest checkpoint and only replay the handful of JSON files after it.',
      ],
      whatChanged: [
        'Compacted versions 00..09 into single binary checkpoint.parquet',
        'Metadata planning time dropped from 4.8 s down to 35 ms',
        'Readers now scan 1 checkpoint + 2 recent JSON deltas',
      ],
      kpis: [
        { label: 'PLANNING TIME', value: '35 ms', tone: 'good', note: 'Was 4.8 s' },
        { label: 'CHECKPOINT FREQ', value: 'Every 10', tone: 'good', note: 'Auto-created' },
        { label: 'LOG FILES READ', value: '1 + 2 JSON', tone: 'good' },
        { label: 'DATA SKIPPING', value: 'In checkpoint', tone: 'default' },
      ],
      diagram: {
        boundaries: [
          { id: 'b-ck', label: '_delta_log/ Rollup', x: 55, y: 78, w: 790, h: 315, tone: 'lavender' },
        ],
        nodes: [
          { id: 'j0', label: '00..09.json', sublabel: '10 raw commits', shape: 'stack', tone: 'neutral', x: 175, y: 240, w: 145, h: 32, dimmed: true, badge: 'ROLLED UP', badgeTone: 'neutral' },
          { id: 'ck', label: '0010.checkpoint', sublabel: 'Parquet summary', shape: 'grid', tone: 'lavender', x: 445, y: 240, w: 155, h: 36, badge: '35 ms PLAN', badgeTone: 'sage' },
          { id: 'j11', label: '0011..0012.json', sublabel: 'Latest deltas', shape: 'block', tone: 'sky', x: 675, y: 160, w: 135, h: 28 },
          { id: 'eng', label: 'Query Planner', sublabel: 'Reads v12 state', shape: 'hexagon', tone: 'sage', x: 735, y: 315, w: 140, h: 34, badge: 'FAST START', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'j0', to: 'ck', color: 'purple', label: 'Compact', packets: 2 },
          { id: 'e2', from: 'ck', to: 'eng', color: 'green', label: 'Base state', packets: 2 },
          { id: 'e3', from: 'j11', to: 'eng', color: 'blue', label: '+2 JSON', packets: 1 },
        ],
        legend: [
          { color: 'purple', label: 'Checkpoint compaction' },
          { color: 'green', label: 'Fast binary state load' },
          { color: 'blue', label: 'Incremental JSON replay' },
        ],
      },
    },
    {
      id: 'time-travel-vacuum',
      shortTitle: 'Time travel & VACUUM',
      headline: 'Old Parquet files stay on disk so you can query any past version—until VACUUM',
      paragraphs: [
        'Because `remove` in `_delta_log` is a **logical tombstone** (not an instant file delete), old Parquet files remain safely stored in S3/ADLS. That gives you instant `VERSION AS OF 42`, `TIMESTAMP AS OF`, and one-line `RESTORE TABLE` rollbacks.',
        'To stop cloud storage bills from growing forever, run **`VACUUM`** (or enable Predictive Optimization). By default, `VACUUM` only deletes unreferenced files older than **7 days (168 hours)** so long-running readers never fail with `FileNotFoundException`.',
      ],
      whatChanged: [
        'Logical tombstones enable zero-copy Time Travel & RESTORE',
        'VACUUM physically sweeps unreferenced files older than 168 hours',
        'Storage stays bounded without breaking active concurrent queries',
      ],
      kpis: [
        { label: 'TIME TRAVEL', value: '7 days', tone: 'good', note: 'Default retention' },
        { label: 'VACUUM WINDOW', value: '168 hrs', tone: 'good', note: 'Safety guard' },
        { label: 'RESTORE SPEED', value: '1.2 s', tone: 'good', note: 'Metadata only' },
        { label: 'ORPHAN CLEANUP', value: 'Safe', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Inspect history, roll back, and vacuum safely',
        snippet: `SELECT * FROM sales.silver.orders VERSION AS OF 12;
RESTORE TABLE sales.silver.orders TO VERSION AS OF 12;
VACUUM sales.silver.orders RETAIN 168 HOURS;`,
      },
      diagram: {
        nodes: [
          { id: 'hist', label: 'Log History', sublabel: 'v1 → v12 → v13', shape: 'stack', tone: 'lavender', x: 170, y: 240, w: 145, h: 34, badge: '30D DEFAULT LOG', badgeTone: 'lavender' },
          { id: 'live', label: 'Active Files', sublabel: 'Referenced by v13', shape: 'grid', tone: 'sage', x: 455, y: 155, w: 145, h: 30, badge: 'KEPT ✓', badgeTone: 'sage' },
          { id: 'old', label: 'Old Files < 7d', sublabel: 'Time travel window', shape: 'grid', tone: 'amber', x: 455, y: 255, w: 145, h: 30, badge: 'RETAINED', badgeTone: 'amber' },
          { id: 'trash', label: 'Stale > 168h', sublabel: 'Unreferenced', shape: 'block', tone: 'coral', x: 455, y: 355, w: 145, h: 28, badge: 'VACUUM TARGET', badgeTone: 'coral' },
          { id: 'vac', label: 'VACUUM Job', sublabel: 'Deletes > 7d only', shape: 'hexagon', tone: 'sky', x: 755, y: 305, w: 140, h: 36 },
        ],
        edges: [
          { id: 'e1', from: 'hist', to: 'live', color: 'green', packets: 2 },
          { id: 'e2', from: 'hist', to: 'old', color: 'amber', dashed: true, packets: 1 },
          { id: 'e3', from: 'trash', to: 'vac', color: 'red', label: 'Physically delete', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Live table files' },
          { color: 'amber', label: 'Protected Time Travel files' },
          { color: 'red', label: 'Reclaimed by VACUUM' },
        ],
      },
    },
    {
      id: 'deletion-vectors',
      shortTitle: 'Deletion Vectors',
      headline: 'Update 1 row in a 1 GB file without rewriting the entire file',
      paragraphs: [
        'In classic copy-on-write Delta, deleting a single GDPR customer record from a 1 GB Parquet file forced Spark to rewrite all 999 MB of surviving rows into a brand-new file.',
        'With **Deletion Vectors (DVs)** enabled (default on newer Databricks Runtime tables), Delta writes a tiny compressed **Roaring Bitmap** sidecar file recording “skip row #48,219 in file X.” MERGE, UPDATE, and DELETE become 5–10× faster, and the next `OPTIMIZE` physically purges those flagged rows.',
      ],
      keyInsight: 'Deletion Vectors bring merge-on-read write speed to Delta Lake without sacrificing columnar scan performance.',
      whatChanged: [
        'Enabled `delta.enableDeletionVectors = true` on the table',
        'Row-level DELETE writes a tiny 4 KB bitmap instead of rewriting 1 GB',
        'MERGE latency dropped from 46 s down to 4.2 s',
      ],
      kpis: [
        { label: 'DELETE / MERGE', value: '4.2 s', tone: 'good', note: '11× faster' },
        { label: 'BYTES REWRITTEN', value: '4 KB', tone: 'good', note: 'Was 1,024 MB' },
        { label: 'WRITE AMPLIFICATION', value: '0.001×', tone: 'good' },
        { label: 'READ OVERHEAD', value: '< 1%', tone: 'good', note: 'Bitmap filter' },
      ],
      code: {
        language: 'sql',
        title: 'Enable Deletion Vectors for fast upserts & GDPR deletes',
        snippet: `ALTER TABLE crm.silver.customers
SET TBLPROPERTIES ('delta.enableDeletionVectors' = 'true');
-- Single-row delete completes in seconds:
DELETE FROM crm.silver.customers WHERE customer_id = 'c_99182';`,
      },
      diagram: {
        nodes: [
          { id: 'del', label: 'DELETE 1 row', sublabel: 'customer_id=c_99182', shape: 'block', tone: 'amber', x: 145, y: 245, w: 145, h: 32 },
          { id: 'dv', label: 'Bitmap Sidecar', sublabel: 'skip row #48219', shape: 'block', tone: 'sage', x: 435, y: 170, w: 148, h: 30, badge: '4 KB ONLY', badgeTone: 'sage' },
          { id: 'pq', label: '1 GB Parquet', sublabel: 'Untouched on disk!', shape: 'grid', tone: 'sky', x: 435, y: 315, w: 148, h: 34, badge: 'NO REWRITE', badgeTone: 'sky' },
          { id: 'rd', label: 'Photon Reader', sublabel: 'Applies bitmap mask', shape: 'hexagon', tone: 'sage', x: 750, y: 245, w: 145, h: 36, badge: '11× FASTER', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'del', to: 'dv', color: 'green', label: 'Write flag', packets: 2 },
          { id: 'e2', from: 'dv', to: 'rd', color: 'purple', label: 'Bitmask', dashed: true, packets: 1 },
          { id: 'e3', from: 'pq', to: 'rd', color: 'blue', label: 'Surviving rows', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Lightweight bitmap write' },
          { color: 'purple', label: 'Row exclusion mask' },
          { color: 'blue', label: 'Zero-rewrite Parquet scan' },
        ],
      },
    },
    {
      id: 'uniform-iceberg',
      shortTitle: 'Delta UniForm',
      headline: 'One copy of Parquet readable as Delta, Iceberg, or Hudi simultaneously',
      paragraphs: [
        'Worried about format lock-in across Snowflake, BigQuery, Trino, and Databricks? **Delta UniForm** automatically writes lightweight Iceberg metadata alongside `_delta_log/` on every commit—pointing to the **exact same Parquet files**.',
        'Zero duplicated storage, zero ETL sync jobs, full open-lakehouse interoperability.',
      ],
      kpis: [
        { label: 'DATA COPIES', value: '1×', tone: 'good', note: 'Shared Parquet' },
        { label: 'METADATA OVERHEAD', value: '< 0.1%', tone: 'good' },
        { label: 'CLIENTS', value: 'Delta + Iceberg', tone: 'good' },
        { label: 'SYNC JOBS NEEDED', value: '0', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'pq', label: 'Single Parquet', sublabel: 's3://lake/orders/', shape: 'grid', tone: 'sage', x: 205, y: 245, w: 150, h: 36, badge: '1 COPY', badgeTone: 'sage' },
          { id: 'dl', label: '_delta_log/', sublabel: 'Delta metadata', shape: 'block', tone: 'sky', x: 500, y: 160, w: 140, h: 30 },
          { id: 'ic', label: 'metadata/*.json', sublabel: 'Iceberg UniForm', shape: 'block', tone: 'lavender', x: 500, y: 330, w: 145, h: 30 },
          { id: 'dbx', label: 'Databricks SQL', sublabel: 'Photon + UC', shape: 'hexagon', tone: 'sky', x: 765, y: 160, w: 135, h: 32 },
          { id: 'ext', label: 'Trino / BigQuery', sublabel: 'Iceberg readers', shape: 'hexagon', tone: 'lavender', x: 765, y: 330, w: 138, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'pq', to: 'dl', color: 'blue', packets: 2 },
          { id: 'e2', from: 'pq', to: 'ic', color: 'purple', packets: 2 },
          { id: 'e3', from: 'dl', to: 'dbx', color: 'green', packets: 2 },
          { id: 'e4', from: 'ic', to: 'ext', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Delta protocol pointer' },
          { color: 'purple', label: 'Iceberg metadata sync' },
          { color: 'green', label: 'Zero-copy multi-engine read' },
        ],
      },
    },
  ],
};
