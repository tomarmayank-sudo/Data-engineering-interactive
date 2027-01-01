import { PracticeDrill } from '../../types/schema';

export const INCIDENT_DRILLS: PracticeDrill[] = [
  {
    id: 'inc-straggler',
    category: 'incident',
    title: 'The 199/200 Spark Straggler',
    topic: 'Data Skew & Disk Spill',
    difficulty: 'Beginner',
    duration: '3 min',
    examTag: 'Associate & Pro',
    isInteractive: true,
    incidentPrompt:
      'Your hourly orders aggregation ran in 90 seconds for months. Today it freezes at **199 / 200 tasks complete** for 47 minutes. One executor is spilling **86 GB to NVMe disk** while 31 other executors sit at 0% CPU. What is the real fix?',
    hint: 'A single Spark partition can only be processed by one core slot at a time. Adding more machines won’t give that hot key extra parallelism.',
    initialKpis: [
      { label: 'TASK 200 TIME', value: '47 min', tone: 'bad', note: 'Median: 6 s' },
      { label: 'SPILL TO DISK', value: '86 GB', tone: 'bad', note: 'Executor 14' },
      { label: 'CLUSTER UTIL', value: '4%', tone: 'bad', note: '31 nodes idle' },
      { label: 'STATUS', value: '199 / 200', tone: 'warn', note: 'Stalled' },
    ],
    initialDiagram: {
      boundaries: [
        { id: 'b-fail', label: 'Stage 2 · Reduce Tasks', x: 55, y: 78, w: 790, h: 315, tone: 'coral' },
      ],
      nodes: [
        { id: 'shuf', label: 'Shuffle Exchange', sublabel: 'tenant="NULL" 78%', shape: 'diamond', tone: 'amber', x: 185, y: 245, w: 142, h: 34, badge: 'HOT KEY', badgeTone: 'coral' },
        { id: 'ok', label: 'Tasks 0–198', sublabel: 'Finished in 6s', shape: 'stack', tone: 'sage', x: 525, y: 150, w: 150, h: 28, badge: 'DONE ✓', badgeTone: 'sage' },
        { id: 'bad', label: 'Task 200', sublabel: '86 GB spill!', shape: 'block', tone: 'coral', x: 525, y: 315, w: 162, h: 38, badge: 'SPILL 86 GB', badgeTone: 'coral', pulse: true },
        { id: 'disk', label: 'Local Disk', sublabel: 'NVMe thrashing', shape: 'cylinder', tone: 'coral', x: 765, y: 315, w: 118, h: 32 },
      ],
      edges: [
        { id: 'e1', from: 'shuf', to: 'ok', color: 'green', label: '22% rows', packets: 1, speed: 'slow' },
        { id: 'e2', from: 'shuf', to: 'bad', color: 'red', label: '78% rows!', packets: 4, speed: 'fast' },
        { id: 'e3', from: 'bad', to: 'disk', color: 'red', label: 'Spill', packets: 3, speed: 'fast' },
      ],
    },
    options: [
      {
        id: 'A',
        label: 'Double the cluster from 32 to 64 worker nodes',
        isCorrect: false,
        diagnosisTitle: 'Still stalled at 199/200 — now wasting 63 idle nodes',
        diagnosisBody:
          'Because a single partition can only run on one CPU core, doubling the cluster only speeds up the already-fast 199 tasks by a second. Task 200 still gets all 78% of NULL rows and still spills 86 GB.',
        resultKpis: [
          { label: 'TASK 200 TIME', value: '47 min', tone: 'bad', note: 'No change' },
          { label: 'SPILL TO DISK', value: '86 GB', tone: 'bad' },
          { label: 'CLUSTER UTIL', value: '2%', tone: 'bad', note: '63 nodes idle!' },
          { label: 'COST / RUN', value: '2× higher', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'shuf', label: 'Shuffle Exchange', sublabel: 'Still 1 hot key', shape: 'diamond', tone: 'amber', x: 175, y: 245, w: 140, h: 32 },
            { id: 'idle', label: '63 Idle Nodes', sublabel: 'Waiting…', shape: 'stack', tone: 'neutral', x: 515, y: 145, w: 155, h: 28, badge: '0% CPU · 2× $', badgeTone: 'amber', dimmed: true },
            { id: 'bad', label: 'Task 200', sublabel: 'Still 1 core!', shape: 'block', tone: 'coral', x: 515, y: 310, w: 162, h: 38, badge: 'STILL 47 MIN', badgeTone: 'coral', pulse: true },
            { id: 'disk', label: 'Local Disk', sublabel: '86 GB spill', shape: 'cylinder', tone: 'coral', x: 765, y: 310, w: 118, h: 32 },
          ],
          edges: [
            { id: 'e1', from: 'shuf', to: 'idle', color: 'amber', dashed: true, packets: 1 },
            { id: 'e2', from: 'shuf', to: 'bad', color: 'red', label: '78% rows', packets: 4, speed: 'fast' },
            { id: 'e3', from: 'bad', to: 'disk', color: 'red', packets: 3, speed: 'fast' },
          ],
        },
      },
      {
        id: 'B',
        label: 'Filter/handle NULL keys separately & enable AQE skew splitting (or salt the key)',
        isCorrect: true,
        diagnosisTitle: 'Skew eliminated — job finishes in 38 seconds with zero spill',
        diagnosisBody:
          'Separating the NULL key (or salting hot keys and enabling AQE skew handling) splits that giant partition across all executors. Memory fits comfortably in RAM, disk spill drops to 0 B, and cluster utilization jumps from 4% to 92%.',
        resultKpis: [
          { label: 'JOB TIME', value: '38 s', tone: 'good', note: '74× faster!' },
          { label: 'SPILL TO DISK', value: '0 B', tone: 'good' },
          { label: 'CLUSTER UTIL', value: '92%', tone: 'good', note: 'Balanced' },
          { label: 'STATUS', value: '200 / 200', tone: 'good', note: 'Healthy' },
        ],
        codeFix: {
          language: 'python',
          title: 'Isolate NULL skew & keep AQE skew optimization on',
          snippet: `spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")

valid = orders.filter(F.col("tenant_id").isNotNull())
null_agg = orders.filter(F.col("tenant_id").isNull()).agg(F.sum("amount_usd"))`,
        },
        resultDiagram: {
          boundaries: [
            { id: 'b-ok', label: 'Balanced Parallel Execution', x: 55, y: 78, w: 790, h: 315, tone: 'sage' },
          ],
          nodes: [
            { id: 'sp', label: 'Split / Salt', sublabel: 'Hot key broken up', shape: 'diamond', tone: 'sage', x: 175, y: 245, w: 140, h: 34, badge: 'BALANCED', badgeTone: 'sage' },
            { id: 'p1', label: 'Tasks 0–66', sublabel: '2.1 GB each', shape: 'block', tone: 'sage', x: 485, y: 145, w: 142, h: 26 },
            { id: 'p2', label: 'Tasks 67–133', sublabel: '2.1 GB each', shape: 'block', tone: 'sage', x: 485, y: 245, w: 142, h: 26 },
            { id: 'p3', label: 'Tasks 134–199', sublabel: '2.1 GB each', shape: 'block', tone: 'sage', x: 485, y: 345, w: 142, h: 26 },
            { id: 'out', label: 'Delta Output', sublabel: '38 s · 0 spill', shape: 'cylinder', tone: 'sage', x: 755, y: 245, w: 132, h: 34, badge: '74× FASTER', badgeTone: 'sage' },
          ],
          edges: [
            { id: 'e1', from: 'sp', to: 'p1', color: 'green', packets: 2 },
            { id: 'e2', from: 'sp', to: 'p2', color: 'green', packets: 2 },
            { id: 'e3', from: 'sp', to: 'p3', color: 'green', packets: 2 },
            { id: 'o1', from: 'p1', to: 'out', color: 'green', packets: 2 },
            { id: 'o2', from: 'p2', to: 'out', color: 'green', packets: 2 },
            { id: 'o3', from: 'p3', to: 'out', color: 'green', packets: 2 },
          ],
        },
      },
      {
        id: 'C',
        label: 'Call df.repartition(400) on tenant_id before groupBy',
        isCorrect: false,
        diagnosisTitle: 'Extra shuffle overhead—same hot key still lands in 1 partition',
        diagnosisBody:
          'Hash partitioning maps identical keys (tenant_id = NULL) to the exact same bucket regardless of whether you use 200 or 400 partitions. You just paid for an extra full shuffle while keeping Task 400 equally overloaded.',
        resultKpis: [
          { label: 'JOB TIME', value: '54 min', tone: 'bad', note: 'Worse! +7 min' },
          { label: 'SPILL TO DISK', value: '86 GB', tone: 'bad' },
          { label: 'SHUFFLE WRITE', value: '2× higher', tone: 'bad' },
          { label: 'CLUSTER UTIL', value: '3%', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'rep', label: 'repartition(400)', sublabel: 'Extra shuffle!', shape: 'block', tone: 'amber', x: 185, y: 245, w: 148, h: 32, badge: 'WASTED SHUFFLE', badgeTone: 'amber' },
            { id: 'bad', label: 'Partition 400', sublabel: 'All NULLs still here', shape: 'block', tone: 'coral', x: 525, y: 245, w: 162, h: 36, badge: 'STILL SKEWED', badgeTone: 'coral', pulse: true },
            { id: 'disk', label: 'Local Disk', sublabel: '86 GB spill', shape: 'cylinder', tone: 'coral', x: 765, y: 245, w: 118, h: 32 },
          ],
          edges: [
            { id: 'e1', from: 'rep', to: 'bad', color: 'red', packets: 4, speed: 'fast' },
            { id: 'e2', from: 'bad', to: 'disk', color: 'red', packets: 3 },
          ],
        },
      },
      {
        id: 'D',
        label: 'Cache the DataFrame with df.cache() before aggregating',
        isCorrect: false,
        diagnosisTitle: 'Caches the unaggregated input—even less RAM left for Task 200',
        diagnosisBody:
          'Caching only helps when you reuse a DataFrame multiple times. Here it steals executor heap memory away from shuffle buffers, making Task 200 spill more aggressively.',
        resultKpis: [
          { label: 'TASK 200 TIME', value: '58 min', tone: 'bad', note: 'Heap starved' },
          { label: 'SPILL TO DISK', value: '124 GB', tone: 'bad', note: 'Worse spill' },
          { label: 'CLUSTER UTIL', value: '3%', tone: 'bad' },
          { label: 'STATUS', value: 'OOM risk', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'c', label: 'RAM Cache', sublabel: 'Eats heap space', shape: 'block', tone: 'amber', x: 205, y: 245, w: 145, h: 32, badge: 'MEM PRESSURE', badgeTone: 'coral' },
            { id: 'bad', label: 'Task 200', sublabel: 'Less RAM left!', shape: 'block', tone: 'coral', x: 525, y: 245, w: 162, h: 38, badge: 'SPILL 124 GB', badgeTone: 'coral', pulse: true },
            { id: 'disk', label: 'Local Disk', sublabel: 'Thrashing', shape: 'cylinder', tone: 'coral', x: 765, y: 245, w: 118, h: 32 },
          ],
          edges: [
            { id: 'e1', from: 'c', to: 'bad', color: 'red', packets: 3, speed: 'fast' },
            { id: 'e2', from: 'bad', to: 'disk', color: 'red', packets: 4, speed: 'fast' },
          ],
        },
      },
    ],
  },
  {
    id: 'inc-tiny-files',
    category: 'incident',
    title: 'The 10 Million Tiny Files',
    topic: 'OPTIMIZE + Auto-Compaction + Liquid Clustering',
    difficulty: 'Beginner',
    duration: '3 min',
    examTag: 'Databricks Associate',
    isInteractive: true,
    incidentPrompt:
      'A streaming job writes every 5 seconds into a Delta table for 6 months with no maintenance job. Simple SELECT COUNT(*) now takes **11 minutes** because the table contains **10,000,000 tiny 25 KB Parquet files**. What fixes it properly?',
    hint: 'Compacting files fixes reads today—and combining auto-compaction with Liquid Clustering keeps future streaming writes healthy automatically.',
    initialKpis: [
      { label: 'FILE COUNT', value: '10,000,000', tone: 'bad', note: 'Avg: 25 KB' },
      { label: 'COUNT(*) TIME', value: '11.4 min', tone: 'bad' },
      { label: 'PLANNING TIME', value: '4.2 min', tone: 'bad', note: 'Huge _delta_log' },
      { label: 'AVG FILE SIZE', value: '25 KB', tone: 'bad', note: 'Ideal: 128MB–1GB' },
    ],
    initialDiagram: {
      nodes: [
        { id: 'str', label: '5s Micro-Batch', sublabel: 'Tiny writes', shape: 'hexagon', tone: 'amber', x: 155, y: 245, w: 142, h: 34, badge: 'NO COMPACT', badgeTone: 'amber' },
        { id: 'fs', label: '10M Tiny Files', sublabel: '25 KB Parquet each', shape: 'stack', tone: 'coral', x: 465, y: 245, w: 162, h: 40, badge: '10,000,000 FILES', badgeTone: 'coral', pulse: true },
        { id: 'bi', label: 'BI Dashboard', sublabel: '11.4 min wait', shape: 'block', tone: 'coral', x: 765, y: 245, w: 138, h: 32 },
      ],
      edges: [
        { id: 'e1', from: 'str', to: 'fs', color: 'amber', packets: 3, speed: 'fast' },
        { id: 'e2', from: 'fs', to: 'bi', color: 'red', label: '10M HTTP GETs', packets: 4, speed: 'fast' },
      ],
    },
    options: [
      {
        id: 'A',
        label: 'Run OPTIMIZE + enable auto-compaction & Liquid Clustering (then VACUUM after 7 days)',
        isCorrect: true,
        diagnosisTitle: 'Compacted to ~248 healthy 1 GB files — queries drop to 2.4 seconds',
        diagnosisBody:
          'OPTIMIZE bin-packs millions of tiny files into healthy 128 MB–1 GB Parquet files. Enabling auto-compaction and Liquid Clustering (CLUSTER BY) keeps future streaming writes compact incrementally, and VACUUM safely reclaims unreferenced tiny files after 168 hours.',
        resultKpis: [
          { label: 'FILE COUNT', value: '248', tone: 'good', note: '-99.997%' },
          { label: 'COUNT(*) TIME', value: '2.4 s', tone: 'good', note: '285× faster' },
          { label: 'PLANNING TIME', value: '18 ms', tone: 'good' },
          { label: 'AVG FILE SIZE', value: '1.0 GB', tone: 'good', note: 'Sweet spot' },
        ],
        codeFix: {
          language: 'sql',
          title: 'Compact files, enable auto-compaction & Liquid Clustering',
          snippet: `ALTER TABLE telemetry.silver.events CLUSTER BY (event_date, device_id);
OPTIMIZE telemetry.silver.events;
ALTER TABLE telemetry.silver.events SET TBLPROPERTIES (
  'delta.autoOptimize.optimizeWrite' = 'true',
  'delta.autoOptimize.autoCompact' = 'true'
);
VACUUM telemetry.silver.events RETAIN 168 HOURS;`,
        },
        resultDiagram: {
          nodes: [
            { id: 'opt', label: 'OPTIMIZE + LC', sublabel: 'Bin-pack + Hilbert', shape: 'hexagon', tone: 'sky', x: 165, y: 245, w: 145, h: 34 },
            { id: 'fs', label: '248 Parquet Files', sublabel: '~1 GB each', shape: 'grid', tone: 'sage', x: 465, y: 245, w: 162, h: 36, badge: 'HEALTHY ✓', badgeTone: 'sage' },
            { id: 'bi', label: 'BI Dashboard', sublabel: '2.4 s instant', shape: 'cylinder', tone: 'sage', x: 765, y: 245, w: 138, h: 34, badge: '285× FASTER', badgeTone: 'sage' },
          ],
          edges: [
            { id: 'e1', from: 'opt', to: 'fs', color: 'blue', packets: 2 },
            { id: 'e2', from: 'fs', to: 'bi', color: 'green', label: '248 reads', packets: 3 },
          ],
        },
      },
      {
        id: 'B',
        label: 'Run VACUUM table RETAIN 0 HOURS immediately',
        isCorrect: false,
        diagnosisTitle: 'Dangerous—and does NOT compact active small files!',
        diagnosisBody:
          'VACUUM only deletes unreferenced old files. All 10M tiny files are part of the live version, so VACUUM deletes nothing—while risking FileNotFoundException for active readers.',
        resultKpis: [
          { label: 'FILE COUNT', value: '10,000,000', tone: 'bad', note: 'Unchanged!' },
          { label: 'COUNT(*) TIME', value: '11.4 min', tone: 'bad' },
          { label: 'TIME TRAVEL', value: 'Destroyed', tone: 'bad' },
          { label: 'READER RISK', value: 'High', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'vac', label: 'VACUUM 0h', sublabel: 'Skips live files', shape: 'block', tone: 'amber', x: 185, y: 245, w: 140, h: 32 },
            { id: 'fs', label: '10M Tiny Files', sublabel: 'Still live!', shape: 'stack', tone: 'coral', x: 515, y: 245, w: 162, h: 38, badge: 'UNCHANGED', badgeTone: 'coral', pulse: true },
            { id: 'err', label: 'Active Readers', sublabel: 'History lost', shape: 'block', tone: 'coral', x: 765, y: 245, w: 130, h: 32 },
          ],
          edges: [
            { id: 'e1', from: 'vac', to: 'fs', color: 'amber', dashed: true, packets: 1 },
            { id: 'e2', from: 'fs', to: 'err', color: 'red', packets: 3 },
          ],
        },
      },
      {
        id: 'C',
        label: 'Add PARTITIONED BY (event_hour) to split files into more folders',
        isCorrect: false,
        diagnosisTitle: 'Makes the small-file problem dramatically worse',
        diagnosisBody:
          'Adding hourly partitions multiplies folders by 24× per day. Every 5-second micro-batch still emits tiny files—now scattered across thousands of folders.',
        resultKpis: [
          { label: 'FILE COUNT', value: '18,000,000', tone: 'bad', note: 'Even worse' },
          { label: 'LIST OVERHEAD', value: '9.5 min', tone: 'bad' },
          { label: 'AVG FILE SIZE', value: '12 KB', tone: 'bad' },
          { label: 'STATUS', value: 'Degraded', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'p', label: 'Hourly Folders', sublabel: '4,380 partitions', shape: 'stack', tone: 'coral', x: 465, y: 245, w: 168, h: 40, badge: '18M FILES', badgeTone: 'coral', pulse: true },
            { id: 'bi', label: 'BI Dashboard', sublabel: 'Timed out', shape: 'block', tone: 'coral', x: 765, y: 245, w: 135, h: 32 },
          ],
          edges: [
            { id: 'e1', from: 'p', to: 'bi', color: 'red', packets: 4, speed: 'fast' },
          ],
        },
      },
      {
        id: 'D',
        label: 'Switch the storage engine from Photon to classic JVM Spark',
        isCorrect: false,
        diagnosisTitle: 'Same S3 metadata and HTTP GET bottleneck',
        diagnosisBody:
          'Spending 4 minutes opening 10 million tiny file headers over HTTP is a file-layout problem, not a CPU engine problem.',
        resultKpis: [
          { label: 'FILE COUNT', value: '10,000,000', tone: 'bad' },
          { label: 'COUNT(*) TIME', value: '14.8 min', tone: 'bad', note: 'Slower' },
          { label: 'PLANNING TIME', value: '4.2 min', tone: 'bad' },
          { label: 'AVG FILE SIZE', value: '25 KB', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'fs', label: '10M Tiny Files', sublabel: 'Root cause intact', shape: 'stack', tone: 'coral', x: 345, y: 245, w: 160, h: 38, badge: 'I/O BOUND', badgeTone: 'coral', pulse: true },
            { id: 'jvm', label: 'Classic Spark', sublabel: 'Still waits on S3', shape: 'hexagon', tone: 'amber', x: 675, y: 245, w: 145, h: 34 },
          ],
          edges: [
            { id: 'e1', from: 'fs', to: 'jvm', color: 'red', packets: 3 },
          ],
        },
      },
    ],
  },
  {
    id: 'inc-occ',
    category: 'incident',
    title: 'The Concurrent Write Conflict',
    topic: 'Row-Level Concurrency & Partition Isolation',
    difficulty: 'Intermediate',
    duration: '4 min',
    examTag: 'Databricks Pro',
    isInteractive: true,
    incidentPrompt:
      'Two hourly jobs run MERGE INTO orders at the exact same minute—Job A updates **US** rows, Job B updates **EU** rows. Both crash with **ConcurrentAppendException** because Delta OCC sees overlapping file metadata. How do you make both succeed concurrently?',
    hint: 'Delta checks conflicts at the file level unless you enable Row-Level Concurrency (with Deletion Vectors) and/or isolate disjoint regions inside the ON predicate.',
    initialKpis: [
      { label: 'OCC CONFLICTS', value: '14 / day', tone: 'bad', note: 'Aborted merges' },
      { label: 'RETRY WASTE', value: '3.2 hrs/day', tone: 'bad' },
      { label: 'CONFLICT SCOPE', value: 'File-level', tone: 'warn', note: 'Both touch same file' },
      { label: 'DELETION VECTORS', value: 'OFF', tone: 'warn' },
    ],
    initialDiagram: {
      nodes: [
        { id: 'us', label: 'US Merge Job', sublabel: 'Updates US rows', shape: 'hexagon', tone: 'sky', x: 175, y: 160, w: 145, h: 32, badge: 'READ v40', badgeTone: 'sky' },
        { id: 'eu', label: 'EU Merge Job', sublabel: 'Updates EU rows', shape: 'hexagon', tone: 'amber', x: 175, y: 325, w: 145, h: 32, badge: 'READ v40', badgeTone: 'amber' },
        { id: 'occ', label: 'OCC Commit', sublabel: 'Same Parquet file!', shape: 'diamond', tone: 'coral', x: 485, y: 245, w: 150, h: 36, badge: 'CONFLICT!', badgeTone: 'coral', pulse: true },
        { id: 'err', label: 'Job Aborted', sublabel: 'ConcurrentAppendEx', shape: 'cylinder', tone: 'coral', x: 775, y: 245, w: 145, h: 34 },
      ],
      edges: [
        { id: 'e1', from: 'us', to: 'occ', color: 'blue', label: 'Touch file_7', packets: 2 },
        { id: 'e2', from: 'eu', to: 'occ', color: 'amber', label: 'Touch file_7', packets: 2 },
        { id: 'e3', from: 'occ', to: 'err', color: 'red', label: 'Abort v41', packets: 3, speed: 'fast' },
      ],
    },
    options: [
      {
        id: 'A',
        label: 'Set isolationLevel to Serializable for stricter locking',
        isCorrect: false,
        diagnosisTitle: 'Even MORE write conflicts—opposite direction!',
        diagnosisBody:
          'Serializable is the strictest Delta isolation level and detects even phantom read overlaps. Concurrent US + EU merges will collide more frequently than under default WriteSerializable.',
        resultKpis: [
          { label: 'OCC CONFLICTS', value: '29 / day', tone: 'bad', note: '2× worse!' },
          { label: 'RETRY WASTE', value: '6.8 hrs/day', tone: 'bad' },
          { label: 'CONFLICT SCOPE', value: 'Strict Serial', tone: 'bad' },
          { label: 'STATUS', value: 'Throttled', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'us', label: 'US Merge', shape: 'hexagon', tone: 'coral', x: 185, y: 165, w: 140, h: 30 },
            { id: 'eu', label: 'EU Merge', shape: 'hexagon', tone: 'coral', x: 185, y: 315, w: 140, h: 30 },
            { id: 'ser', label: 'Serializable', sublabel: 'Stricter lock check', shape: 'diamond', tone: 'coral', x: 525, y: 245, w: 158, h: 38, badge: '29 CONFLICTS/DAY', badgeTone: 'coral', pulse: true },
            { id: 'ab', label: 'Both Retry', shape: 'block', tone: 'coral', x: 775, y: 245, w: 125, h: 30 },
          ],
          edges: [
            { id: 'e1', from: 'us', to: 'ser', color: 'red', packets: 3 },
            { id: 'e2', from: 'eu', to: 'ser', color: 'red', packets: 3 },
            { id: 'e3', from: 'ser', to: 'ab', color: 'red', packets: 3, speed: 'fast' },
          ],
        },
      },
      {
        id: 'B',
        label: 'Enable Deletion Vectors / Row-Level Concurrency & scope MERGE ON clause with region predicate',
        isCorrect: true,
        diagnosisTitle: 'Disjoint row edits commit cleanly — 0 conflicts per day',
        diagnosisBody:
          'Enabling Deletion Vectors unlocks Delta **Row-Level Concurrency** (no file-rewrite collisions for disjoint rows), and adding AND t.region = "US" / "EU" in the MERGE ON clause scopes OCC checks strictly to each region’s rows. Both jobs succeed in parallel!',
        resultKpis: [
          { label: 'OCC CONFLICTS', value: '0 / day', tone: 'good', note: 'Disjoint commits!' },
          { label: 'RETRY WASTE', value: '0 min', tone: 'good' },
          { label: 'CONCURRENCY', value: 'Row-level ✓', tone: 'good', note: 'DVs enabled' },
          { label: 'COMMIT SPEED', value: 'v41 → v42', tone: 'good' },
        ],
        codeFix: {
          language: 'sql',
          title: 'Enable Deletion Vectors & isolate region in ON clause',
          snippet: `ALTER TABLE commerce.silver.orders
SET TBLPROPERTIES ('delta.enableDeletionVectors' = 'true');

-- Inside US Job:
MERGE INTO commerce.silver.orders t USING us_updates s
ON t.order_id = s.order_id AND t.region = 'US'
WHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT *;`,
        },
        resultDiagram: {
          boundaries: [
            { id: 'b-ok', label: 'Row-Level Concurrency Active', x: 55, y: 76, w: 790, h: 320, tone: 'sage' },
          ],
          nodes: [
            { id: 'us', label: 'US Merge Job', sublabel: 'region="US"', shape: 'hexagon', tone: 'sky', x: 175, y: 165, w: 145, h: 32, badge: 'BITMAP US', badgeTone: 'sage' },
            { id: 'eu', label: 'EU Merge Job', sublabel: 'region="EU"', shape: 'hexagon', tone: 'sky', x: 175, y: 315, w: 145, h: 32, badge: 'BITMAP EU', badgeTone: 'sage' },
            { id: 'rlc', label: 'Row-Level OCC', sublabel: 'Disjoint rows ✓', shape: 'diamond', tone: 'sage', x: 475, y: 245, w: 152, h: 36, badge: 'NO OVERLAP', badgeTone: 'sage' },
            { id: 'v41', label: '000041.json', sublabel: 'US committed', shape: 'block', tone: 'sage', x: 755, y: 165, w: 138, h: 28 },
            { id: 'v42', label: '000042.json', sublabel: 'EU committed', shape: 'block', tone: 'sage', x: 755, y: 315, w: 138, h: 28 },
          ],
          edges: [
            { id: 'e1', from: 'us', to: 'rlc', color: 'green', packets: 2 },
            { id: 'e2', from: 'eu', to: 'rlc', color: 'green', packets: 2 },
            { id: 'e3', from: 'rlc', to: 'v41', color: 'green', packets: 2 },
            { id: 'e4', from: 'rlc', to: 'v42', color: 'green', packets: 2 },
          ],
        },
      },
      {
        id: 'C',
        label: 'Disable _delta_log checking so both writers overwrite freely',
        isCorrect: false,
        diagnosisTitle: 'Silent data loss—disabling ACID breaks Delta Lake',
        diagnosisBody:
          'Delta intentionally forbids turning off OCC conflict checks because one writer would silently erase the other writer’s committed updates.',
        resultKpis: [
          { label: 'DATA INTEGRITY', value: 'BROKEN', tone: 'bad', note: 'Lost updates!' },
          { label: 'ACID SUPPORT', value: 'Voided', tone: 'bad' },
          { label: 'EU ROWS LOST', value: '14,200/hr', tone: 'bad' },
          { label: 'STATUS', value: 'Unsafe', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'us', label: 'US Overwrite', shape: 'block', tone: 'amber', x: 205, y: 245, w: 145, h: 32 },
            { id: 'bad', label: 'Corrupt Table', sublabel: 'EU rows erased!', shape: 'cylinder', tone: 'coral', x: 615, y: 245, w: 162, h: 38, badge: 'SILENT LOSS', badgeTone: 'coral', pulse: true },
          ],
          edges: [
            { id: 'e1', from: 'us', to: 'bad', color: 'red', label: 'Clobbers EU', packets: 4, speed: 'fast' },
          ],
        },
      },
      {
        id: 'D',
        label: 'Increase executor RAM from 32 GB to 128 GB',
        isCorrect: false,
        diagnosisTitle: 'Memory size has zero effect on OCC metadata conflicts',
        diagnosisBody:
          'ConcurrentAppendException happens on the driver at metadata commit time inside _delta_log, not inside executor RAM.',
        resultKpis: [
          { label: 'OCC CONFLICTS', value: '14 / day', tone: 'bad', note: 'Unchanged' },
          { label: 'CLOUD COST', value: '4× higher', tone: 'bad' },
          { label: 'RETRY WASTE', value: '3.2 hrs/day', tone: 'bad' },
          { label: 'STATUS', value: 'Still failing', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'ram', label: '128 GB Workers', sublabel: '4× more expensive', shape: 'stack', tone: 'amber', x: 215, y: 245, w: 150, h: 34 },
            { id: 'occ', label: 'Same OCC Fail', sublabel: 'Driver log clash', shape: 'diamond', tone: 'coral', x: 625, y: 245, w: 155, h: 36, badge: 'UNCHANGED', badgeTone: 'coral', pulse: true },
          ],
          edges: [
            { id: 'e1', from: 'ram', to: 'occ', color: 'red', packets: 3 },
          ],
        },
      },
    ],
  },
  {
    id: 'inc-state-oom',
    category: 'incident',
    title: 'The Streaming State OOM',
    topic: 'Watermarks & RocksDB State Store',
    difficulty: 'Intermediate',
    duration: '4 min',
    examTag: 'Databricks Pro',
    isInteractive: true,
    incidentPrompt:
      'A continuous stream-stream join (impressions ⋈ clicks) runs smoothly for 4 days, then **every executor crashes with OutOfMemory** simultaneously. Memory climbs +24 GB/day forever because Spark never forgets old unmatched events. What fixes it?',
    hint: 'Stateful stream-stream joins need BOTH a watermark on each input stream and a join time-range condition, plus RocksDB off-heap state storage for scale.',
    initialKpis: [
      { label: 'STATE GROWTH', value: '+24 GB/day', tone: 'bad', note: 'Unbounded!' },
      { label: 'JVM HEAP USED', value: '98%', tone: 'bad', note: 'GC thrashing' },
      { label: 'CRASH CYCLE', value: 'Every 96 hrs', tone: 'bad' },
      { label: 'STATE STORE', value: 'HDFS Heap', tone: 'warn' },
    ],
    initialDiagram: {
      nodes: [
        { id: 's1', label: 'Impressions', sublabel: 'No watermark!', shape: 'block', tone: 'sky', x: 155, y: 165, w: 138, h: 30 },
        { id: 's2', label: 'Clicks', sublabel: 'No watermark!', shape: 'block', tone: 'amber', x: 155, y: 320, w: 138, h: 30 },
        { id: 'st', label: 'In-RAM State', sublabel: 'Never evicts!', shape: 'cylinder', tone: 'coral', x: 515, y: 245, w: 165, h: 42, badge: 'OOM @ 96 GB', badgeTone: 'coral', pulse: true },
        { id: 'x', label: 'Cluster Crash', sublabel: 'OutOfMemoryError', shape: 'block', tone: 'coral', x: 785, y: 245, w: 132, h: 32 },
      ],
      edges: [
        { id: 'e1', from: 's1', to: 'st', color: 'red', label: 'Retained forever', packets: 3 },
        { id: 'e2', from: 's2', to: 'st', color: 'red', label: 'Retained forever', packets: 3 },
        { id: 'e3', from: 'st', to: 'x', color: 'red', packets: 4, speed: 'fast' },
      ],
    },
    options: [
      {
        id: 'A',
        label: 'Add watermarks + time-range join condition AND switch state store to RocksDB',
        isCorrect: true,
        diagnosisTitle: 'State flattens at 3.2 GB — runs indefinitely with zero OOMs',
        diagnosisBody:
          'Adding .withWatermark() to **both** streams plus a time-range bound (click_ts BETWEEN imp_ts AND imp_ts + INTERVAL 1 HOUR) allows Spark to evict expired impressions cleanly. **RocksDB** keeps active state off the JVM heap on fast local NVMe.',
        resultKpis: [
          { label: 'STATE MEMORY', value: '3.2 GB flat', tone: 'good', note: 'Bounded forever!' },
          { label: 'JVM HEAP USED', value: '34%', tone: 'good', note: 'Off-heap RocksDB' },
          { label: 'UPTIME', value: 'Continuous ✓', tone: 'good' },
          { label: 'STATE STORE', value: 'RocksDB', tone: 'good' },
        ],
        codeFix: {
          language: 'python',
          title: 'Bound stream-stream join state + enable RocksDB',
          snippet: `spark.conf.set(
  "spark.sql.streaming.stateStore.providerClass",
  "com.databricks.sql.streaming.state.RocksDBStateStoreProvider"
)
imp_w = impressions.withWatermark("imp_ts", "30 minutes")
clk_w = clicks.withWatermark("click_ts", "30 minutes")
joined = imp_w.join(
  clk_w,
  expr("ad_id = c_ad_id AND click_ts >= imp_ts AND click_ts <= imp_ts + interval 1 hour")
)`,
        },
        resultDiagram: {
          boundaries: [
            { id: 'b-st', label: 'Bounded RocksDB Window', x: 350, y: 76, w: 485, h: 320, tone: 'sage' },
          ],
          nodes: [
            { id: 's1', label: 'Impressions', sublabel: 'Watermark 30m', shape: 'block', tone: 'sky', x: 155, y: 165, w: 142, h: 30, badge: 'BOUNDED', badgeTone: 'sage' },
            { id: 's2', label: 'Clicks', sublabel: 'Watermark 30m', shape: 'block', tone: 'sky', x: 155, y: 320, w: 142, h: 30, badge: 'BOUNDED', badgeTone: 'sage' },
            { id: 'rdb', label: 'RocksDB Store', sublabel: '3.2 GB off-heap', shape: 'cylinder', tone: 'sage', x: 495, y: 245, w: 158, h: 38, badge: 'EVICTS > 1 HR', badgeTone: 'sage' },
            { id: 'out', label: 'Silver Attrib.', sublabel: 'Zero OOMs ✓', shape: 'cylinder', tone: 'sage', x: 755, y: 245, w: 132, h: 34 },
          ],
          edges: [
            { id: 'e1', from: 's1', to: 'rdb', color: 'green', packets: 2 },
            { id: 'e2', from: 's2', to: 'rdb', color: 'green', packets: 2 },
            { id: 'e3', from: 'rdb', to: 'out', color: 'green', packets: 3 },
          ],
        },
      },
      {
        id: 'B',
        label: 'Double executor RAM to 256 GB without changing the query',
        isCorrect: false,
        diagnosisTitle: 'Delays the crash from day 4 to day 8—still leaks forever',
        diagnosisBody:
          'An unbounded stream-stream join without watermarks grows monotonically toward infinity. More RAM only postpones the exact same OutOfMemory outage while doubling your cloud bill.',
        resultKpis: [
          { label: 'STATE GROWTH', value: '+24 GB/day', tone: 'bad', note: 'Still leaking' },
          { label: 'CRASH CYCLE', value: 'Every 8 days', tone: 'bad' },
          { label: 'CLOUD COST', value: '2× higher', tone: 'bad' },
          { label: 'STATUS', value: 'Ticking bomb', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'r', label: '256 GB Heap', sublabel: 'Still fills up!', shape: 'cylinder', tone: 'coral', x: 465, y: 245, w: 165, h: 42, badge: 'CRASHES DAY 8', badgeTone: 'coral', pulse: true },
          ],
          edges: [],
        },
      },
      {
        id: 'C',
        label: 'Schedule a weekly cluster restart to wipe the checkpoint directory',
        isCorrect: false,
        diagnosisTitle: 'Wiping checkpoints causes massive data loss & duplicates',
        diagnosisBody:
          'Deleting the checkpoint erases source offsets AND in-flight join windows—losing unmatched clicks and reprocessing old events blindly.',
        resultKpis: [
          { label: 'DATA LOSS', value: 'Severe', tone: 'bad', note: 'Checkpoint wiped' },
          { label: 'DUPLICATES', value: 'Millions', tone: 'bad' },
          { label: 'EXACTLY-ONCE', value: 'Broken', tone: 'bad' },
          { label: 'STATUS', value: 'Unsafe hack', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'chk', label: 'Wiped Checkpoint', sublabel: 'Offsets lost!', shape: 'block', tone: 'coral', x: 465, y: 245, w: 165, h: 36, badge: 'DATA CORRUPTION', badgeTone: 'coral', pulse: true },
          ],
          edges: [],
        },
      },
      {
        id: 'D',
        label: 'Reduce spark.sql.shuffle.partitions from 200 to 10',
        isCorrect: false,
        diagnosisTitle: 'Cramming all state onto 10 executors crashes 20× faster',
        diagnosisBody:
          'Fewer shuffle partitions means each executor holds 20× more state per slot, triggering instant heap exhaustion.',
        resultKpis: [
          { label: 'CRASH CYCLE', value: '4.5 hours', tone: 'bad', note: 'Much faster OOM' },
          { label: 'JVM HEAP USED', value: '99%', tone: 'bad' },
          { label: 'STATE / TASK', value: '20× larger', tone: 'bad' },
          { label: 'STATUS', value: 'Crashed', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'p', label: '10 Giant Tasks', sublabel: 'Instant OOM', shape: 'stack', tone: 'coral', x: 465, y: 245, w: 165, h: 40, badge: 'CRASH IN 4.5H', badgeTone: 'coral', pulse: true },
          ],
          edges: [],
        },
      },
    ],
  },
  {
    id: 'inc-weekend-cluster',
    category: 'incident',
    title: 'The $40k Weekend Cluster',
    topic: 'Auto-Termination + Job Clusters + Serverless SQL',
    difficulty: 'Beginner',
    duration: '3 min',
    examTag: 'Databricks Associate',
    isInteractive: true,
    incidentPrompt:
      'Your FinOps alert flags **$39,400/month** in Databricks spend. A 16-node **All-Purpose cluster** with auto-termination disabled runs 24/7 just to serve a 15-minute hourly ETL job and occasional Friday BI queries. What is the right fix?',
    hint: 'Separate interactive BI SQL from scheduled ETL—never pay All-Purpose DBU rates to sit idle overnight and on weekends.',
    initialKpis: [
      { label: 'MONTHLY SPEND', value: '$39,400', tone: 'bad', note: 'Runaway idle!' },
      { label: 'CLUSTER UTIL', value: '6%', tone: 'bad', note: '94% idle nights' },
      { label: 'AUTO-TERMINATE', value: 'OFF', tone: 'bad' },
      { label: 'COMPUTE TYPE', value: 'All-Purpose', tone: 'warn', note: 'Highest DBU rate' },
    ],
    initialDiagram: {
      nodes: [
        { id: 'etl', label: 'Hourly ETL', sublabel: '15 min / hr', shape: 'block', tone: 'sky', x: 155, y: 170, w: 138, h: 30 },
        { id: 'bi', label: 'BI Queries', sublabel: 'Work hours only', shape: 'block', tone: 'sky', x: 155, y: 315, w: 138, h: 30 },
        { id: 'ap', label: 'All-Purpose 16×', sublabel: '24/7 billed $$$', shape: 'stack', tone: 'coral', x: 525, y: 245, w: 168, h: 42, badge: '$39.4K / MO', badgeTone: 'coral', pulse: true },
        { id: 'w', label: 'Weekend Idle', sublabel: '0% CPU · 100% $', shape: 'block', tone: 'coral', x: 785, y: 245, w: 130, h: 32 },
      ],
      edges: [
        { id: 'e1', from: 'etl', to: 'ap', color: 'amber', packets: 2 },
        { id: 'e2', from: 'bi', to: 'ap', color: 'amber', packets: 1 },
        { id: 'e3', from: 'ap', to: 'w', color: 'red', label: 'Idle burn', packets: 4, speed: 'fast' },
      ],
    },
    options: [
      {
        id: 'A',
        label: 'Move ETL to an ephemeral Job Cluster, move BI to Serverless SQL, and enforce 20-min auto-termination policy',
        isCorrect: true,
        diagnosisTitle: 'Bill drops from $39,400 down to $6,900/mo (-82% savings!)',
        diagnosisBody:
          'Jobs Compute bills at a far lower DBU rate and terminates at $0 right after each run. Serverless SQL wakes up in seconds for BI dashboards and suspends immediately when idle. Cluster Policies stop engineers from disabling auto-termination again.',
        resultKpis: [
          { label: 'MONTHLY SPEND', value: '$6,900', tone: 'good', note: '-82% saved!' },
          { label: 'IDLE SPEND', value: '$0.00', tone: 'good' },
          { label: 'AUTO-TERMINATE', value: 'Policy: 20m', tone: 'good' },
          { label: 'BI STARTUP', value: '~5 s', tone: 'good', note: 'Serverless SQL' },
        ],
        codeFix: {
          language: 'json',
          title: 'Cluster Policy enforcing cost guardrails',
          snippet: `{
  "autotermination_minutes": { "type": "range", "maxValue": 20, "defaultValue": 15 },
  "custom_tags.cost_center": { "type": "allowlist", "values": ["data_eng", "bi", "ml"] }
}`,
        },
        resultDiagram: {
          nodes: [
            { id: 'etl', label: 'Hourly ETL', sublabel: 'Ephemeral Job', shape: 'hexagon', tone: 'sage', x: 225, y: 165, w: 148, h: 32, badge: 'LOW DBU · $0 IDLE', badgeTone: 'sage' },
            { id: 'bi', label: 'BI Queries', sublabel: 'Serverless SQL', shape: 'hexagon', tone: 'sage', x: 225, y: 315, w: 148, h: 32, badge: '5s WAKE · AUTO-OFF', badgeTone: 'sage' },
            { id: 'pol', label: 'Cluster Policy', sublabel: 'Max 20m idle', shape: 'diamond', tone: 'lavender', x: 525, y: 245, w: 148, h: 34 },
            { id: 'ok', label: '$6,900 / mo', sublabel: '-82% savings ✓', shape: 'cylinder', tone: 'sage', x: 775, y: 245, w: 138, h: 36, badge: 'SAVED $32.5K', badgeTone: 'sage' },
          ],
          edges: [
            { id: 'e1', from: 'etl', to: 'pol', color: 'green', packets: 2 },
            { id: 'e2', from: 'bi', to: 'pol', color: 'green', packets: 2 },
            { id: 'e3', from: 'pol', to: 'ok', color: 'green', packets: 3 },
          ],
        },
      },
      {
        id: 'B',
        label: 'Keep the 24/7 All-Purpose cluster running, just downgrade instance types slightly',
        isCorrect: false,
        diagnosisTitle: 'Still paying 94% idle waste at expensive interactive DBU rates',
        diagnosisBody:
          'Slightly smaller nodes running 168 hours a week still burn budget all night and all weekend while slowing down peak ETL runs.',
        resultKpis: [
          { label: 'MONTHLY SPEND', value: '$26,200', tone: 'bad', note: 'Still wasteful' },
          { label: 'IDLE SPEND', value: '94% idle', tone: 'bad' },
          { label: 'ETL RUNTIME', value: '2× slower', tone: 'warn' },
          { label: 'AUTO-TERMINATE', value: 'OFF', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'ap', label: 'Smaller 24/7', sublabel: 'Still idle 94%', shape: 'stack', tone: 'amber', x: 465, y: 245, w: 162, h: 38, badge: '$26.2K WASTE', badgeTone: 'coral', pulse: true },
          ],
          edges: [],
        },
      },
      {
        id: 'C',
        label: 'Send a Slack reminder telling engineers to turn it off manually on Fridays',
        isCorrect: false,
        diagnosisTitle: 'Humans forget—policy beats reminders every time',
        diagnosisBody:
          'Relying on manual shutdowns fails on holidays, sick days, and late Friday deployments. Always enforce auto-termination via Cluster Policies.',
        resultKpis: [
          { label: 'MONTHLY SPEND', value: '$31,500', tone: 'bad', note: 'Still leaks' },
          { label: 'FORGOTTEN RUNS', value: '3/4 weeks', tone: 'bad' },
          { label: 'GUARDRAIL', value: 'None', tone: 'bad' },
          { label: 'STATUS', value: 'Fragile', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'sl', label: 'Slack Reminder', sublabel: 'Ignored Friday 5 PM', shape: 'block', tone: 'amber', x: 245, y: 245, w: 152, h: 30 },
            { id: 'ap', label: 'Still Running!', sublabel: '$$$ all weekend', shape: 'stack', tone: 'coral', x: 645, y: 245, w: 158, h: 36, badge: 'FORGOTTEN', badgeTone: 'coral', pulse: true },
          ],
          edges: [
            { id: 'e1', from: 'sl', to: 'ap', color: 'red', dashed: true, packets: 2 },
          ],
        },
      },
      {
        id: 'D',
        label: 'Turn off Photon acceleration to lower the DBU multiplier',
        isCorrect: false,
        diagnosisTitle: 'Slower runs mean paying longer for 16 idle cloud VMs',
        diagnosisBody:
          'Disabling Photon only shrinks the per-hour DBU rate while making jobs run 2×–4× longer—and does nothing about the 94% idle hours.',
        resultKpis: [
          { label: 'MONTHLY SPEND', value: '$37,800', tone: 'bad', note: 'Barely moved' },
          { label: 'QUERY SPEED', value: '3× slower', tone: 'bad' },
          { label: 'IDLE SPEND', value: '94% idle', tone: 'bad' },
          { label: 'STATUS', value: 'Worse SLA', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'no', label: 'No Photon', sublabel: '3× slower ETL', shape: 'stack', tone: 'coral', x: 465, y: 245, w: 162, h: 38, badge: 'STILL $37.8K', badgeTone: 'coral', pulse: true },
          ],
          edges: [],
        },
      },
    ],
  },
  {
    id: 'inc-schema-drift',
    category: 'incident',
    title: 'The Broken Upstream Schema',
    topic: 'Auto Loader schemaEvolutionMode="rescue" / addNewColumns',
    difficulty: 'Intermediate',
    duration: '3 min',
    examTag: 'Associate & Pro',
    isInteractive: true,
    incidentPrompt:
      'Mobile app v4.2 ships a brand-new JSON field **loyalty_tier** and temporarily sends amount as string "49.99". Your nightly Bronze ingestion **crashes at 2 AM** with UnknownFieldException. How do you make ingestion drift-proof with zero lost data?',
    hint: 'Auto Loader tracks schema state in schemaLocation and can safely capture surprises inside _rescued_data or evolve new columns automatically.',
    initialKpis: [
      { label: 'JOB STATUS', value: 'FAILED 2 AM', tone: 'bad', note: 'UnknownFieldEx' },
      { label: 'SLA BREACH', value: '+3.5 hrs', tone: 'bad' },
      { label: 'EVENTS STUCK', value: '420,000', tone: 'bad', note: 'Unprocessed' },
      { label: 'RESCUE MODE', value: 'OFF (fail)', tone: 'warn' },
    ],
    initialDiagram: {
      nodes: [
        { id: 'mob', label: 'Mobile v4.2', sublabel: '+loyalty_tier col', shape: 'block', tone: 'amber', x: 155, y: 245, w: 145, h: 32, badge: 'SCHEMA DRIFT', badgeTone: 'amber' },
        { id: 'rd', label: 'Strict Reader', sublabel: 'failOnNewColumns', shape: 'hexagon', tone: 'coral', x: 475, y: 245, w: 155, h: 36, badge: 'CRASHED 2 AM', badgeTone: 'coral', pulse: true },
        { id: 'bz', label: 'Bronze Delta', sublabel: 'Stale! 0 new rows', shape: 'cylinder', tone: 'neutral', x: 775, y: 245, w: 138, h: 34, dimmed: true },
      ],
      edges: [
        { id: 'e1', from: 'mob', to: 'rd', color: 'red', label: 'New field', packets: 3, speed: 'fast' },
        { id: 'e2', from: 'rd', to: 'bz', color: 'red', dashed: true, label: 'Blocked', packets: 1 },
      ],
    },
    options: [
      {
        id: 'A',
        label: 'Configure Auto Loader schemaEvolutionMode="rescue" (or "addNewColumns") + schemaLocation',
        isCorrect: true,
        diagnosisTitle: 'Zero crashes — valid columns land & drifted fields are rescued intact',
        diagnosisBody:
          'With schemaEvolutionMode="rescue" (or addNewColumns for expected new fields), Auto Loader never drops a row or crashes at 2 AM. Unexpected types and surprise fields are preserved inside the _rescued_data JSON column for inspection and replay.',
        resultKpis: [
          { label: 'JOB STATUS', value: 'HEALTHY ✓', tone: 'good', note: 'Zero downtime' },
          { label: 'DATA LOST', value: '0 rows', tone: 'good' },
          { label: 'DRIFT CAPTURED', value: '_rescued_data', tone: 'good' },
          { label: 'SLA STATUS', value: 'On time ✓', tone: 'good' },
        ],
        codeFix: {
          language: 'python',
          title: 'Drift-resilient Auto Loader configuration',
          snippet: `df = (spark.readStream
  .format("cloudFiles")
  .option("cloudFiles.format", "json")
  .option("cloudFiles.schemaLocation", "/Volumes/ops/schemas/mobile_events")
  .option("cloudFiles.schemaEvolutionMode", "rescue")
  .load("/Volumes/raw/mobile_events/"))`,
        },
        resultDiagram: {
          nodes: [
            { id: 'mob', label: 'Mobile v4.2', sublabel: '+loyalty_tier', shape: 'block', tone: 'amber', x: 155, y: 245, w: 140, h: 32 },
            { id: 'al', label: 'Auto Loader', sublabel: 'mode="rescue"', shape: 'hexagon', tone: 'sky', x: 445, y: 245, w: 148, h: 36, badge: 'ZERO CRASH', badgeTone: 'sage' },
            { id: 'ok', label: 'Bronze Delta', sublabel: 'Typed valid cols', shape: 'cylinder', tone: 'sage', x: 745, y: 165, w: 145, h: 32, badge: 'ON TIME ✓', badgeTone: 'sage' },
            { id: 'res', label: '_rescued_data', sublabel: 'loyalty_tier JSON', shape: 'block', tone: 'amber', x: 745, y: 325, w: 148, h: 28, badge: 'SAVED SAFELY', badgeTone: 'amber' },
          ],
          edges: [
            { id: 'e1', from: 'mob', to: 'al', color: 'blue', packets: 3 },
            { id: 'e2', from: 'al', to: 'ok', color: 'green', packets: 3 },
            { id: 'e3', from: 'al', to: 'res', color: 'amber', label: 'Drift JSON', packets: 2 },
          ],
        },
      },
      {
        id: 'B',
        label: 'Set mode("DROPMALFORMED") to skip bad files silently',
        isCorrect: false,
        diagnosisTitle: 'Silently destroys 420,000 real customer orders!',
        diagnosisBody:
          'DROPMALFORMED permanently discards rows with unexpected schemas or types—violating Bronze layer immutability and causing unrecoverable revenue loss.',
        resultKpis: [
          { label: 'DATA LOST', value: '420,000 rows', tone: 'bad', note: 'Dropped silently!' },
          { label: 'JOB STATUS', value: 'Fake green', tone: 'warn' },
          { label: 'REPLAYABLE?', value: 'NO ✗', tone: 'bad' },
          { label: 'AUDIT', value: 'Failed', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'drp', label: 'DROPMALFORMED', sublabel: 'Deletes 420K rows', shape: 'diamond', tone: 'coral', x: 465, y: 245, w: 162, h: 36, badge: 'DATA LOST!', badgeTone: 'coral', pulse: true },
          ],
          edges: [],
        },
      },
      {
        id: 'C',
        label: 'Hardcode every single column inside a fixed StructType with PERMISSIVE mode and no rescue column',
        isCorrect: false,
        diagnosisTitle: 'Coerces bad fields to NULL — data disappears silently',
        diagnosisBody:
          'Without _rescued_data, string "49.99" becomes NULL and loyalty_tier is completely ignored and discarded.',
        resultKpis: [
          { label: 'AMOUNT COL', value: '100% NULL', tone: 'bad', note: 'Silent loss' },
          { label: 'NEW FIELD', value: 'Ignored', tone: 'bad' },
          { label: 'RESCUED?', value: 'NO ✗', tone: 'bad' },
          { label: 'STATUS', value: 'Corrupt Silver', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'nl', label: 'amount = NULL', sublabel: 'Silent corruption', shape: 'cylinder', tone: 'coral', x: 465, y: 245, w: 165, h: 36, badge: 'NULL OUTAGE', badgeTone: 'coral', pulse: true },
          ],
          edges: [],
        },
      },
      {
        id: 'D',
        label: 'Disable schema inference and retry the job 5 times',
        isCorrect: false,
        diagnosisTitle: 'Deterministic schema mismatch fails all 5 retries identically',
        diagnosisBody:
          'Retries only fix transient network blips. A changed JSON payload will crash identically on attempt 5 while wasting retry compute.',
        resultKpis: [
          { label: 'JOB STATUS', value: 'FAILED ×5', tone: 'bad' },
          { label: 'RETRY WASTE', value: '42 min', tone: 'bad' },
          { label: 'SLA BREACH', value: '+4.2 hrs', tone: 'bad' },
          { label: 'STATUS', value: 'Unresolved', tone: 'bad' },
        ],
        resultDiagram: {
          nodes: [
            { id: 'rt', label: 'Retry 1 → 5', sublabel: 'Same crash ×5', shape: 'hexagon', tone: 'coral', x: 465, y: 245, w: 162, h: 36, badge: 'FAIL ×5', badgeTone: 'coral', pulse: true },
          ],
          edges: [],
        },
      },
    ],
  },
];
