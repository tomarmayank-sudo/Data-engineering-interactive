import { FullLesson } from '../../types/schema';

export const m09SparkUiPlans: FullLesson = {
  id: 'm09-l1',
  moduleNumber: '09',
  moduleTitle: 'Observability & FinOps',
  lessonNumber: 1,
  totalInModule: 3,
  title: 'Reading the Spark UI & Query Execution Plans',
  subtitle: 'Trace Physical Plans, Spot Exchange/Shuffle hotspots, inspect WholeStageCodegen & Photon nodes, and diagnose slow jobs in under 2 minutes.',
  duration: '11 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'The 4-step path from SQL/DataFrame code to physical cluster execution',
    'How to read the Spark UI SQL DAG bottom-up for Files Read & Bytes Pruned',
    'How to spot costly `Exchange` (shuffle) and `Sort` operators immediately',
    'How `WholeStageCodegen` (and `Photon*` operators) eliminate per-row overhead',
    'How Task Percentile Spread (min / median / max) exposes skew and GC pauses',
  ],
  steps: [
    {
      id: 'four-plan-stages',
      shortTitle: '4 Catalyst plans',
      headline: 'Every query passes through 4 plans before a single executor runs',
      paragraphs: [
        'Run `df.explain(mode="extended")` and Spark prints four stages: **Parsed Logical Plan** (syntax check) → **Analyzed Logical Plan** (resolves table & column names in Unity Catalog) → **Optimized Logical Plan** (predicate pushdown, column pruning) → **Physical Plan** (picks Broadcast vs Sort-Merge join and exact codegen nodes).',
        'Reading plans bottom-up tells you *exactly* what Spark will actually execute.',
      ],
      keyInsight: 'Don’t guess why a query is slow—run `EXPLAIN FORMATTED` or open the Spark UI SQL tab to see the ground-truth Physical Plan.',
      kpis: [
        { label: 'PLAN STAGES', value: '4 phases', tone: 'default' },
        { label: 'PLANNER', value: 'Catalyst', tone: 'good' },
        { label: 'READ ORDER', value: 'Bottom → Up', tone: 'good' },
        { label: 'COMMAND', value: 'EXPLAIN FORMATTED', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Inspect physical plan & pushed filters',
        snippet: `EXPLAIN FORMATTED
SELECT o.region, SUM(o.amount_usd)
FROM commerce.silver.orders o
WHERE o.order_date >= '2026-10-01'
GROUP BY o.region;`,
      },
      diagram: {
        nodes: [
          { id: 'p1', label: '1. Parsed', sublabel: 'Syntax AST', shape: 'block', tone: 'neutral', x: 135, y: 245, w: 124, h: 30 },
          { id: 'p2', label: '2. Analyzed', sublabel: 'UC schema lookup', shape: 'block', tone: 'lavender', x: 345, y: 245, w: 132, h: 30 },
          { id: 'p3', label: '3. Optimized', sublabel: 'Pushdown + prune', shape: 'hexagon', tone: 'sky', x: 565, y: 245, w: 140, h: 34, badge: 'CATALYST', badgeTone: 'sky' },
          { id: 'p4', label: '4. Physical', sublabel: 'Exact operators', shape: 'cylinder', tone: 'sage', x: 785, y: 245, w: 138, h: 34, badge: 'EXECUTED ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'p1', to: 'p2', color: 'purple', packets: 1 },
          { id: 'e2', from: 'p2', to: 'p3', color: 'blue', packets: 2 },
          { id: 'e3', from: 'p3', to: 'p4', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'purple', label: 'Catalog name resolution' },
          { color: 'blue', label: 'Logical optimization rules' },
          { color: 'green', label: 'Executable physical operators' },
        ],
      },
    },
    {
      id: 'sql-tab-files-scan',
      shortTitle: 'Scan & pruning stats',
      headline: 'Check the bottom FileScan box first: how many files & GB were skipped?',
      paragraphs: [
        'In the Spark UI **SQL / DataFrame** tab, click your query and scroll to the bottom box (`FileScan parquet` / `PhotonScan`). Check `number of files read`, `size of files read`, and `PushedFilters`.',
        'If a query filtering for 1 day still reads **10,000 files / 4.2 TB**, you immediately caught a missing partition/clustering key or a non-pushable expression like `WHERE YEAR(order_date) = 2026`.',
      ],
      whatChanged: [
        'Checked bottom `Scan` node metrics inside Spark UI SQL tab',
        'Spotted non-SARGable `YEAR(order_date)` function blocking data skipping',
        'Rewrote filter to range comparison `>= "2026-01-01"` to restore pruning',
      ],
      kpis: [
        { label: 'BEFORE (YEAR())', value: '10,000 files', tone: 'bad', note: '0% skipped!' },
        { label: 'AFTER (>= date)', value: '42 files', tone: 'good', note: '99.5% pruned' },
        { label: 'BYTES READ', value: '18 GB / 4.2 TB', tone: 'good' },
        { label: 'SCAN TIME', value: '2.8 s', tone: 'good', note: 'Was 9.4 min' },
      ],
      code: {
        language: 'sql',
        title: 'Write SARGable range predicates for Delta data skipping',
        snippet: `-- SLOW: wrapping column breaks min/max skipping!
WHERE YEAR(order_date) = 2026

-- FAST: pushes cleanly into Parquet/Delta stats!
WHERE order_date >= '2026-01-01' AND order_date < '2027-01-01'`,
      },
      diagram: {
        nodes: [
          { id: 'bad', label: 'YEAR(order_date)', sublabel: 'Blocks skipping!', shape: 'block', tone: 'coral', x: 185, y: 175, w: 158, h: 30, badge: '10,000 FILES', badgeTone: 'coral', pulse: true },
          { id: 'good', label: 'date >= 2026-01-01', sublabel: 'PushedFilters ✓', shape: 'block', tone: 'sage', x: 185, y: 315, w: 158, h: 30, badge: '42 FILES ONLY', badgeTone: 'sage' },
          { id: 'sc', label: 'FileScan Node', sublabel: 'Check bottom box!', shape: 'grid', tone: 'sky', x: 545, y: 245, w: 155, h: 38 },
          { id: 'ok', label: '99.5% Skipped', sublabel: '2.8 s finish', shape: 'cylinder', tone: 'sage', x: 785, y: 245, w: 132, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 'bad', to: 'sc', color: 'red', label: 'Full scan', packets: 3 },
          { id: 'e2', from: 'good', to: 'sc', color: 'green', label: 'Pruned!', packets: 2 },
          { id: 'e3', from: 'sc', to: 'ok', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'red', label: 'Function wrapper disables pruning' },
          { color: 'green', label: 'Pushable range predicate' },
        ],
      },
    },
    {
      id: 'exchange-shuffle-hotspot',
      shortTitle: 'Exchange hotspots',
      headline: 'Every wide blue "Exchange" box is a disk-and-network shuffle boundary',
      paragraphs: [
        'Scan your SQL DAG for wide boxes labeled **`Exchange hashpartitioning(...)`**. Every `Exchange` means Spark stopped pipelining in memory, wrote temporary shuffle files to local disk, and sent gigabytes across the network.',
        'Watch the number printed inside the `Exchange` arrow (`shuffle bytes written`). If a query shuffles **600 GB** just to produce a **2 MB** summary, look for a late filter, missing Broadcast hint, or redundant `repartition()`.',
      ],
      whatChanged: [
        'Identified two redundant `Exchange` shuffle boundaries inside the DAG',
        'Measured 600 GB transferred between stages to compute a tiny rollup',
      ],
      kpis: [
        { label: 'EXCHANGE COUNT', value: '3 shuffles', tone: 'bad', note: 'Excessive!' },
        { label: 'SHUFFLE WRITTEN', value: '600 GB', tone: 'bad', note: 'Network hotspot' },
        { label: 'OUTPUT SIZE', value: '2 MB', tone: 'warn', note: '300,000× ratio' },
        { label: 'STAGE TIME', value: '14.1 min', tone: 'bad' },
      ],
      diagram: {
        nodes: [
          { id: 's1', label: 'Stage 1 · Scan', sublabel: '600 GB read', shape: 'grid', tone: 'sky', x: 145, y: 245, w: 132, h: 32 },
          { id: 'ex1', label: 'Exchange #1', sublabel: '600 GB net!', shape: 'diamond', tone: 'coral', x: 355, y: 245, w: 136, h: 34, badge: 'HOTSPOT', badgeTone: 'coral', pulse: true },
          { id: 'smj', label: 'SortMergeJoin', sublabel: 'Heavy sort disk', shape: 'block', tone: 'amber', x: 565, y: 245, w: 138, h: 32 },
          { id: 'ex2', label: 'Exchange #2', sublabel: 'Re-shuffle!', shape: 'diamond', tone: 'coral', x: 765, y: 245, w: 126, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 's1', to: 'ex1', color: 'blue', packets: 2 },
          { id: 'e2', from: 'ex1', to: 'smj', color: 'red', label: '600 GB', packets: 4, speed: 'fast' },
          { id: 'e3', from: 'smj', to: 'ex2', color: 'red', packets: 3 },
        ],
        legend: [
          { color: 'red', label: 'Heavy Exchange shuffle & disk sort' },
        ],
      },
    },
    {
      id: 'whole-stage-codegen',
      shortTitle: 'Codegen & Photon',
      headline: 'WholeStageCodegen fuses operators; Photon replaces JVM with vectorized C++',
      paragraphs: [
        'Inside a healthy stage, Spark wraps chained narrow operators (`Filter` → `Project` → `HashAggregate`) inside a **`WholeStageCodegen`** box—compiling them into one tight Java loop with zero virtual function calls.',
        'On Databricks Photon clusters, look for **`PhotonScan`**, **`PhotonProject`**, and **`PhotonHashAggregate`**. If you see a sudden **`ColumnarToRow`** box right before a Python UDF, your UDF just kicked data out of fast vectorized C++ back into slow row-by-row Python!',
      ],
      keyInsight: 'Spotting `ColumnarToRow` → `BatchEvalPython` in the Spark UI is the fastest way to catch a slow Python UDF killing Photon speedups.',
      whatChanged: [
        'Inspected `WholeStageCodegen` & `Photon*` operator fusion',
        'Caught `ColumnarToRow` boundary caused by an unvectorized Python UDF',
      ],
      kpis: [
        { label: 'PHOTON NODE', value: 'Vectorized C++', tone: 'good', note: 'SIMD batches' },
        { label: 'RED FLAG BOX', value: 'ColumnarToRow', tone: 'bad', note: 'Breaks Photon!' },
        { label: 'UDF FIX', value: 'Native SQL fn', tone: 'good', note: '12× faster' },
        { label: 'JVM GC PAUSE', value: '< 1%', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'ph', label: 'Photon Scan', sublabel: 'C++ columnar', shape: 'grid', tone: 'sage', x: 155, y: 245, w: 138, h: 34, badge: 'FAST SIMD', badgeTone: 'sage' },
          { id: 'bad', label: 'ColumnarToRow', sublabel: 'UDF fallback!', shape: 'diamond', tone: 'coral', x: 435, y: 170, w: 145, h: 32, badge: 'SPEED KILLER', badgeTone: 'coral', pulse: true },
          { id: 'py', label: 'Python UDF', sublabel: '1 row at a time', shape: 'block', tone: 'coral', x: 725, y: 170, w: 145, h: 30 },
          { id: 'ok', label: 'Photon Filter+Agg', sublabel: 'Stays native C++', shape: 'hexagon', tone: 'sage', x: 590, y: 315, w: 165, h: 36, badge: '12× FASTER ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'ph', to: 'bad', color: 'red', label: 'Fallback', packets: 2 },
          { id: 'e2', from: 'bad', to: 'py', color: 'red', packets: 2 },
          { id: 'e3', from: 'ph', to: 'ok', color: 'green', label: 'Native SQL fn', packets: 3 },
        ],
        legend: [
          { color: 'red', label: 'Slow ColumnarToRow Python UDF detour' },
          { color: 'green', label: 'Fused native vectorized Photon path' },
        ],
      },
    },
    {
      id: 'task-percentile-spread',
      shortTitle: 'Task percentiles',
      headline: 'Read Min / 25% / Median / 75% / Max in the Stages tab to diagnose skew instantly',
      paragraphs: [
        'Open any slow Stage in the **Stages** tab and check the Summary Metrics table:',
        '• **Balanced stage**: Median `12 s`, 75th `14 s`, Max `17 s`.\n• **Skewed stage**: Median `4 s`, 75th `6 s`, Max **`28 min`**! Also inspect **Spill (Memory)** and **Spill (Disk)** columns—any non-zero Disk Spill means executors ran short of heap RAM.',
      ],
      kpis: [
        { label: 'MEDIAN TASK', value: '4 s', tone: 'good' },
        { label: '75TH PERCENTILE', value: '6 s', tone: 'good' },
        { label: 'MAX TASK', value: '28 min', tone: 'bad', note: '420× median = SKEW!' },
        { label: 'DISK SPILL', value: '64 GB', tone: 'bad', note: 'Heap overflow' },
      ],
      diagram: {
        nodes: [
          { id: 'p25', label: 'P25 · 3 s', sublabel: 'Fast', shape: 'block', tone: 'sage', x: 145, y: 270, w: 112, h: 24 },
          { id: 'p50', label: 'Median · 4 s', sublabel: 'Fast', shape: 'block', tone: 'sage', x: 315, y: 265, w: 122, h: 28 },
          { id: 'p75', label: 'P75 · 6 s', sublabel: 'Fast', shape: 'block', tone: 'sage', x: 495, y: 260, w: 118, h: 32 },
          { id: 'max', label: 'MAX · 28 min!', sublabel: '64 GB Disk Spill', shape: 'block', tone: 'coral', x: 745, y: 215, w: 155, h: 68, badge: 'SKEW ALERT', badgeTone: 'coral', pulse: true },
        ],
        edges: [
          { id: 'e1', from: 'p25', to: 'p50', color: 'green', packets: 1 },
          { id: 'e2', from: 'p50', to: 'p75', color: 'green', packets: 1 },
          { id: 'e3', from: 'p75', to: 'max', color: 'red', label: '420× spike', packets: 3, speed: 'fast' },
        ],
        legend: [
          { color: 'green', label: 'Healthy uniform task duration' },
          { color: 'red', label: 'Skewed outlier straggler' },
        ],
      },
    },
    {
      id: 'spark-ui-checklist',
      shortTitle: '2-min diagnostic flow',
      headline: 'Your repeatable 4-tab Spark UI triage order for every slow job',
      paragraphs: [
        '1) **SQL Tab**: Check bottom `Scan` files/bytes pruned and look for `ColumnarToRow` fallbacks.\n2) **Exchange boxes**: Check total shuffle GB written.\n3) **Stages Tab**: Compare Max vs Median task duration + Disk Spill.\n4) **Executors Tab**: Check GC Time (> 10% = memory pressure) and dead/lost executors.',
      ],
      examTip: 'Remember: the **Jobs** tab shows progress, **Stages** shows skew & disk spill, **SQL** shows Physical Plans & pushed filters, and **Executors** shows GC pauses and Spot node loss.',
      kpis: [
        { label: '1. SQL TAB', value: 'Scan & Plan', tone: 'good' },
        { label: '2. EXCHANGES', value: 'Shuffle GB', tone: 'good' },
        { label: '3. STAGES TAB', value: 'Skew & Spill', tone: 'good' },
        { label: '4. EXECUTORS', value: 'GC > 10%?', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 't1', label: 'SQL Tab', sublabel: 'Files + UDFs', shape: 'block', tone: 'sage', x: 145, y: 245, w: 128, h: 32 },
          { id: 't2', label: 'Exchange', sublabel: 'Shuffle bytes', shape: 'diamond', tone: 'sky', x: 350, y: 245, w: 128, h: 32 },
          { id: 't3', label: 'Stages Tab', sublabel: 'Max vs Median', shape: 'block', tone: 'amber', x: 560, y: 245, w: 132, h: 32 },
          { id: 't4', label: 'Executors', sublabel: 'GC + OOM', shape: 'hexagon', tone: 'lavender', x: 770, y: 245, w: 130, h: 34, badge: 'ROOT CAUSE ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 't1', to: 't2', color: 'green', packets: 2 },
          { id: 'e2', from: 't2', to: 't3', color: 'blue', packets: 2 },
          { id: 'e3', from: 't3', to: 't4', color: 'purple', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Physical plan check' },
          { color: 'blue', label: 'Shuffle / skew check' },
          { color: 'purple', label: 'Memory / GC check' },
        ],
      },
    },
  ],
};
