import { PracticeDrill } from '../../types/schema';

export const SPOT_DRILLS: PracticeDrill[] = [
  {
    id: 'spot-wide-shuffle',
    category: 'spot',
    title: 'Find the hidden wide shuffle',
    topic: 'Filter Placed After Join + groupBy',
    difficulty: 'Beginner',
    duration: '2 min',
    examTag: 'Associate & Pro',
    isInteractive: true,
    incidentPrompt:
      'This query joins 8 TB of multi-year orders with customers and aggregates by region—then filters to just the last 7 days! Click directly on the isometric node causing an unnecessary 8 TB network shuffle.',
    hint: 'Check where the filter(date >= 7d) node sits relative to the wide join + groupBy stage.',
    targetNodeId: 'join',
    initialKpis: [
      { label: 'PIPELINE TIME', value: '24.6 min', tone: 'bad' },
      { label: 'SHUFFLE WRITE', value: '8.0 TB', tone: 'bad', note: 'All 5 years!' },
      { label: 'NEEDED DATA', value: '14 GB', tone: 'good', note: 'Last 7 days' },
      { label: 'GOAL', value: 'Click weak node', tone: 'warn' },
    ],
    initialDiagram: {
      nodes: [
        { id: 'src', label: 'orders.silver', sublabel: '8 TB (5 yrs)', shape: 'cylinder', tone: 'sky', x: 130, y: 175, w: 130, h: 34 },
        { id: 'cust', label: 'dim_customer', sublabel: '120 GB', shape: 'cylinder', tone: 'lavender', x: 130, y: 315, w: 130, h: 32 },
        { id: 'join', label: 'Join + groupBy', sublabel: 'Shuffles 8 TB BEFORE filter!', shape: 'diamond', tone: 'coral', x: 435, y: 245, w: 162, h: 38, badge: '8 TB SHUFFLE!', badgeTone: 'coral', pulse: true },
        { id: 'flt', label: 'filter(last 7d)', sublabel: 'Runs TOO LATE', shape: 'block', tone: 'amber', x: 645, y: 245, w: 130, h: 30, badge: 'DROPS 99.8%', badgeTone: 'amber' },
        { id: 'out', label: 'gold.weekly_rev', sublabel: 'Write Delta', shape: 'cylinder', tone: 'sky', x: 815, y: 245, w: 112, h: 32 },
      ],
      edges: [
        { id: 'e1', from: 'src', to: 'join', color: 'red', label: '8 TB', packets: 4, speed: 'fast' },
        { id: 'e2', from: 'cust', to: 'join', color: 'purple', packets: 2 },
        { id: 'e3', from: 'join', to: 'flt', color: 'amber', packets: 2 },
        { id: 'e4', from: 'flt', to: 'out', color: 'green', label: '14 GB', packets: 1 },
      ],
    },
    spotFeedback: {
      join: {
        isCorrect: true,
        title: 'Bullseye! Wide Join + groupBy ran on all 8 TB before filtering',
        body: 'Because the 7-day filter ran downstream, this wide shuffle joined and aggregated 5 full years of history—only to throw 99.8% away! Pushing filter(order_date >= 7d) before the join shrinks the shuffle from 8 TB down to 14 GB and cuts runtime to 36 seconds.',
      },
      flt: {
        isCorrect: false,
        title: 'Close—this filter is harmless, it is just placed too late!',
        body: 'The filter() itself is a cheap narrow op. The real massive bottleneck is the upstream diamond node executing a full 8 TB shuffle before the filter gets a chance to prune it.',
      },
      src: {
        isCorrect: false,
        title: 'The source table itself is fine',
        body: 'Historical 5-year Delta tables are normal. Look at which operation moves all 8 TB across the network unnecessarily.',
      },
      cust: {
        isCorrect: false,
        title: 'Not the dimension table alone',
        body: 'The culprit is the wide join/aggregation node pulling in all 5 years of orders without filtering first.',
      },
      out: {
        isCorrect: false,
        title: 'The write happens after all the damage',
        body: 'Only 14 GB reaches gold.weekly_rev. Click the upstream node shuffling 8 TB.',
      },
    },
    spotSolvedKpis: [
      { label: 'PIPELINE TIME', value: '36 s', tone: 'good', note: '41× faster!' },
      { label: 'SHUFFLE WRITE', value: '14 GB', tone: 'good', note: '-99.8% net!' },
      { label: 'PRUNED EARLY', value: '99.8%', tone: 'good' },
      { label: 'STATUS', value: 'SOLVED ✓', tone: 'good' },
    ],
    spotSolvedDiagram: {
      nodes: [
        { id: 'src', label: 'orders.silver', sublabel: 'Pruned by date', shape: 'cylinder', tone: 'sage', x: 125, y: 175, w: 126, h: 32 },
        { id: 'flt', label: 'filter(last 7d)', sublabel: 'PUSHED EARLY ✓', shape: 'block', tone: 'sage', x: 325, y: 175, w: 132, h: 28, badge: '14 GB ONLY', badgeTone: 'sage' },
        { id: 'cust', label: 'dim_customer', sublabel: 'Matched subset', shape: 'cylinder', tone: 'lavender', x: 325, y: 315, w: 130, h: 30 },
        { id: 'join', label: 'Join + groupBy', sublabel: 'Tiny 14 GB shuffle', shape: 'diamond', tone: 'sage', x: 565, y: 245, w: 148, h: 36, badge: '36 s FINISH', badgeTone: 'sage' },
        { id: 'out', label: 'gold.weekly_rev', sublabel: 'Healthy ✓', shape: 'cylinder', tone: 'sage', x: 785, y: 245, w: 128, h: 34 },
      ],
      edges: [
        { id: 'e1', from: 'src', to: 'flt', color: 'green', packets: 2 },
        { id: 'e2', from: 'flt', to: 'join', color: 'green', label: '14 GB', packets: 2 },
        { id: 'e3', from: 'cust', to: 'join', color: 'purple', packets: 1 },
        { id: 'e4', from: 'join', to: 'out', color: 'green', packets: 3 },
      ],
    },
  },
  {
    id: 'spot-pii-leak',
    category: 'spot',
    title: 'Where does PII leak?',
    topic: 'Unity Catalog Dynamic View / Column Mask',
    difficulty: 'Intermediate',
    duration: '3 min',
    examTag: 'Databricks Pro',
    isInteractive: true,
    incidentPrompt:
      'Your security team audits why BI analysts can suddenly download raw customer SSNs and emails even though gold.customers_safe has a Unity Catalog Column Mask. Click directly on the leaking isometric node on the diagram.',
    hint: 'Trace every edge leading into the BI Analysts box—one bypasses the masked Unity Catalog table completely.',
    targetNodeId: 'vol',
    initialKpis: [
      { label: 'GOVERNANCE', value: 'BYPASSED', tone: 'bad', note: 'PII exposed!' },
      { label: 'EXPOSED PII', value: '1.2M emails/SSNs', tone: 'bad' },
      { label: 'MASKED TABLE', value: 'Safe ✓', tone: 'good', note: 'gold.customers' },
      { label: 'GOAL', value: 'Click leak node', tone: 'warn' },
    ],
    initialDiagram: {
      nodes: [
        { id: 'src', label: 'CRM Export', sublabel: 'Raw SSN + Email', shape: 'block', tone: 'amber', x: 135, y: 245, w: 135, h: 32 },
        { id: 'vol', label: 'Bronze Volume', sublabel: 'GRANT READ to ALL!', shape: 'stack', tone: 'coral', x: 435, y: 155, w: 158, h: 34, badge: 'UNMASKED LEAK', badgeTone: 'coral', pulse: true },
        { id: 'uc', label: 'gold.customers', sublabel: 'UC Column Mask ✓', shape: 'cylinder', tone: 'sage', x: 435, y: 325, w: 158, h: 34, badge: 'PII REDACTED', badgeTone: 'sage' },
        { id: 'bi', label: 'BI Analysts', sublabel: 'Should see masked', shape: 'hexagon', tone: 'sky', x: 755, y: 245, w: 142, h: 36 },
      ],
      edges: [
        { id: 'e1', from: 'src', to: 'vol', color: 'amber', packets: 2 },
        { id: 'e2', from: 'vol', to: 'uc', color: 'blue', label: 'ETL mask', packets: 2 },
        { id: 'e3', from: 'vol', to: 'bi', color: 'red', label: 'Raw SSNs!', packets: 4, speed: 'fast' },
        { id: 'e4', from: 'uc', to: 'bi', color: 'green', label: 'Masked view', packets: 2 },
      ],
    },
    spotFeedback: {
      vol: {
        isCorrect: true,
        title: 'Found it! Unmasked Bronze Volume granted directly to BI Analysts',
        body: 'Because READ VOLUME was granted to the bi_analysts group, analysts could run SELECT * FROM read_files("/Volumes/bronze/raw_crm/") and bypass your Gold Column Mask entirely! Revoke Bronze Volume access so only the ETL Service Principal reads raw PII.',
      },
      uc: {
        isCorrect: false,
        title: 'This Gold table is properly protected',
        body: 'gold.customers enforces Unity Catalog Column Masking accurately. Look higher up for the node giving BI Analysts a direct backdoor to raw files.',
      },
      src: {
        isCorrect: false,
        title: 'Raw upstream exports always start unmasked',
        body: 'The security breach happens inside the Lakehouse when BI analysts get direct access to raw Bronze storage instead of the masked Gold layer.',
      },
      bi: {
        isCorrect: false,
        title: 'Analysts are just following the path granted to them',
        body: 'Click the storage node granting unmasked READ VOLUME access to BI Analysts.',
      },
    },
    spotSolvedKpis: [
      { label: 'GOVERNANCE', value: 'ENFORCED ✓', tone: 'good', note: 'Least privilege' },
      { label: 'EXPOSED PII', value: '0 rows', tone: 'good' },
      { label: 'BRONZE ACCESS', value: 'ETL SP only', tone: 'good' },
      { label: 'STATUS', value: 'SOLVED ✓', tone: 'good' },
    ],
    spotSolvedDiagram: {
      nodes: [
        { id: 'src', label: 'CRM Export', sublabel: 'Raw SSN + Email', shape: 'block', tone: 'amber', x: 135, y: 245, w: 135, h: 32 },
        { id: 'vol', label: 'Bronze Volume', sublabel: 'ETL SP ONLY ✓', shape: 'stack', tone: 'lavender', x: 435, y: 155, w: 158, h: 34, badge: 'LOCKED DOWN', badgeTone: 'sage' },
        { id: 'uc', label: 'gold.customers', sublabel: 'UC Column Mask ✓', shape: 'cylinder', tone: 'sage', x: 435, y: 325, w: 158, h: 34, badge: 'MASKED VIEW', badgeTone: 'sage' },
        { id: 'bi', label: 'BI Analysts', sublabel: 'Sees ***@x.com', shape: 'hexagon', tone: 'sage', x: 755, y: 245, w: 142, h: 36 },
      ],
      edges: [
        { id: 'e1', from: 'src', to: 'vol', color: 'amber', packets: 2 },
        { id: 'e2', from: 'vol', to: 'uc', color: 'purple', label: 'ETL SP + mask', packets: 2 },
        { id: 'e4', from: 'uc', to: 'bi', color: 'green', label: 'Masked only', packets: 3 },
      ],
    },
  },
  {
    id: 'spot-autoloader-lag',
    category: 'spot',
    title: 'Why is Auto Loader lagging?',
    topic: 'Directory Listing Mode vs File Notification Mode',
    difficulty: 'Intermediate',
    duration: '3 min',
    examTag: 'Databricks Pro',
    isInteractive: true,
    incidentPrompt:
      'Your IoT Bronze pipeline suddenly lags 48 minutes behind real time even though Executors are 90% idle and only 120 new files arrive per minute. Click directly on the bottleneck node causing the lag.',
    hint: 'Check how Auto Loader is discovering new files across 50,000,000 S3 objects.',
    targetNodeId: 'list',
    initialKpis: [
      { label: 'INGEST LAG', value: '48 min', tone: 'bad', note: 'Growing daily!' },
      { label: 'BUCKET SIZE', value: '50M objects', tone: 'warn' },
      { label: 'S3 LIST CALLS', value: '85,000 / run', tone: 'bad', note: 'Huge latency' },
      { label: 'GOAL', value: 'Click lag node', tone: 'warn' },
    ],
    initialDiagram: {
      nodes: [
        { id: 's3', label: 'S3 Bucket', sublabel: '50M JSON files', shape: 'cylinder', tone: 'amber', x: 145, y: 245, w: 142, h: 36 },
        { id: 'list', label: 'Directory LIST', sublabel: 'useNotifications=false', shape: 'block', tone: 'coral', x: 435, y: 245, w: 162, h: 36, badge: '45 MIN LISTING!', badgeTone: 'coral', pulse: true },
        { id: 'al', label: 'Auto Loader', sublabel: 'Executors idle 90%', shape: 'hexagon', tone: 'sky', x: 645, y: 245, w: 132, h: 32 },
        { id: 'bz', label: 'Bronze Delta', sublabel: 'Starved!', shape: 'cylinder', tone: 'neutral', x: 815, y: 245, w: 112, h: 32, dimmed: true },
      ],
      edges: [
        { id: 'e1', from: 's3', to: 'list', color: 'red', label: 'Scan 50M keys', packets: 4, speed: 'fast' },
        { id: 'e2', from: 'list', to: 'al', color: 'amber', label: '120 files/m', packets: 1, speed: 'slow' },
        { id: 'e3', from: 'al', to: 'bz', color: 'blue', packets: 1, speed: 'slow' },
      ],
    },
    spotFeedback: {
      list: {
        isCorrect: true,
        title: 'Nailed it! Directory listing mode chokes on 50 million S3 objects',
        body: 'In directory listing mode, Auto Loader recursively scans S3 prefixes on every trigger—spending 45 minutes and 85,000 API calls just to spot 120 new files! Switching to cloudFiles.useNotifications = true (SQS / Event Grid) drops discovery to 1.2 seconds regardless of bucket size.',
      },
      s3: {
        isCorrect: false,
        title: '50M files in S3 is totally fine with the right discovery mode',
        body: 'Object stores easily hold billions of objects—it is the recursive listing step scanning them all every minute that stalls the pipeline.',
      },
      al: {
        isCorrect: false,
        title: 'Auto Loader executors are waiting idle',
        body: 'Once new filenames are discovered, Auto Loader ingests 120 files in seconds. Click the upstream discovery bottleneck.',
      },
      bz: {
        isCorrect: false,
        title: 'Bronze Delta is starved, not slow',
        body: 'The lag happens before a single row reaches Bronze. Click the red node scanning 50M keys.',
      },
    },
    spotSolvedKpis: [
      { label: 'INGEST LAG', value: '3.4 s', tone: 'good', note: '840× faster!' },
      { label: 'DISCOVERY MODE', value: 'SQS Queue ✓', tone: 'good', note: 'O(new files)' },
      { label: 'S3 LIST CALLS', value: '0', tone: 'good' },
      { label: 'STATUS', value: 'SOLVED ✓', tone: 'good' },
    ],
    spotSolvedDiagram: {
      nodes: [
        { id: 's3', label: 'S3 Bucket', sublabel: '50M JSON files', shape: 'cylinder', tone: 'sage', x: 145, y: 245, w: 142, h: 36 },
        { id: 'q', label: 'SQS Event Queue', sublabel: 'useNotifications=true', shape: 'stack', tone: 'sage', x: 435, y: 245, w: 162, h: 34, badge: '1.2 s DISCOVERY', badgeTone: 'sage' },
        { id: 'al', label: 'Auto Loader', sublabel: 'Steady throughput', shape: 'hexagon', tone: 'sage', x: 645, y: 245, w: 132, h: 32 },
        { id: 'bz', label: 'Bronze Delta', sublabel: '3.4 s lag ✓', shape: 'cylinder', tone: 'sage', x: 815, y: 245, w: 112, h: 32 },
      ],
      edges: [
        { id: 'e1', from: 's3', to: 'q', color: 'green', label: 'New event', packets: 2 },
        { id: 'e2', from: 'q', to: 'al', color: 'green', label: '120 paths', packets: 3 },
        { id: 'e3', from: 'al', to: 'bz', color: 'green', packets: 3 },
      ],
    },
  },
];
