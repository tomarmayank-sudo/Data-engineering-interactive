import { FullLesson } from '../../types/schema';

export const m02ShuffleSkewAqe: FullLesson = {
  id: 'm02-l3',
  moduleNumber: '02',
  moduleTitle: 'Apache Spark Internals',
  lessonNumber: 3,
  totalInModule: 5,
  title: 'Shuffle, Skew & AQE',
  subtitle: 'Diagnose why 199 Spark tasks finish in seconds while 1 skewed partition stalls the entire job—and fix it with salting and AQE.',
  duration: '12 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'The exact difference between narrow pipelined stages and wide shuffle boundaries',
    'How hash partitioning assigns keys—and why one hot key causes a 199/200 straggler',
    'Why skewed partitions spill to NVMe disk and starve cluster utilization',
    'How manual key salting breaks hot keys across executors',
    'How Adaptive Query Execution (AQE) auto-splits skew and coalesces tiny shuffle partitions',
  ],
  steps: [
    {
      id: 'narrow-map-stage',
      shortTitle: 'Narrow map stage',
      headline: 'Every executor processes its own local partitions in parallel',
      paragraphs: [
        'In Stage 1, Spark reads 200 evenly sized partitions of clickstream events. Operations like `filter()`, `select()`, and `withColumn()` are **narrow transformations**: each output partition depends on only one input partition.',
        'Zero bytes cross the network. All executors run at near-100% CPU efficiency and finish their work in roughly 14 seconds.',
      ],
      keyInsight: 'As long as transformations are narrow, Spark pipelines them in memory with zero network shuffle.',
      kpis: [
        { label: 'JOB TIME', value: '14 s', tone: 'good', note: 'Stage 1 only' },
        { label: 'SHUFFLE READ', value: '0 B', tone: 'good', note: 'Pure narrow stage' },
        { label: 'SPILL TO DISK', value: '0 B', tone: 'good' },
        { label: 'CLUSTER UTIL', value: '94%', tone: 'good' },
      ],
      code: {
        language: 'python',
        title: 'Narrow pipeline (zero shuffle)',
        snippet: `stage1 = (spark.read.table("events.bronze.clicks")
  .filter("event_date >= '2026-10-01'")
  .withColumn("is_mobile", col("device").isin("ios", "android")))`,
      },
      diagram: {
        boundaries: [
          { id: 'b-s1', label: 'Stage 1 · Narrow Map', x: 55, y: 78, w: 790, h: 320, tone: 'sage' },
        ],
        nodes: [
          { id: 'p1', label: 'Part 0–49', sublabel: '125 GB', shape: 'stack', tone: 'sky', x: 185, y: 155, w: 120, h: 28 },
          { id: 'p2', label: 'Part 50–149', sublabel: '250 GB', shape: 'stack', tone: 'sky', x: 185, y: 248, w: 120, h: 28 },
          { id: 'p3', label: 'Part 150–199', sublabel: '125 GB', shape: 'stack', tone: 'sky', x: 185, y: 342, w: 120, h: 28 },
          { id: 'e1', label: 'Executor 1', sublabel: 'filter + map', shape: 'hexagon', tone: 'sage', x: 540, y: 155, w: 130, h: 30, badge: 'CPU 94%', badgeTone: 'sage' },
          { id: 'e2', label: 'Executor 2', sublabel: 'filter + map', shape: 'hexagon', tone: 'sage', x: 540, y: 248, w: 130, h: 30, badge: 'CPU 95%', badgeTone: 'sage' },
          { id: 'e3', label: 'Executor 3', sublabel: 'filter + map', shape: 'hexagon', tone: 'sage', x: 540, y: 342, w: 130, h: 30, badge: 'CPU 93%', badgeTone: 'sage' },
          { id: 'done', label: 'Local Output', sublabel: 'No network copy', shape: 'grid', tone: 'sage', x: 765, y: 248, w: 118, h: 32 },
        ],
        edges: [
          { id: 'l1', from: 'p1', to: 'e1', color: 'green', packets: 2 },
          { id: 'l2', from: 'p2', to: 'e2', color: 'green', packets: 2 },
          { id: 'l3', from: 'p3', to: 'e3', color: 'green', packets: 2 },
          { id: 'o1', from: 'e1', to: 'done', color: 'green', packets: 2 },
          { id: 'o2', from: 'e2', to: 'done', color: 'green', packets: 2 },
          { id: 'o3', from: 'e3', to: 'done', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'In-memory narrow pipeline' },
        ],
      },
    },
    {
      id: 'wide-shuffle-boundary',
      shortTitle: 'Wide shuffle',
      headline: 'groupBy("tenant_id") forces an all-to-all network shuffle',
      paragraphs: [
        'Now you aggregate revenue per `tenant_id`. Rows for the same tenant live on every executor, so Spark inserts an **Exchange (Shuffle)** boundary.',
        'Every map task writes shuffle files partitioned by `hash(tenant_id) % 200` to local disk. Reduce tasks in Stage 2 fetch matching buckets across the network from every upstream executor.',
      ],
      whatChanged: [
        'Added wide transformation groupBy("tenant_id")',
        'Spark splits execution into Stage 1 (Shuffle Write) and Stage 2 (Shuffle Read)',
        '480 GB serialized across the network into 200 default shuffle partitions',
      ],
      kpis: [
        { label: 'JOB TIME', value: '3.2 min', tone: 'warn', note: 'Cross-stage wait' },
        { label: 'SHUFFLE READ', value: '480 GB', tone: 'warn', note: '200 partitions' },
        { label: 'SPILL TO DISK', value: '0 B', tone: 'default' },
        { label: 'CLUSTER UTIL', value: '62%', tone: 'warn' },
      ],
      code: {
        language: 'python',
        title: 'Wide groupBy triggers an Exchange shuffle',
        snippet: `revenue = (stage1
  .groupBy("tenant_id")
  .agg(F.sum("amount_usd").alias("total_rev")))
# Physical plan inserts: Exchange hashpartitioning(tenant_id, 200)`,
      },
      diagram: {
        boundaries: [
          { id: 'b-map', label: 'Stage 1 · Map Write', x: 45, y: 78, w: 220, h: 315, tone: 'sky' },
          { id: 'b-red', label: 'Stage 2 · Reduce Read', x: 585, y: 78, w: 265, h: 315, tone: 'amber' },
        ],
        nodes: [
          { id: 'm1', label: 'Map Task A', sublabel: 'write 200 buckets', shape: 'block', tone: 'sky', x: 155, y: 160, w: 128, h: 28 },
          { id: 'm2', label: 'Map Task B', sublabel: 'write 200 buckets', shape: 'block', tone: 'sky', x: 155, y: 248, w: 128, h: 28 },
          { id: 'm3', label: 'Map Task C', sublabel: 'write 200 buckets', shape: 'block', tone: 'sky', x: 155, y: 336, w: 128, h: 28 },
          { id: 'ex', label: 'Shuffle Exchange', sublabel: 'hash(key) % 200', shape: 'diamond', tone: 'amber', x: 420, y: 248, w: 128, h: 32, badge: '480 GB NET', badgeTone: 'amber' },
          { id: 'r1', label: 'Reduce 0–66', sublabel: 'bucket fetch', shape: 'stack', tone: 'sky', x: 718, y: 160, w: 132, h: 28 },
          { id: 'r2', label: 'Reduce 67–133', sublabel: 'bucket fetch', shape: 'stack', tone: 'sky', x: 718, y: 248, w: 132, h: 28 },
          { id: 'r3', label: 'Reduce 134–199', sublabel: 'bucket fetch', shape: 'stack', tone: 'sky', x: 718, y: 336, w: 132, h: 28 },
        ],
        edges: [
          { id: 'em1', from: 'm1', to: 'ex', color: 'blue', packets: 2 },
          { id: 'em2', from: 'm2', to: 'ex', color: 'blue', packets: 2 },
          { id: 'em3', from: 'm3', to: 'ex', color: 'blue', packets: 2 },
          { id: 'er1', from: 'ex', to: 'r1', color: 'amber', packets: 2 },
          { id: 'er2', from: 'ex', to: 'r2', color: 'amber', packets: 2 },
          { id: 'er3', from: 'ex', to: 'r3', color: 'amber', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Shuffle write to local disk' },
          { color: 'amber', label: 'All-to-all network fetch' },
        ],
      },
    },
    {
      id: 'skewed-straggler',
      shortTitle: '199/200 straggler',
      headline: 'One hot key sends 82% of the entire table to a single executor',
      paragraphs: [
        'In real-world data, keys are rarely uniform. Suppose `tenant_id = "NULL"` or your largest enterprise customer owns 82% of all click events.',
        'Hash partitioning sends *every single row* with that key to the exact same reduce partition. **199 tasks finish in 8 seconds.** Then the entire cluster sits completely idle waiting on **Task 200**, which runs out of RAM and starts spilling 112 GB to disk.',
      ],
      keyInsight: 'When the Spark UI progress bar freezes at 199/200 tasks for 15+ minutes, you almost certainly have data skew.',
      whatChanged: [
        '82% of rows hashed onto Partition 199 (tenant_id = "enterprise_max")',
        'Task 200 overflows executor heap and spills 112 GB to NVMe disk',
        'Cluster utilization collapses from 62% down to 4% while waiting',
      ],
      kpis: [
        { label: 'JOB TIME', value: '18.4 min', tone: 'bad', note: '199/200 stalled' },
        { label: 'SHUFFLE READ', value: '480 GB', tone: 'bad', note: '394 GB on 1 task' },
        { label: 'SPILL TO DISK', value: '112 GB', tone: 'bad', note: 'Task 200 thrashing' },
        { label: 'CLUSTER UTIL', value: '4%', tone: 'bad', note: '31 nodes idle' },
      ],
      examTip: 'Adding more executors will NOT fix a 199/200 skew straggler—a single partition can only run on one core slot!',
      diagram: {
        boundaries: [
          { id: 'b-skew', label: 'Stage 2 · Skew Bottleneck', x: 48, y: 78, w: 800, h: 320, tone: 'coral' },
        ],
        nodes: [
          { id: 'ex', label: 'Shuffle Exchange', sublabel: 'hot key: ent_max', shape: 'diamond', tone: 'amber', x: 185, y: 245, w: 138, h: 32, badge: '82% HOT KEY', badgeTone: 'coral' },
          { id: 't1', label: 'Tasks 0–198', sublabel: '430 MB each', shape: 'stack', tone: 'sage', x: 525, y: 145, w: 148, h: 28, badge: 'DONE · 8s', badgeTone: 'sage' },
          { id: 't2', label: 'Task 200', sublabel: '394 GB skewed!', shape: 'block', tone: 'coral', x: 525, y: 315, w: 165, h: 42, badge: 'SPILL 112 GB', badgeTone: 'coral', pulse: true },
          { id: 'disk', label: 'Local NVMe', sublabel: 'Overflow spill', shape: 'cylinder', tone: 'coral', x: 768, y: 315, w: 120, h: 34, badge: 'OOM RISK', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e-ok', from: 'ex', to: 't1', color: 'green', label: '86 GB total', packets: 1, speed: 'slow' },
          { id: 'e-bad', from: 'ex', to: 't2', color: 'red', label: '394 GB → 1 task', packets: 4, speed: 'fast' },
          { id: 'e-spill', from: 't2', to: 'disk', color: 'red', label: 'Spill', packets: 3, speed: 'fast' },
        ],
        callouts: [
          { id: 'c-idle', x: 645, y: 100, title: 'Spark UI Clue', lines: ['Max task: 18.4 min', 'Median task: 8 s', 'Ratio > 100× = Skew'], tone: 'coral', anchorTo: { x: 525, y: 285 } },
        ],
        legend: [
          { color: 'green', label: 'Balanced fast partitions' },
          { color: 'red', label: 'Skewed partition & disk spill' },
        ],
      },
    },
    {
      id: 'manual-salting',
      shortTitle: 'Key salting',
      headline: 'Manual salting breaks the giant key into N smaller parallel chunks',
      paragraphs: [
        'Historically, data engineers fixed skew with **salting**: append a random integer `0..9` to the join/group key so the hot tenant splits across 10 executors instead of 1.',
        'For aggregations, you perform a two-phase aggregation: first `groupBy(tenant_id, salt)` to compute partial sums in parallel, then drop the salt and do a tiny final `groupBy(tenant_id)` over just 10 rows.',
      ],
      whatChanged: [
        'Appended random salt (0–9) to hot tenant_id before shuffle',
        'Split 394 GB single task into 10 balanced ~39 GB tasks',
        'Zero disk spill; job time drops from 18.4 min to 2.1 min',
      ],
      kpis: [
        { label: 'JOB TIME', value: '2.1 min', tone: 'good', note: '8.7× faster' },
        { label: 'SHUFFLE READ', value: '480 GB', tone: 'warn', note: 'Still 2 phases' },
        { label: 'SPILL TO DISK', value: '0 B', tone: 'good', note: 'Fits in RAM' },
        { label: 'CLUSTER UTIL', value: '81%', tone: 'good' },
      ],
      code: {
        language: 'python',
        title: 'Two-phase salted aggregation',
        snippet: `salted = stage1.withColumn("salt", (F.rand() * 10).cast("int"))
partial = salted.groupBy("tenant_id", "salt").agg(F.sum("amount_usd").alias("p_sum"))
final = partial.groupBy("tenant_id").agg(F.sum("p_sum").alias("total_rev"))`,
      },
      diagram: {
        boundaries: [
          { id: 'b-salt', label: 'Two-Phase Salted Aggregation', x: 48, y: 78, w: 800, h: 320, tone: 'sky' },
        ],
        nodes: [
          { id: 'hot', label: 'Hot Key', sublabel: 'ent_max (394 GB)', shape: 'block', tone: 'amber', x: 165, y: 245, w: 140, h: 30, badge: '+ salt 0..9', badgeTone: 'sky' },
          { id: 's1', label: 'Salt Bucket 0–2', sublabel: '39 GB', shape: 'stack', tone: 'sky', x: 455, y: 150, w: 138, h: 26 },
          { id: 's2', label: 'Salt Bucket 3–6', sublabel: '39 GB', shape: 'stack', tone: 'sky', x: 455, y: 245, w: 138, h: 26 },
          { id: 's3', label: 'Salt Bucket 7–9', sublabel: '39 GB', shape: 'stack', tone: 'sky', x: 455, y: 340, w: 138, h: 26 },
          { id: 'agg', label: 'Final Reduce', sublabel: 'Sum 10 partials', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 135, h: 36, badge: 'NO SPILL', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'hot', to: 's1', color: 'blue', label: 'salt 0–2', packets: 2 },
          { id: 'e2', from: 'hot', to: 's2', color: 'blue', label: 'salt 3–6', packets: 2 },
          { id: 'e3', from: 'hot', to: 's3', color: 'blue', label: 'salt 7–9', packets: 2 },
          { id: 'o1', from: 's1', to: 'agg', color: 'green', packets: 1 },
          { id: 'o2', from: 's2', to: 'agg', color: 'green', packets: 1 },
          { id: 'o3', from: 's3', to: 'agg', color: 'green', packets: 1 },
        ],
        legend: [
          { color: 'blue', label: 'Salted parallel partial shuffle' },
          { color: 'green', label: 'Tiny final rollup' },
        ],
      },
    },
    {
      id: 'aqe-auto-skew',
      shortTitle: 'AQE skew split',
      headline: 'Adaptive Query Execution inspects runtime sizes and splits skew automatically',
      paragraphs: [
        'In Databricks Runtime, **AQE is enabled by default**. Between shuffle stages, Spark reads the *actual* byte statistics of every shuffle partition rather than guessing upfront.',
        'If a partition is larger than `256 MB` AND more than `5×` the median partition size, AQE automatically splits it into smaller sub-partitions—and replicates the matching small side during joins.',
      ],
      keyInsight: 'AQE turns static compile-time planning into dynamic runtime optimization—no fragile manual salting code to maintain.',
      whatChanged: [
        'AQE read runtime shuffle stats after Stage 1 finished',
        'Automatically detected Task 200 skew (> 256 MB & > 5× median)',
        'Split skewed partition into balanced chunks without changing SQL logic',
      ],
      kpis: [
        { label: 'JOB TIME', value: '54 s', tone: 'good', note: '20× vs baseline' },
        { label: 'SHUFFLE READ', value: '480 GB', tone: 'default', note: 'Auto-balanced' },
        { label: 'SPILL TO DISK', value: '0 B', tone: 'good' },
        { label: 'CLUSTER UTIL', value: '91%', tone: 'good' },
      ],
      code: {
        language: 'python',
        title: 'AQE runtime configuration (enabled by default on Databricks)',
        snippet: `spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionFactor", "5")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes", "256m")`,
      },
      diagram: {
        boundaries: [
          { id: 'b-aqe', label: 'AQE Runtime Feedback Loop', x: 48, y: 78, w: 800, h: 320, tone: 'sage' },
        ],
        nodes: [
          { id: 'stats', label: 'Map Output Stats', sublabel: 'Actual byte sizes', shape: 'block', tone: 'lavender', x: 175, y: 245, w: 145, h: 32, badge: 'RUNTIME', badgeTone: 'lavender' },
          { id: 'aqe', label: 'AQE Optimizer', sublabel: 'Detects >5× median', shape: 'hexagon', tone: 'sage', x: 415, y: 245, w: 145, h: 38, badge: 'AUTO SPLIT', badgeTone: 'sage' },
          { id: 'p1', label: 'Split Part A', sublabel: '64 MB target', shape: 'block', tone: 'sage', x: 695, y: 150, w: 132, h: 24 },
          { id: 'p2', label: 'Split Part B', sublabel: '64 MB target', shape: 'block', tone: 'sage', x: 695, y: 245, w: 132, h: 24 },
          { id: 'p3', label: 'Split Part C', sublabel: '64 MB target', shape: 'block', tone: 'sage', x: 695, y: 340, w: 132, h: 24 },
        ],
        edges: [
          { id: 'e1', from: 'stats', to: 'aqe', color: 'purple', label: 'Skew flag', packets: 2 },
          { id: 'e2', from: 'aqe', to: 'p1', color: 'green', packets: 2 },
          { id: 'e3', from: 'aqe', to: 'p2', color: 'green', packets: 2 },
          { id: 'e4', from: 'aqe', to: 'p3', color: 'green', packets: 2 },
        ],
        callouts: [
          { id: 'c-aqe', x: 325, y: 92, title: '3 AQE Superpowers', lines: ['1. Coalesce tiny shuffle parts', '2. Convert SMJ → Broadcast Join', '3. Split skewed join partitions'], tone: 'lavender', anchorTo: { x: 415, y: 202 } },
        ],
        legend: [
          { color: 'purple', label: 'Runtime partition statistics' },
          { color: 'green', label: 'Balanced split partitions' },
        ],
      },
    },
    {
      id: 'aqe-coalesce',
      shortTitle: 'Coalescing & broadcast',
      headline: 'AQE also merges tiny shuffle partitions and promotes joins to Broadcast',
      paragraphs: [
        'When your query filters 95% of rows before a join, the default `200` shuffle partitions would spawn 190 nearly-empty tasks full of scheduling overhead.',
        'AQE **coalesces** adjacent tiny partitions toward the `64 MB` advisory target, and if the filtered right-hand table shrinks below `10 MB` (even if the raw table was 50 GB!), AQE swaps Sort-Merge Join for an instant **Broadcast Hash Join**.',
      ],
      whatChanged: [
        'AQE coalesced 200 sparse shuffle partitions down to 14 optimal tasks',
        'Converted expensive Sort-Merge Join to Broadcast Hash Join after filtering',
        'Total job completes in 42 seconds with zero shuffle on the second side',
      ],
      kpis: [
        { label: 'JOB TIME', value: '42 s', tone: 'good', note: '26× vs skewed' },
        { label: 'SHUFFLE READ', value: '0 B', tone: 'good', note: 'Promoted to BHJ' },
        { label: 'ACTIVE TASKS', value: '14', tone: 'good', note: 'Down from 200' },
        { label: 'SPILL TO DISK', value: '0 B', tone: 'good' },
      ],
      examTip: 'Know this Databricks exam favorite: default `spark.sql.shuffle.partitions` is 200, default `autoBroadcastJoinThreshold` is 10 MB, and AQE `advisoryPartitionSizeInBytes` is 64 MB.',
      diagram: {
        nodes: [
          { id: 'tiny', label: '200 Tiny Parts', sublabel: '~4 MB each', shape: 'stack', tone: 'amber', x: 185, y: 245, w: 145, h: 30, badge: 'OVERHEAD', badgeTone: 'amber' },
          { id: 'coal', label: 'AQE Coalesce', sublabel: '64 MB target', shape: 'hexagon', tone: 'sky', x: 435, y: 170, w: 140, h: 34, badge: '200 → 14', badgeTone: 'sage' },
          { id: 'bcast', label: 'Broadcast Join', sublabel: 'Filtered dim: 8 MB', shape: 'block', tone: 'lavender', x: 435, y: 315, w: 145, h: 30, badge: '< 10 MB', badgeTone: 'lavender' },
          { id: 'out', label: 'Optimized Output', sublabel: 'Zero spill · 42 s', shape: 'cylinder', tone: 'sage', x: 735, y: 245, w: 145, h: 38, badge: 'HEALTHY', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'tiny', to: 'coal', color: 'blue', label: 'Merge', packets: 2 },
          { id: 'e2', from: 'tiny', to: 'bcast', color: 'purple', label: 'Small dim', packets: 1 },
          { id: 'e3', from: 'coal', to: 'out', color: 'green', packets: 2 },
          { id: 'e4', from: 'bcast', to: 'out', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Coalesce adjacent shuffle parts' },
          { color: 'purple', label: 'Dynamic broadcast promotion' },
          { color: 'green', label: 'Clean fast completion' },
        ],
      },
    },
    {
      id: 'spark-checklist',
      shortTitle: 'Tuning playbook',
      headline: 'Your 4-step diagnostic order whenever a Spark job runs slow',
      paragraphs: [
        'Don’t blindly scale up cluster size. Instead, check the Spark UI in order: **1) Filter early** to shrink input bytes and unlock broadcast joins. **2) Check Skew** (max task time vs median). **3) Eliminate Spill** by fixing skew or increasing shuffle partitions. **4) Kill tiny files** with `OPTIMIZE` / Liquid Clustering.',
      ],
      keyInsight: 'Most 10× Spark speedups come from reducing data moved over the network (shuffle/skew) rather than adding more CPUs.',
      kpis: [
        { label: 'BEFORE', value: '18.4 min', tone: 'bad', note: '112 GB spill' },
        { label: 'AFTER', value: '42 s', tone: 'good', note: '0 B spill' },
        { label: 'SPEEDUP', value: '26×', tone: 'good' },
        { label: 'COST DROP', value: '-92%', tone: 'good', note: 'Same cluster' },
      ],
      diagram: {
        nodes: [
          { id: 's1', label: '1. Filter Early', sublabel: 'Prune + broadcast', shape: 'block', tone: 'sage', x: 145, y: 245, w: 130, h: 32 },
          { id: 's2', label: '2. Check Skew', sublabel: 'Max vs median', shape: 'block', tone: 'sky', x: 350, y: 245, w: 130, h: 32 },
          { id: 's3', label: '3. Fix Spill', sublabel: 'AQE / partitions', shape: 'block', tone: 'lavender', x: 555, y: 245, w: 130, h: 32 },
          { id: 's4', label: '4. Compact Files', sublabel: '128MB–1GB target', shape: 'cylinder', tone: 'sage', x: 765, y: 245, w: 135, h: 34, badge: '26× FASTER', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 's1', to: 's2', color: 'green', packets: 2 },
          { id: 'e2', from: 's2', to: 's3', color: 'blue', packets: 2 },
          { id: 'e3', from: 's3', to: 's4', color: 'purple', packets: 2 },
        ],
        callouts: [
          { id: 'c-rule', x: 315, y: 332, title: 'Rule of Thumb', lines: ['Never add nodes to fix a 199/200 skew', 'Fix partition balance first'], tone: 'sage' },
        ],
        legend: [
          { color: 'green', label: 'Data reduction step' },
          { color: 'blue', label: 'Skew diagnostic' },
          { color: 'purple', label: 'Memory tuning' },
        ],
      },
    },
  ],
};
