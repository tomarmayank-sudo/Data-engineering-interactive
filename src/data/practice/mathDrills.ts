import { PracticeDrill } from '../../types/schema';

export const MATH_DRILLS: PracticeDrill[] = [
  {
    id: 'math-delta-files',
    category: 'math',
    title: 'Delta File & Partition Sizing Math',
    topic: 'Target 128 MB–1 GB Parquet Files',
    difficulty: 'Beginner',
    duration: '3 min',
    examTag: 'Associate & Pro',
    isInteractive: true,
    incidentPrompt:
      'Before designing a Delta table layout, estimate how many healthy Parquet files your daily ingestion produces—and check whether Hive partitioning would trigger a small-files trap.',
    hint: 'Aim for ~128 MB to 1 GB per Parquet file. If a partition holds less than 1 GB, prefer Liquid Clustering (CLUSTER BY) instead.',
    initialKpis: [
      { label: 'TARGET FILE', value: '256 MB', tone: 'good' },
      { label: 'MIN / PARTITION', value: '≥ 1 GB', tone: 'default' },
      { label: 'COMPRESSION', value: '4×–8×', tone: 'good' },
      { label: 'DEFAULT LAYOUT', value: 'Liquid Cluster', tone: 'good' },
    ],
    initialDiagram: {
      nodes: [
        { id: 'd', label: 'Daily Raw Data', sublabel: 'Adjust sliders →', shape: 'cylinder', tone: 'sky', x: 200, y: 245, w: 150, h: 36 },
        { id: 'c', label: 'Zstd / Snappy', sublabel: 'Compression ~5×', shape: 'hexagon', tone: 'lavender', x: 460, y: 245, w: 145, h: 34 },
        { id: 'out', label: 'Delta Parquet', sublabel: 'Ideal file count', shape: 'grid', tone: 'sage', x: 730, y: 245, w: 148, h: 34, badge: 'OPTIMAL LAYOUT', badgeTone: 'sage' },
      ],
      edges: [
        { id: 'e1', from: 'd', to: 'c', color: 'blue', packets: 2 },
        { id: 'e2', from: 'c', to: 'out', color: 'green', packets: 2 },
      ],
    },
    mathFields: [
      { id: 'rawGb', label: 'Daily raw CSV/JSON ingested', unit: 'GB', defaultValue: 500, min: 10, max: 5000, step: 10 },
      { id: 'compression', label: 'Parquet compression ratio', unit: '×', defaultValue: 5, min: 2, max: 10, step: 1 },
      { id: 'targetMb', label: 'Target Delta file size', unit: 'MB', defaultValue: 256, min: 64, max: 1024, step: 64 },
      { id: 'partitions', label: 'Daily sub-partitions (e.g. regions)', unit: 'parts', defaultValue: 10, min: 1, max: 200, step: 1 },
    ],
    mathSteps: [
      {
        title: 'Compressed Delta size per day',
        formula: 'rawGb / compression',
        compute: (v) => `${(v.rawGb / v.compression).toFixed(1)} GB / day`,
        note: 'Columnar encoding + Snappy/Zstd typically shrinks JSON/CSV by 4× to 8×.',
      },
      {
        title: 'Ideal total Parquet files per day',
        formula: '(compressedGb × 1024) / targetMb',
        compute: (v) => `${Math.max(1, Math.ceil(((v.rawGb / v.compression) * 1024) / v.targetMb))} files / day`,
        note: 'Sweet spot for Databricks Photon & data skipping is 128 MB–1 GB per file.',
      },
      {
        title: 'Average data per sub-partition',
        formula: 'compressedGb / partitions',
        compute: (v) => {
          const perPart = v.rawGb / v.compression / v.partitions;
          return `${perPart.toFixed(2)} GB (${perPart < 1 ? '⚠ Too small — use Liquid Clustering!' : '✓ Healthy size'})`;
        },
        note: 'If a sub-partition averages under 1 GB, avoid Hive PARTITIONED BY and use CLUSTER BY.',
      },
      {
        title: 'Annual file accumulation (uncompacted)',
        formula: 'filesPerDay × 365',
        compute: (v) =>
          `${Math.round(Math.max(v.partitions, ((v.rawGb / v.compression) * 1024) / v.targetMb) * 365).toLocaleString()} files / yr`,
        note: 'Enable Predictive Optimization to keep metadata crisp across years.',
      },
    ],
    mathRuleOfThumb:
      'Under 1 TB total table size? Skip Hive partitioning completely and enable Liquid Clustering (CLUSTER BY AUTO).',
  },
  {
    id: 'math-shuffle-memory',
    category: 'math',
    title: 'Shuffle Partitions & Executor Memory Math',
    topic: 'Size Partitions for Zero Spill',
    difficulty: 'Intermediate',
    duration: '3 min',
    examTag: 'Databricks Pro',
    isInteractive: true,
    incidentPrompt:
      'Sizing spark.sql.shuffle.partitions and worker memory accurately stops both tiny-task overhead and NVMe disk spill. Adjust your stage size and cluster cores below.',
    hint: 'Aim for ~128 MB–200 MB per shuffle partition and at least 2×–3× your total cluster CPU cores.',
    initialKpis: [
      { label: 'SHUFFLE TARGET', value: '128 MB', tone: 'good' },
      { label: 'MIN RULE', value: '2× cores', tone: 'default' },
      { label: 'MEM HEADROOM', value: '≥ 4 GB / core', tone: 'good' },
      { label: 'AQE DEFAULT', value: 'ON', tone: 'good' },
    ],
    initialDiagram: {
      nodes: [
        { id: 's', label: 'Shuffle Stage', sublabel: 'Total GB moved', shape: 'diamond', tone: 'amber', x: 220, y: 245, w: 145, h: 34 },
        { id: 'p', label: 'Partitions', sublabel: '128 MB target', shape: 'stack', tone: 'sky', x: 485, y: 245, w: 145, h: 34 },
        { id: 'c', label: 'Cluster Cores', sublabel: 'Parallel wave', shape: 'hexagon', tone: 'sage', x: 740, y: 245, w: 140, h: 34, badge: 'ZERO SPILL', badgeTone: 'sage' },
      ],
      edges: [
        { id: 'e1', from: 's', to: 'p', color: 'amber', packets: 2 },
        { id: 'e2', from: 'p', to: 'c', color: 'green', packets: 2 },
      ],
    },
    mathFields: [
      { id: 'shuffleGb', label: 'Largest shuffle read stage size', unit: 'GB', defaultValue: 256, min: 10, max: 2000, step: 10 },
      { id: 'partMb', label: 'Target shuffle partition size', unit: 'MB', defaultValue: 128, min: 64, max: 512, step: 64 },
      { id: 'cores', label: 'Total cluster worker CPU cores', unit: 'cores', defaultValue: 128, min: 16, max: 1024, step: 16 },
      { id: 'ramPerCore', label: 'Executor RAM per CPU core', unit: 'GB', defaultValue: 8, min: 2, max: 16, step: 1 },
    ],
    mathSteps: [
      {
        title: 'Minimum partitions by data size',
        formula: '(shuffleGb × 1024) / partMb',
        compute: (v) => `${Math.ceil((v.shuffleGb * 1024) / v.partMb)} partitions`,
        note: 'Keeps each reduce task small enough to fit inside executor execution RAM.',
      },
      {
        title: 'Parallel waves across worker cores',
        formula: 'partitions / cores',
        compute: (v) => `${((v.shuffleGb * 1024) / v.partMb / v.cores).toFixed(1)} waves`,
        note: '2×–4× waves smooth out minor stragglers naturally without scheduling bloat.',
      },
      {
        title: 'In-memory safety check (~3× expansion)',
        formula: '(partMb × 3) vs (ramPerCore × 0.6 × 1024)',
        compute: (v) => {
          const neededMb = v.partMb * 3;
          const availMb = v.ramPerCore * 0.6 * 1024;
          return `${neededMb} MB needed / ${Math.round(availMb)} MB avail (${neededMb <= availMb ? '✓ Zero spill' : '⚠ Spill risk!'})`;
        },
        note: 'Deserialized JVM objects & hash maps use ~3× more RAM than compressed shuffle bytes.',
      },
      {
        title: 'Recommended shuffle.partitions value',
        formula: 'max(bySize, 2 × cores) rounded up',
        compute: (v) => {
          const rec = Math.max(Math.ceil((v.shuffleGb * 1024) / v.partMb), v.cores * 2);
          return `${Math.ceil(rec / 64) * 64} (with AQE enabled)`;
        },
        note: 'Remember: AQE coalesces down automatically on smaller stages.',
      },
    ],
    mathRuleOfThumb:
      'On Databricks Runtime, leave AQE enabled and use spark.sql.shuffle.partitions = auto or your calculated ceiling for multi-TB joins.',
  },
  {
    id: 'math-dbu-cost',
    category: 'math',
    title: 'DBU & Serverless Compute Cost Estimation',
    topic: 'Compare All-Purpose vs Jobs vs Serverless',
    difficulty: 'Beginner',
    duration: '3 min',
    examTag: 'Databricks Associate',
    isInteractive: true,
    incidentPrompt:
      'Estimate monthly spend for a scheduled production pipeline across **All-Purpose (24/7)**, **Ephemeral Job Cluster**, and **Serverless Compute**. Slide your runtime hours and DBU footprint below.',
    hint: 'All-Purpose stays on idle nights & weekends and bills roughly 2.5×–3× the per-DBU rate of Jobs Compute.',
    initialKpis: [
      { label: 'ALL-PURPOSE', value: '~$0.55 / DBU', tone: 'bad', note: 'List estimate' },
      { label: 'JOBS COMPUTE', value: '~$0.15 / DBU', tone: 'good', note: 'List estimate' },
      { label: 'SERVERLESS', value: '~$0.35 / DBU', tone: 'good', note: 'No idle/boot!' },
      { label: 'TYPICAL SAVING', value: '70–85%', tone: 'good' },
    ],
    initialDiagram: {
      nodes: [
        { id: 'ap', label: 'All-Purpose 24/7', sublabel: '730 hrs billed $$$', shape: 'stack', tone: 'coral', x: 185, y: 245, w: 150, h: 38, badge: 'HIGHEST COST', badgeTone: 'coral' },
        { id: 'jb', label: 'Job Cluster', sublabel: 'Active + boot hrs', shape: 'hexagon', tone: 'sage', x: 475, y: 170, w: 148, h: 32, badge: 'CHEAPEST BATCH', badgeTone: 'sage' },
        { id: 'sv', label: 'Serverless Job', sublabel: 'Zero boot/idle', shape: 'hexagon', tone: 'sky', x: 475, y: 320, w: 148, h: 32, badge: 'INSTANT START', badgeTone: 'sky' },
        { id: 'out', label: 'Monthly Savings', sublabel: '70–85% lower bill', shape: 'cylinder', tone: 'sage', x: 765, y: 245, w: 145, h: 36 },
      ],
      edges: [
        { id: 'e1', from: 'ap', to: 'jb', color: 'green', label: 'Switch ETL', packets: 2 },
        { id: 'e2', from: 'ap', to: 'sv', color: 'blue', label: 'Short jobs', packets: 2 },
        { id: 'e3', from: 'jb', to: 'out', color: 'green', packets: 2 },
        { id: 'e4', from: 'sv', to: 'out', color: 'green', packets: 2 },
      ],
    },
    mathFields: [
      { id: 'runsPerDay', label: 'Scheduled runs per day', unit: 'runs', defaultValue: 24, min: 1, max: 96, step: 1 },
      { id: 'minutesPerRun', label: 'Active compute duration per run', unit: 'min', defaultValue: 10, min: 2, max: 120, step: 2 },
      { id: 'dbusPerHour', label: 'Cluster footprint', unit: 'DBU/hr', defaultValue: 16, min: 4, max: 128, step: 4 },
    ],
    mathSteps: [
      {
        title: 'All-Purpose 24/7 (no auto-term) monthly cost',
        formula: '730 hrs × dbusPerHour × $0.55',
        compute: (v) => `$${Math.round(730 * v.dbusPerHour * 0.55).toLocaleString()} / mo`,
        note: 'Assumes interactive All-Purpose list DBU rate (~$0.55) running continuously 730 hrs/mo (excl. cloud VMs).',
      },
      {
        title: 'Ephemeral Job Cluster monthly cost (incl. 3m boot)',
        formula: 'runs/day × 30 × ((min + 3) / 60) × dbusPerHour × $0.15',
        compute: (v) => {
          const hrs = v.runsPerDay * 30 * ((v.minutesPerRun + 3) / 60);
          return `$${Math.round(hrs * v.dbusPerHour * 0.15).toLocaleString()} / mo (${Math.round(hrs)} billed hrs)`;
        },
        note: 'Includes ~3 min cold-start boot overhead per run at the lower Jobs Compute DBU rate (~$0.15).',
      },
      {
        title: 'Serverless Compute monthly cost (zero boot/idle)',
        formula: 'runs/day × 30 × (min / 60) × dbusPerHour × $0.35',
        compute: (v) => {
          const hrs = v.runsPerDay * 30 * (v.minutesPerRun / 60);
          return `$${Math.round(hrs * v.dbusPerHour * 0.35).toLocaleString()} / mo (${Math.round(hrs)} exact hrs)`;
        },
        note: 'Serverless bundles cloud VM cost with zero cold-start waste—often cheaper on sub-10 min jobs!',
      },
      {
        title: 'Savings vs always-on All-Purpose',
        formula: '1 - (bestOption / allPurpose247)',
        compute: (v) => {
          const ap = 730 * v.dbusPerHour * 0.55;
          const job = v.runsPerDay * 30 * ((v.minutesPerRun + 3) / 60) * v.dbusPerHour * 0.15;
          const srv = v.runsPerDay * 30 * (v.minutesPerRun / 60) * v.dbusPerHour * 0.35;
          const best = Math.min(job, srv);
          const pct = Math.max(0, Math.round((1 - best / ap) * 100));
          return `${pct}% saved ($${Math.round(ap - best).toLocaleString()} / mo kept)`;
        },
        note: 'Indicative list-price illustration; check exact region SKUs in system.billing.list_prices.',
      },
    ],
    mathRuleOfThumb:
      'Long predictable batches (> 30 min)? Use Job Clusters. Frequent short jobs (< 10 min) or BI SQL? Use Serverless to erase boot & idle overhead.',
  },
];
