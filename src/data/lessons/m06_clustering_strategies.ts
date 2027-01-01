import { FullLesson } from '../../types/schema';

export const m06ClusteringStrategies: FullLesson = {
  id: 'm06-l2',
  moduleNumber: '06',
  moduleTitle: 'Performance & Optimization',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Partitioning vs Z-Order vs Liquid Clustering',
  subtitle: 'Stop small-file explosions on 10 TB tables and skip 99% of data without rewriting petabytes.',
  duration: '12 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Why unclustered 10 TB tables force expensive full scans',
    'How over-partitioning on high-cardinality keys creates 100,000+ tiny files',
    'How Z-Ordering co-locates multi-dimensional keys for data skipping',
    'Why Liquid Clustering (`CLUSTER BY`) replaces Hive partitioning and Z-Order',
    'How to evolve clustering keys later with zero full-table rewrite',
  ],
  steps: [
    {
      id: 'full-scan-10tb',
      shortTitle: 'Unclustered 10 TB',
      headline: 'Randomly scattered rows mean every dashboard query scans the whole table',
      paragraphs: [
        'Imagine a 10 TB `orders` table written in ingestion arrival order. Rows for `customer_id = "c_881"` and `order_date = "2026-10-12"` are smeared uniformly across **every single one** of the 10,000 Parquet files.',
        'Because each file’s min/max statistics span the entire date range and customer alphabet, Delta’s data skipping cannot eliminate a single file.',
      ],
      kpis: [
        { label: 'FILES SCANNED', value: '10,000', tone: 'bad', note: '100% of table' },
        { label: 'BYTES READ', value: '10 TB', tone: 'bad' },
        { label: 'QUERY TIME', value: '19.5 min', tone: 'bad' },
        { label: 'PRUNING RATIO', value: '0%', tone: 'bad' },
      ],
      diagram: {
        nodes: [
          { id: 'q', label: 'SQL Filter', sublabel: 'date=Oct 12, cust=c_881', shape: 'block', tone: 'lavender', x: 150, y: 245, w: 155, h: 32 },
          { id: 'f1', label: 'Files 1–3,333', sublabel: 'min Jan · max Dec', shape: 'grid', tone: 'coral', x: 485, y: 145, w: 148, h: 28, badge: 'FULL READ', badgeTone: 'coral' },
          { id: 'f2', label: 'Files 3,334–6,666', sublabel: 'min Jan · max Dec', shape: 'grid', tone: 'coral', x: 485, y: 245, w: 148, h: 28, badge: 'FULL READ', badgeTone: 'coral', pulse: true },
          { id: 'f3', label: 'Files 6,667–10,000', sublabel: 'min Jan · max Dec', shape: 'grid', tone: 'coral', x: 485, y: 345, w: 148, h: 28, badge: 'FULL READ', badgeTone: 'coral' },
          { id: 'out', label: '3 Matching Rows', sublabel: 'After 10 TB scan', shape: 'cylinder', tone: 'amber', x: 775, y: 245, w: 135, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 'q', to: 'f1', color: 'red', packets: 2 },
          { id: 'e2', from: 'q', to: 'f2', color: 'red', packets: 3 },
          { id: 'e3', from: 'q', to: 'f3', color: 'red', packets: 2 },
          { id: 'e4', from: 'f1', to: 'out', color: 'red', packets: 2 },
          { id: 'e5', from: 'f2', to: 'out', color: 'red', packets: 2 },
          { id: 'e6', from: 'f3', to: 'out', color: 'red', packets: 2 },
        ],
        legend: [
          { color: 'red', label: 'No data skipping possible' },
        ],
      },
    },
    {
      id: 'over-partitioning',
      shortTitle: 'Over-partitioning trap',
      headline: 'Partitioning by date + store + customer explodes into 100,000 tiny files',
      paragraphs: [
        'A classic mistake from old Hive habits is running `PARTITIONED BY (order_date, country, customer_id)`. Each unique combination creates its own rigid directory on S3.',
        'The result? **100,000+ microscopic 120 KB files**. S3 metadata planning slows to a crawl, and updating a single partition column requires rewriting the entire table.',
      ],
      keyInsight: 'Rule of thumb for legacy Hive partitioning: never partition a table under 1 TB, and ensure each partition holds at least 1 GB of data.',
      whatChanged: [
        'Added high-cardinality Hive PARTITIONED BY directories',
        'Directory explosion created 100,000 tiny 120 KB Parquet files',
        'HTTP GET overhead made queries slower despite skipping directories',
      ],
      kpis: [
        { label: 'FILES CREATED', value: '100,000+', tone: 'bad', note: 'Tiny 120 KB each' },
        { label: 'METADATA LIST', value: '48 s', tone: 'bad', note: 'Severe overhead' },
        { label: 'QUERY TIME', value: '4.1 min', tone: 'warn' },
        { label: 'KEY FLEXIBILITY', value: 'Rigid', tone: 'bad', note: 'Full rewrite to change' },
      ],
      code: {
        language: 'sql',
        title: 'Anti-pattern: high-cardinality Hive partitioning',
        snippet: `-- AVOID: creates hundreds of thousands of tiny folders!
CREATE TABLE orders_bad (...)
USING DELTA
PARTITIONED BY (order_date, country, customer_id);`,
      },
      diagram: {
        nodes: [
          { id: 'root', label: 'orders_bad/', sublabel: 'Rigid directories', shape: 'block', tone: 'coral', x: 155, y: 245, w: 140, h: 32 },
          { id: 'd1', label: 'date=2026-10-01/', sublabel: '2,400 tiny subdirs', shape: 'stack', tone: 'coral', x: 435, y: 150, w: 145, h: 26, badge: '120 KB FILES', badgeTone: 'coral' },
          { id: 'd2', label: 'date=2026-10-02/', sublabel: '2,400 tiny subdirs', shape: 'stack', tone: 'coral', x: 435, y: 245, w: 145, h: 26, pulse: true },
          { id: 'd3', label: 'date=2026-10-03/', sublabel: '2,400 tiny subdirs', shape: 'stack', tone: 'coral', x: 435, y: 340, w: 145, h: 26 },
          { id: 'list', label: 'Metadata Bottleneck', sublabel: '100K file handles', shape: 'hexagon', tone: 'amber', x: 745, y: 245, w: 145, h: 36, badge: '48 s PLAN', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e1', from: 'root', to: 'd1', color: 'red', packets: 2 },
          { id: 'e2', from: 'root', to: 'd2', color: 'red', packets: 2 },
          { id: 'e3', from: 'root', to: 'd3', color: 'red', packets: 2 },
          { id: 'e4', from: 'd1', to: 'list', color: 'amber', packets: 1 },
          { id: 'e5', from: 'd2', to: 'list', color: 'amber', packets: 1 },
          { id: 'e6', from: 'd3', to: 'list', color: 'amber', packets: 1 },
        ],
        legend: [
          { color: 'red', label: 'Small-file folder explosion' },
          { color: 'amber', label: 'Slow metadata planning' },
        ],
      },
    },
    {
      id: 'z-order-skipping',
      shortTitle: 'OPTIMIZE ZORDER',
      headline: 'Z-Ordering co-locates multi-column ranges inside healthy 1 GB files',
      paragraphs: [
        'Instead of splitting into tiny folders, **Z-Ordering** maps multi-dimensional columns (`order_date`, `customer_id`) along a space-filling Z-curve so related values land in the *same* compacted Parquet files.',
        'Now min/max statistics in `_delta_log` form tight, non-overlapping boxes. Queries filtering on `order_date`, `customer_id`, **or both** skip 98% of the table instantly.',
      ],
      whatChanged: [
        'Replaced fine-grained partitions with `OPTIMIZE ... ZORDER BY`',
        'Compacted tiny files up to healthy ~256 MB–1 GB Parquet files',
        'Files scanned dropped from 10,000 down to 120',
      ],
      kpis: [
        { label: 'FILES SCANNED', value: '120', tone: 'good', note: '98.8% pruned' },
        { label: 'AVG FILE SIZE', value: '512 MB', tone: 'good' },
        { label: 'QUERY TIME', value: '11.4 s', tone: 'good', note: '100× faster' },
        { label: 'REWRITE COST', value: 'High', tone: 'warn', note: 'Not incremental' },
      ],
      code: {
        language: 'sql',
        title: 'Bin-pack and Z-Order co-locate hot filter columns',
        snippet: `OPTIMIZE commerce.silver.orders
ZORDER BY (order_date, customer_id);`,
      },
      diagram: {
        boundaries: [
          { id: 'b-z', label: 'Z-Order Space-Filling Curve', x: 55, y: 78, w: 790, h: 315, tone: 'sky' },
        ],
        nodes: [
          { id: 'raw', label: 'Scattered Files', sublabel: 'Overlapping ranges', shape: 'stack', tone: 'amber', x: 165, y: 245, w: 145, h: 32 },
          { id: 'zo', label: 'Z-Order Sort', sublabel: 'date + customer_id', shape: 'hexagon', tone: 'sky', x: 435, y: 245, w: 145, h: 36, badge: 'TIGHT MIN/MAX', badgeTone: 'sky' },
          { id: 'hit', label: '120 Match Files', sublabel: 'Oct 12 · c_881', shape: 'grid', tone: 'sage', x: 730, y: 165, w: 142, h: 30, badge: 'READ 1.2%', badgeTone: 'sage' },
          { id: 'skip', label: '9,880 Files', sublabel: 'Disjoint stats', shape: 'grid', tone: 'neutral', x: 730, y: 320, w: 142, h: 30, dimmed: true, badge: 'SKIPPED', badgeTone: 'neutral' },
        ],
        edges: [
          { id: 'e1', from: 'raw', to: 'zo', color: 'blue', packets: 2 },
          { id: 'e2', from: 'zo', to: 'hit', color: 'green', label: 'Co-located', packets: 3 },
          { id: 'e3', from: 'zo', to: 'skip', color: 'blue', dashed: true, packets: 1 },
        ],
        legend: [
          { color: 'blue', label: 'Z-curve clustering rewrite' },
          { color: 'green', label: 'Pruned tight match files' },
        ],
      },
    },
    {
      id: 'liquid-clustering',
      shortTitle: 'Liquid Clustering',
      headline: 'Liquid Clustering is incremental, write-skew safe, and needs no rewrite to evolve',
      paragraphs: [
        'Z-Order had one big catch: every run rewrote *huge* chunks of data from scratch, and you still had to manage Hive partition boundaries manually.',
        '**Liquid Clustering (`CLUSTER BY`)** replaces both partitioning and Z-Order. It uses a Hilbert curve to cluster data *incrementally*—only touching newly unclustered files—and lets you run `ALTER TABLE ... CLUSTER BY (new_key)` in 1 second when your query patterns evolve.',
      ],
      keyInsight: 'For all new Delta tables on Databricks, prefer Liquid Clustering (`CLUSTER BY`) over Hive `PARTITIONED BY` and `ZORDER BY`.',
      whatChanged: [
        'Migrated table layout to `CLUSTER BY (order_date, customer_id)`',
        'Incremental `OPTIMIZE` skips already-clustered historical files',
        'Query scans just 14 files in 3.8 seconds—zero partition skew',
      ],
      kpis: [
        { label: 'FILES SCANNED', value: '14', tone: 'good', note: '99.86% pruned' },
        { label: 'OPTIMIZE COST', value: '-85%', tone: 'good', note: 'Incremental only' },
        { label: 'QUERY TIME', value: '3.8 s', tone: 'good', note: '307× faster' },
        { label: 'KEY EVOLUTION', value: 'Instant', tone: 'good', note: 'No full rewrite' },
      ],
      code: {
        language: 'sql',
        title: 'Modern Databricks standard: Liquid Clustering',
        snippet: `CREATE TABLE commerce.silver.orders (
  order_id STRING,
  order_date DATE,
  customer_id STRING,
  amount_usd DOUBLE
) USING DELTA
CLUSTER BY (order_date, customer_id);

-- Later, change keys with ZERO rewrite of old files:
ALTER TABLE commerce.silver.orders CLUSTER BY (region, order_date);`,
      },
      diagram: {
        boundaries: [
          { id: 'b-lc', label: 'Liquid Clustering (Hilbert Curve)', x: 52, y: 78, w: 795, h: 315, tone: 'sage' },
        ],
        nodes: [
          { id: 'new', label: 'New Batch', sublabel: 'Unclustered only', shape: 'block', tone: 'amber', x: 165, y: 175, w: 140, h: 28 },
          { id: 'hist', label: 'Old Clustered', sublabel: 'Untouched!', shape: 'grid', tone: 'sage', x: 165, y: 315, w: 140, h: 30, badge: 'ZERO REWRITE', badgeTone: 'sage' },
          { id: 'opt', label: 'Incremental OPT', sublabel: 'Hilbert tree', shape: 'hexagon', tone: 'sage', x: 455, y: 245, w: 148, h: 36, badge: 'NO SKEW', badgeTone: 'sage' },
          { id: 'sql', label: 'BI Query', sublabel: 'Reads 14 files', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: '3.8 s ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'new', to: 'opt', color: 'amber', label: 'Cluster delta', packets: 2 },
          { id: 'e2', from: 'opt', to: 'sql', color: 'green', label: '14 files', packets: 3 },
          { id: 'e3', from: 'hist', to: 'sql', color: 'green', dashed: true, label: 'Auto-skipped', packets: 1 },
        ],
        legend: [
          { color: 'amber', label: 'Only new unclustered files touched' },
          { color: 'green', label: 'Optimal data skipping read' },
        ],
      },
    },
    {
      id: 'auto-clustering',
      shortTitle: 'Automatic clustering',
      headline: 'Let Databricks pick clustering keys automatically with CLUSTER BY AUTO',
      paragraphs: [
        'With `CLUSTER BY AUTO` paired with **Predictive Optimization**, Databricks observes your actual SQL query workload history via Unity Catalog, picks the highest-leverage clustering keys automatically, and runs incremental compaction in the background.',
      ],
      kpis: [
        { label: 'MANUAL TUNING', value: '0 hrs/wk', tone: 'good' },
        { label: 'KEY SELECTION', value: 'Workload-driven', tone: 'good' },
        { label: 'SMALL FILES', value: 'Eliminated', tone: 'good' },
        { label: 'COMPATIBILITY', value: 'UC Managed', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Self-tuning Managed Delta table',
        snippet: `CREATE TABLE commerce.gold.sales_summary
CLUSTER BY AUTO
AS SELECT * FROM commerce.silver.orders;`,
      },
      diagram: {
        nodes: [
          { id: 'qh', label: 'Query History', sublabel: 'Top WHERE filters', shape: 'block', tone: 'lavender', x: 165, y: 245, w: 142, h: 32 },
          { id: 'po', label: 'Predictive Opt', sublabel: 'Auto key selector', shape: 'hexagon', tone: 'sky', x: 455, y: 245, w: 148, h: 36, badge: 'CLUSTER BY AUTO', badgeTone: 'lavender' },
          { id: 'tbl', label: 'Gold Table', sublabel: 'Always compact', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 142, h: 36, badge: 'SELF-TUNING', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'qh', to: 'po', color: 'purple', label: 'Telemetry', packets: 2 },
          { id: 'e2', from: 'po', to: 'tbl', color: 'green', label: 'Optimize + vacuum', packets: 3 },
        ],
        legend: [
          { color: 'purple', label: 'Observed query filter stats' },
          { color: 'green', label: 'Automated incremental maintenance' },
        ],
      },
    },
    {
      id: 'decision-summary',
      shortTitle: 'Which one to pick',
      headline: 'Clear selection matrix for Databricks interviews & certification',
      paragraphs: [
        'Use **Liquid Clustering (`CLUSTER BY`)** for all new tables, streaming sinks, and evolving query patterns. Remember Hive **`PARTITIONED BY`** only when a legacy engine requires physical directory pruning on very large (> 1 TB) low-cardinality columns like `event_date`. Avoid combining `PARTITIONED BY` with `CLUSTER BY` on the same table (not allowed).',
      ],
      examTip: 'Key exam trap: You cannot use `PARTITIONED BY` and `CLUSTER BY` together on the same Delta table, and you cannot run `ZORDER BY` on a Liquid-Clustered table.',
      kpis: [
        { label: 'DEFAULT CHOICE', value: 'Liquid Cluster', tone: 'good' },
        { label: 'LEGACY >1 TB', value: 'Hive Partition', tone: 'default' },
        { label: 'MAX KEYS', value: '4 keys', tone: 'default', note: 'Liquid Clustering' },
        { label: 'SMALL TABLE', value: 'None needed', tone: 'good', note: '< 1 GB fits in 1 file' },
      ],
      diagram: {
        nodes: [
          { id: 'q', label: 'Table Size?', sublabel: 'Layout decision', shape: 'diamond', tone: 'lavender', x: 165, y: 245, w: 138, h: 34 },
          { id: 'sm', label: 'Small (< 1 GB)', sublabel: 'Just OPTIMIZE', shape: 'block', tone: 'neutral', x: 485, y: 145, w: 145, h: 28 },
          { id: 'md', label: 'New / Evolving', sublabel: 'Liquid CLUSTER BY', shape: 'cylinder', tone: 'sage', x: 485, y: 245, w: 155, h: 34, badge: 'RECOMMENDED', badgeTone: 'sage' },
          { id: 'lg', label: 'Legacy DBR', sublabel: 'Date part + ZORDER', shape: 'block', tone: 'sky', x: 485, y: 345, w: 148, h: 28 },
          { id: 'ok', label: 'Fast Data Skipping', sublabel: '95–99% pruned', shape: 'hexagon', tone: 'sage', x: 765, y: 245, w: 140, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 'q', to: 'sm', color: 'blue', label: '< 1 GB', packets: 1 },
          { id: 'e2', from: 'q', to: 'md', color: 'green', label: 'Default', packets: 3 },
          { id: 'e3', from: 'q', to: 'lg', color: 'purple', label: 'Legacy', packets: 1 },
          { id: 'e4', from: 'md', to: 'ok', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Recommended Liquid Clustering path' },
          { color: 'blue', label: 'Minimal setup' },
          { color: 'purple', label: 'Legacy compatibility' },
        ],
      },
    },
  ],
};
