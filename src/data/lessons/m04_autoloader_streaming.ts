import { FullLesson } from '../../types/schema';

export const m04AutoLoaderStreaming: FullLesson = {
  id: 'm04-l2',
  moduleNumber: '04',
  moduleTitle: 'Ingestion & Streaming',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Auto Loader & Structured Streaming',
  subtitle: 'Incrementally ingest billions of cloud files with queue notifications, schema evolution, watermarks, and exactly-once Delta checkpoints.',
  duration: '12 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Why naive S3/ADLS directory LIST scans break down at millions of files',
    'How Auto Loader `cloudFiles` notification mode eliminates expensive LIST calls',
    'How `_rescued_data` prevents bad/drifted JSON columns from crashing pipelines',
    'How watermarks bound streaming state memory for late-arriving events',
    'How RocksDB checkpoints guarantee end-to-end exactly-once Bronze writes',
  ],
  steps: [
    {
      id: 'listing-storm',
      shortTitle: 'Directory listing storm',
      headline: 'Scanning S3 prefixes every minute stalls at millions of files',
      paragraphs: [
        'When a new batch job runs `spark.read.json("s3://landing/events/")`, it issues recursive `LIST` API calls across every folder just to discover which files arrived since the last run.',
        'At 100 files, listing takes 0.2 seconds. At 5 million files, listing takes 40 minutes, racks up huge S3 LIST charges, and repeatedly re-processes duplicates if you track state manually.',
      ],
      kpis: [
        { label: 'FILE DISCOVERY', value: '41 min', tone: 'bad', note: 'Full LIST scan' },
        { label: 'S3 LIST CALLS', value: '50,000 / run', tone: 'bad' },
        { label: 'EXACTLY-ONCE', value: 'Manual', tone: 'warn', note: 'Fragile tracking' },
        { label: 'INGEST LAG', value: '55 min', tone: 'bad' },
      ],
      diagram: {
        nodes: [
          { id: 's3', label: 'S3 Bucket', sublabel: '5,000,000 JSONs', shape: 'cylinder', tone: 'amber', x: 165, y: 245, w: 150, h: 38, badge: '5M FILES', badgeTone: 'coral' },
          { id: 'list', label: 'Recursive LIST', sublabel: '50K API calls', shape: 'block', tone: 'coral', x: 465, y: 245, w: 150, h: 32, badge: '41 min WAIT', badgeTone: 'coral', pulse: true },
          { id: 'sp', label: 'Spark Driver', sublabel: 'Diffs filenames', shape: 'hexagon', tone: 'sky', x: 755, y: 245, w: 140, h: 36, badge: 'THROTTLED', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e1', from: 's3', to: 'list', color: 'red', label: 'All 5M keys', packets: 4, speed: 'fast' },
          { id: 'e2', from: 'list', to: 'sp', color: 'red', label: 'Huge payload', packets: 3 },
        ],
        legend: [
          { color: 'red', label: 'Wasteful full bucket listing' },
        ],
      },
    },
    {
      id: 'file-notification-queue',
      shortTitle: 'File notifications',
      headline: 'Auto Loader listens to cloud event queues instead of listing buckets',
      paragraphs: [
        'In **File Notification mode**, Databricks sets up an event subscription (S3 → SNS → SQS, ADLS → Event Grid, GCS → Pub/Sub). The millisecond a new file lands, cloud storage pushes a tiny 1 KB notification onto the queue.',
        'Auto Loader pops only the newly arrived filenames in constant `O(new files)` time—whether the bucket holds 100 files or 1 billion.',
      ],
      whatChanged: [
        'Switched from recursive directory LIST to `cloudFiles.useNotifications = true`',
        'Discovery latency fell from 41 minutes to 1.4 seconds',
        'Eliminated 99.9% of cloud LIST API requests',
      ],
      kpis: [
        { label: 'FILE DISCOVERY', value: '1.4 s', tone: 'good', note: '1,700× faster' },
        { label: 'S3 LIST CALLS', value: '0', tone: 'good', note: 'Queue-driven' },
        { label: 'SCALE LIMIT', value: 'Billions', tone: 'good' },
        { label: 'INGEST LAG', value: '4.8 s', tone: 'good' },
      ],
      code: {
        language: 'python',
        title: 'Auto Loader reading incrementally from Object Storage',
        snippet: `raw_df = (spark.readStream
  .format("cloudFiles")
  .option("cloudFiles.format", "json")
  .option("cloudFiles.useNotifications", "true")
  .option("cloudFiles.schemaLocation", "/Volumes/ops/schemas/events")
  .load("s3://landing/events/"))`,
      },
      diagram: {
        nodes: [
          { id: 's3', label: 'New JSON File', sublabel: 's3://landing/', shape: 'cylinder', tone: 'sage', x: 145, y: 245, w: 140, h: 36, badge: 'OBJECT CREATED', badgeTone: 'sage' },
          { id: 'q', label: 'SQS / Event Grid', sublabel: '1 KB path event', shape: 'stack', tone: 'amber', x: 415, y: 165, w: 148, h: 30, badge: 'O(new files)', badgeTone: 'sage' },
          { id: 'al', label: 'Auto Loader', sublabel: 'cloudFiles source', shape: 'hexagon', tone: 'sky', x: 650, y: 245, w: 142, h: 36, badge: '1.4 s', badgeTone: 'sage' },
          { id: 'bz', label: 'Bronze Delta', sublabel: 'Incremental append', shape: 'cylinder', tone: 'sage', x: 825, y: 245, w: 112, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 's3', to: 'q', color: 'amber', label: 'Push event', packets: 2 },
          { id: 'e2', from: 'q', to: 'al', color: 'blue', label: 'Pop paths', packets: 2 },
          { id: 'e3', from: 's3', to: 'al', color: 'green', label: 'Read new only', dashed: true, packets: 2 },
          { id: 'e4', from: 'al', to: 'bz', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Cloud file notification event' },
          { color: 'blue', label: 'Metadata path dequeue' },
          { color: 'green', label: 'Direct incremental file read' },
        ],
      },
    },
    {
      id: 'schema-evolution-rescue',
      shortTitle: 'Schema & _rescued_data',
      headline: 'Unexpected fields go safely into _rescued_data instead of crashing 2 AM jobs',
      paragraphs: [
        'Upstream app teams inevitably add a new JSON field or change `price` from integer to string. A strict reader crashes the entire nightly ingestion pipeline.',
        'Auto Loader infers and persists schemas at `cloudFiles.schemaLocation`. With `addNewColumns` and `_rescued_data`, unexpected types or surprise columns are captured cleanly as JSON inside `_rescued_data`—zero dropped records, zero broken SLAs.',
      ],
      keyInsight: 'Never lose raw upstream data because of a surprise schema change. Capture it in `_rescued_data` and alert downstream.',
      whatChanged: [
        'Enabled `cloudFiles.schemaEvolutionMode = "addNewColumns"`',
        'Type mismatches (`amount: "N/A"`) diverted to `_rescued_data` column',
        'Pipeline stays green with zero data loss',
      ],
      kpis: [
        { label: 'PIPELINE STATUS', value: 'HEALTHY', tone: 'good', note: 'Zero crashes' },
        { label: 'DATA LOST', value: '0 rows', tone: 'good', note: 'Rescued intact' },
        { label: 'BAD TYPES', value: 'Captured', tone: 'warn', note: '_rescued_data' },
        { label: 'SCHEMA STORE', value: 'Tracked', tone: 'default' },
      ],
      code: {
        language: 'python',
        title: 'Schema evolution with _rescued_data safety net',
        snippet: `raw_df = (spark.readStream
  .format("cloudFiles")
  .option("cloudFiles.format", "json")
  .option("cloudFiles.schemaEvolutionMode", "rescue")
  .option("cloudFiles.schemaLocation", "/Volumes/ops/schemas/events")
  .load("s3://landing/events/"))`,
      },
      diagram: {
        nodes: [
          { id: 'in', label: 'Incoming JSON', sublabel: 'price: "forty"', shape: 'block', tone: 'amber', x: 165, y: 245, w: 145, h: 32, badge: 'DRIFT DETECTED', badgeTone: 'amber' },
          { id: 'sch', label: 'Schema Registry', sublabel: 'schemaLocation', shape: 'block', tone: 'lavender', x: 430, y: 155, w: 145, h: 30 },
          { id: 'val', label: 'Schema Parser', sublabel: 'Strict + Rescue', shape: 'hexagon', tone: 'sky', x: 430, y: 285, w: 142, h: 34 },
          { id: 'ok', label: 'Typed Columns', sublabel: 'Valid fields', shape: 'grid', tone: 'sage', x: 745, y: 185, w: 140, h: 28, badge: 'VALID ✓', badgeTone: 'sage' },
          { id: 'res', label: '_rescued_data', sublabel: '{"price":"forty"}', shape: 'block', tone: 'amber', x: 745, y: 315, w: 148, h: 28, badge: 'SAVED SAFELY', badgeTone: 'amber' },
        ],
        edges: [
          { id: 'e1', from: 'in', to: 'val', color: 'amber', packets: 2 },
          { id: 'e2', from: 'sch', to: 'val', color: 'purple', dashed: true, packets: 1 },
          { id: 'e3', from: 'val', to: 'ok', color: 'green', packets: 2 },
          { id: 'e4', from: 'val', to: 'res', color: 'amber', label: 'Quarantine col', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Typed valid columns' },
          { color: 'amber', label: 'Rescued drifted payload' },
          { color: 'purple', label: 'Persisted schema contract' },
        ],
      },
    },
    {
      id: 'watermarks-late-data',
      shortTitle: 'Watermarks',
      headline: 'Bound memory safely while still accepting late-arriving mobile events',
      paragraphs: [
        'Mobile devices on subways lose signal and upload events 8 minutes late. If you run a stateful `window()` aggregation without a watermark, Spark keeps *every* open window in RAM forever—eventually crashing with an OutOfMemory error.',
        'A **10-minute watermark** tells Spark: “Wait up to 10 minutes behind the newest event timestamp seen so far, then emit the final window and evict its state from RocksDB.”',
      ],
      whatChanged: [
        'Added `.withWatermark("event_ts", "10 minutes")` before aggregation',
        'RocksDB state store safely drops windows older than watermark threshold',
        'Memory usage flattened into a steady horizontal line',
      ],
      kpis: [
        { label: 'STATE MEMORY', value: '1.8 GB', tone: 'good', note: 'Bounded flat' },
        { label: 'LATE TOLERANCE', value: '10 min', tone: 'good' },
        { label: 'OOM RISK', value: 'Eliminated', tone: 'good' },
        { label: 'ENGINE STORE', value: 'RocksDB', tone: 'default' },
      ],
      code: {
        language: 'python',
        title: 'Stateful streaming aggregation with watermark',
        snippet: `windowed = (raw_df
  .withWatermark("event_ts", "10 minutes")
  .groupBy(F.window("event_ts", "5 minutes"), "device_id")
  .count())`,
      },
      diagram: {
        nodes: [
          { id: 'ev', label: 'Event Stream', sublabel: 'max_ts = 10:20', shape: 'block', tone: 'sky', x: 155, y: 245, w: 145, h: 32 },
          { id: 'wm', label: 'Watermark Gate', sublabel: 'cutoff = 10:10', shape: 'diamond', tone: 'lavender', x: 430, y: 245, w: 142, h: 34, badge: '-10 MIN', badgeTone: 'lavender' },
          { id: 'rdb', label: 'RocksDB State', sublabel: '10:10–10:20 active', shape: 'cylinder', tone: 'sage', x: 715, y: 170, w: 145, h: 32, badge: '1.8 GB FLAT', badgeTone: 'sage' },
          { id: 'drp', label: 'Evicted / Drop', sublabel: '< 10:10 finalized', shape: 'block', tone: 'neutral', x: 715, y: 325, w: 145, h: 28, dimmed: true },
        ],
        edges: [
          { id: 'e1', from: 'ev', to: 'wm', color: 'blue', packets: 3 },
          { id: 'e2', from: 'wm', to: 'rdb', color: 'green', label: 'In window', packets: 2 },
          { id: 'e3', from: 'wm', to: 'drp', color: 'amber', label: 'Too late', dashed: true, packets: 1 },
        ],
        legend: [
          { color: 'green', label: 'Accepted into bounded state' },
          { color: 'amber', label: 'Too late / evicted cleanly' },
        ],
      },
    },
    {
      id: 'exactly-once-checkpoint',
      shortTitle: 'Exactly-once checkpoint',
      headline: 'Checkpoints + Delta commits guarantee zero duplicates on restart',
      paragraphs: [
        'What happens if a worker dies right after writing half a micro-batch? Structured Streaming records the exact source offsets processed inside a **checkpoint directory** (stored in a Unity Catalog Volume).',
        'On restart, Spark compares the checkpoint offset log against the Delta Lake `_delta_log` transaction ID. Any already-committed batch is skipped—giving true **end-to-end exactly-once** delivery.',
      ],
      whatChanged: [
        'Configured persistent `checkpointLocation` in a Unity Catalog Volume',
        'Paired write-ahead offset log with atomic Delta transaction IDs',
        'Verified restart recovery with zero duplicate or skipped rows',
      ],
      kpis: [
        { label: 'DELIVERY', value: 'Exactly-once', tone: 'good', note: 'End-to-end' },
        { label: 'DUPLICATES', value: '0', tone: 'good', note: 'On retry' },
        { label: 'RECOVERY TIME', value: '6.2 s', tone: 'good' },
        { label: 'CHECKPOINT', value: 'UC Volume', tone: 'default' },
      ],
      examTip: 'Always store each stream’s `checkpointLocation` in its own dedicated path—never share one checkpoint directory across two different streaming queries!',
      diagram: {
        boundaries: [
          { id: 'b-eo', label: 'Exactly-Once Recovery Boundary', x: 50, y: 78, w: 800, h: 315, tone: 'sage' },
        ],
        nodes: [
          { id: 'src', label: 'Auto Loader', sublabel: 'Offset 400..450', shape: 'hexagon', tone: 'sky', x: 160, y: 245, w: 138, h: 34 },
          { id: 'chk', label: 'Checkpoint Log', sublabel: '/Volumes/ops/chk/', shape: 'block', tone: 'lavender', x: 445, y: 155, w: 148, h: 30, badge: 'OFFSET 450', badgeTone: 'lavender' },
          { id: 'dlog', label: '_delta_log/', sublabel: 'txnId = batch 45', shape: 'block', tone: 'lavender', x: 445, y: 335, w: 148, h: 30, badge: 'IDEMPOTENT', badgeTone: 'sage' },
          { id: 'sink', label: 'Bronze Delta', sublabel: 'Zero dupes', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'EXACTLY ONCE', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'src', to: 'chk', color: 'purple', label: 'WAL offset', packets: 1 },
          { id: 'e2', from: 'src', to: 'sink', color: 'green', label: 'Batch 45', packets: 3 },
          { id: 'e3', from: 'sink', to: 'dlog', color: 'purple', dashed: true, packets: 1 },
        ],
        legend: [
          { color: 'purple', label: 'Durable offset / txn handshake' },
          { color: 'green', label: 'Exactly-once Bronze commit' },
        ],
      },
    },
    {
      id: 'available-now-cost',
      shortTitle: 'trigger(availableNow)',
      headline: 'Run streaming pipelines on a batch budget using trigger(availableNow=True)',
      paragraphs: [
        'You don’t need a 24/7 cluster running if your SLA is every 15 minutes or once per hour. Setting `.trigger(availableNow=True)` lets Auto Loader keep all its incremental state, schema rescue, and exactly-once checkpoints—while processing everything currently waiting and **shutting the cluster down cleanly** afterward.',
      ],
      keyInsight: 'Streaming API ≠ 24/7 cost. `availableNow=True` is the single best cost-saving pattern for incremental Databricks pipelines.',
      kpis: [
        { label: 'MONTHLY COST', value: '-78%', tone: 'good', note: 'vs 24/7 cluster' },
        { label: 'STATE KEPT', value: '100%', tone: 'good', note: 'Incremental' },
        { label: 'FRESHNESS', value: '15 min SLA', tone: 'good' },
        { label: 'COMPUTE', value: 'Serverless / Job', tone: 'good' },
      ],
      code: {
        language: 'python',
        title: 'Best-practice incremental batch trigger',
        snippet: `(raw_df.writeStream
  .option("checkpointLocation", "/Volumes/ops/chk/events")
  .trigger(availableNow=True)
  .toTable("telemetry.bronze.events"))`,
      },
      diagram: {
        nodes: [
          { id: 'q', label: 'Pending Queue', sublabel: '1,240 new files', shape: 'stack', tone: 'amber', x: 170, y: 245, w: 145, h: 32 },
          { id: 'job', label: 'Job Cluster', sublabel: 'availableNow=True', shape: 'hexagon', tone: 'sky', x: 455, y: 245, w: 148, h: 36, badge: 'DRAINS & STOPS', badgeTone: 'sage' },
          { id: 'bz', label: 'Bronze Delta', sublabel: 'Up to date', shape: 'cylinder', tone: 'sage', x: 745, y: 175, w: 138, h: 32 },
          { id: 'off', label: 'Cluster Terminated', sublabel: '$0 idle spend', shape: 'block', tone: 'sage', x: 745, y: 315, w: 148, h: 28, badge: '-78% DBUs', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'q', to: 'job', color: 'amber', packets: 2 },
          { id: 'e2', from: 'job', to: 'bz', color: 'green', packets: 3 },
          { id: 'e3', from: 'job', to: 'off', color: 'blue', dashed: true, label: 'Auto-stop', packets: 1 },
        ],
        legend: [
          { color: 'amber', label: 'Queued micro-batches' },
          { color: 'green', label: 'Committed rows' },
          { color: 'blue', label: 'Auto-termination signal' },
        ],
      },
    },
  ],
};
