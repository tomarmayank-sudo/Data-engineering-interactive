import { FullLesson } from '../../types/schema';

export const m01OltpVsOlap: FullLesson = {
  id: 'm01-l1',
  moduleNumber: '01',
  moduleTitle: 'DE Foundations & Modeling',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'OLTP vs OLAP & Row vs Columnar',
  subtitle: 'Why transactional databases excel at single-row lookups yet collapse under analytical scans—and how separating engines unlocks scale.',
  duration: '10 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'The workload mismatch between OLTP point writes and OLAP wide aggregations',
    'How row locks and B-tree indexes stall when analytics hits production databases',
    'Why row-oriented storage helps checkout apps while columnar storage accelerates BI',
    'How CDC extracts changes safely without slowing transactional users',
    'When to route queries to Postgres vs a Databricks Lakehouse SQL Warehouse',
  ],
  steps: [
    {
      id: 'oltp-fast-point-ops',
      shortTitle: 'OLTP point ops',
      headline: 'Transactional databases are built to read and write one row in milliseconds',
      paragraphs: [
        'When a shopper clicks “Place Order,” your backend runs a tiny targeted operation: insert 1 row into `orders`, decrement 1 row in `inventory`, and commit in under 5 ms.',
        'OLTP databases (Postgres, MySQL, Oracle) pack all columns of a row together on disk and maintain B-tree indexes so finding `order_id = 98211` takes just 2–3 disk seeks.',
      ],
      keyInsight: 'OLTP optimizes for high concurrency and low-latency single-row mutations—thousands of tiny transactions per second.',
      kpis: [
        { label: 'QUERY LATENCY', value: '3.2 ms', tone: 'good', note: 'Single-row lookup' },
        { label: 'ROWS TOUCHED', value: '1', tone: 'good', note: 'B-tree index hit' },
        { label: 'CONCURRENCY', value: '4,200 tx/s', tone: 'good' },
        { label: 'STORAGE LAYOUT', value: 'Row-major', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Classic OLTP single-row transaction',
        snippet: `BEGIN;
INSERT INTO orders (order_id, customer_id, status, amount_usd)
VALUES (98211, 'c_441', 'PAID', 129.50);
UPDATE inventory SET qty = qty - 1 WHERE sku = 'SKU-884';
COMMIT;`,
      },
      diagram: {
        boundaries: [
          { id: 'b-app', label: 'Production OLTP (Postgres)', x: 350, y: 78, w: 320, h: 315, tone: 'sky' },
        ],
        nodes: [
          { id: 'web', label: 'Checkout App', sublabel: '4,200 tx/s', shape: 'hexagon', tone: 'sage', x: 145, y: 235, w: 140, h: 34, badge: '3.2 ms P95', badgeTone: 'sage' },
          { id: 'idx', label: 'B-Tree Index', sublabel: 'order_id=98211', shape: 'diamond', tone: 'sky', x: 510, y: 155, w: 145, h: 30 },
          { id: 'row', label: 'Row Heap Page', sublabel: '1 row written', shape: 'cylinder', tone: 'sky', x: 510, y: 310, w: 148, h: 36, badge: 'ACID LOCK', badgeTone: 'sky' },
          { id: 'ok', label: 'Receipt Sent', sublabel: 'Committed ✓', shape: 'block', tone: 'sage', x: 790, y: 235, w: 128, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'web', to: 'idx', color: 'green', label: 'PK lookup', packets: 2 },
          { id: 'e2', from: 'idx', to: 'row', color: 'blue', label: '1 page seek', packets: 2 },
          { id: 'e3', from: 'row', to: 'ok', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Fast point transaction' },
          { color: 'blue', label: 'Indexed row heap write' },
        ],
      },
    },
    {
      id: 'analytics-hits-oltp',
      shortTitle: 'BI hits production',
      headline: 'Running a yearly revenue query directly on OLTP locks up checkout',
      paragraphs: [
        'One Monday morning an analyst runs `SUM(amount_usd) GROUP BY region` across 3 years of orders directly against the live Postgres primary.',
        'Because row-major pages mix every column together, Postgres must scan **every page in memory**, evicting hot checkout B-trees from RAM and saturating disk IOPS. Checkout latency spikes from 3 ms to 8,400 ms.',
      ],
      whatChanged: [
        'Added heavy analytical full-table scan against the live OLTP primary',
        'Buffer pool cache churn evicted hot customer index pages',
        'Checkout P95 latency spiked 2,600× causing payment timeouts',
      ],
      kpis: [
        { label: 'CHECKOUT P95', value: '8.4 s', tone: 'bad', note: 'Timeouts rising!' },
        { label: 'DB CPU', value: '99%', tone: 'bad', note: 'Saturated' },
        { label: 'BUFFER HIT RATE', value: '31%', tone: 'bad', note: 'Was 99.4%' },
        { label: 'BI QUERY TIME', value: '16.5 min', tone: 'bad' },
      ],
      code: {
        language: 'sql',
        title: 'Analytical scan colliding with live transactions',
        snippet: `SELECT region, DATE_TRUNC('month', order_ts) AS month, SUM(amount_usd)
FROM orders
WHERE order_ts >= '2024-01-01'
GROUP BY 1, 2; -- Triggers full sequential heap scan!`,
      },
      diagram: {
        boundaries: [
          { id: 'b-hot', label: 'Overloaded Primary DB', x: 325, y: 78, w: 300, h: 315, tone: 'coral' },
        ],
        nodes: [
          { id: 'web', label: 'Checkout App', sublabel: 'Blocked on I/O', shape: 'hexagon', tone: 'amber', x: 135, y: 155, w: 138, h: 32, badge: '8.4 s LAG', badgeTone: 'coral' },
          { id: 'bi', label: 'BI Dashboard', sublabel: 'Full 3-yr scan', shape: 'block', tone: 'coral', x: 135, y: 315, w: 138, h: 32, badge: 'SEQ SCAN', badgeTone: 'coral' },
          { id: 'pg', label: 'Postgres Primary', sublabel: 'CPU 99% · Thrash', shape: 'cylinder', tone: 'coral', x: 475, y: 235, w: 158, h: 42, badge: 'OUTAGE RISK', badgeTone: 'coral', pulse: true },
          { id: 'err', label: '504 Timeouts', sublabel: 'Lost carts', shape: 'block', tone: 'coral', x: 780, y: 235, w: 135, h: 32, badge: 'ALERT', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e1', from: 'web', to: 'pg', color: 'amber', label: 'Stalled writes', packets: 2 },
          { id: 'e2', from: 'bi', to: 'pg', color: 'red', label: '100% disk scan', packets: 4, speed: 'fast' },
          { id: 'e3', from: 'pg', to: 'err', color: 'red', packets: 3, speed: 'fast' },
        ],
        legend: [
          { color: 'amber', label: 'Contended OLTP traffic' },
          { color: 'red', label: 'Runaway analytical scan' },
        ],
      },
    },
    {
      id: 'row-vs-column-mechanics',
      shortTitle: 'Row vs column disks',
      headline: 'The physical disk layout determines what each engine is fast at',
      paragraphs: [
        'In a **row store**, fetching a single customer’s full profile (all 40 fields) reads 1 contiguous block—perfect for OLTP. Reading just `amount_usd` across 100M rows forces reading all 40 fields anyway.',
        'In a **columnar store** (Parquet / Delta Lake), every value of `amount_usd` sits back-to-back. Aggregating 100M rows reads 1/40th the bytes and runs vectorized SIMD math on modern CPUs.',
      ],
      keyInsight: 'Never ask a row store to do column-wide math at scale, and never ask a columnar Lakehouse to serve 5,000 single-row checkout updates/sec.',
      whatChanged: [
        'Visualized contiguous row pages vs contiguous column chunks',
        'OLAP read dropped from 400 GB scanned to 10 GB scanned',
      ],
      kpis: [
        { label: 'ROW STORE READ', value: '400 GB', tone: 'bad', note: 'All 40 columns' },
        { label: 'COLUMN STORE READ', value: '10 GB', tone: 'good', note: '1 column only' },
        { label: 'POINT UPDATE', value: 'OLTP Wins', tone: 'default', note: '3 ms seek' },
        { label: 'WIDE AGGREGATE', value: 'OLAP Wins', tone: 'good', note: '40× faster' },
      ],
      diagram: {
        nodes: [
          { id: 'row', label: 'Row Store Pages', sublabel: '[id,name,amt,addr...]', shape: 'stack', tone: 'amber', x: 245, y: 180, w: 175, h: 34, badge: 'OLTP STRENGTH', badgeTone: 'amber' },
          { id: 'col', label: 'Columnar Blocks', sublabel: '[amt, amt, amt, amt]', shape: 'grid', tone: 'sage', x: 245, y: 315, w: 175, h: 34, badge: 'OLAP STRENGTH', badgeTone: 'sage' },
          { id: 'r1', label: '1 Row Insert', sublabel: '1 disk write', shape: 'block', tone: 'sky', x: 655, y: 180, w: 155, h: 30 },
          { id: 'c1', label: 'SUM(amount_usd)', sublabel: '40× less I/O', shape: 'hexagon', tone: 'sage', x: 655, y: 315, w: 155, h: 32, badge: 'VECTORIZED', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'row', to: 'r1', color: 'amber', label: 'Best fit', packets: 2 },
          { id: 'e2', from: 'col', to: 'c1', color: 'green', label: 'Best fit', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Row-major point access' },
          { color: 'green', label: 'Columnar vectorized scan' },
        ],
      },
    },
    {
      id: 'read-replica-stopgap',
      shortTitle: 'Read replica step',
      headline: 'A read replica isolates checkout—but still lags on big aggregations',
      paragraphs: [
        'Teams first add a streaming **Read Replica** so BI queries stop slowing checkout. That protects live users immediately.',
        'However, the replica is still a **row-oriented** database! Multi-year joins, ML feature generation, and cross-database unions with Stripe/Ads data still hit a hard ceiling.',
      ],
      whatChanged: [
        'Offloaded BI queries onto a dedicated Postgres read replica',
        'Checkout latency recovered to 3.4 ms immediately',
        'Analytical query time remained slow (12 min) due to row storage',
      ],
      kpis: [
        { label: 'CHECKOUT P95', value: '3.4 ms', tone: 'good', note: 'Protected ✓' },
        { label: 'BI QUERY TIME', value: '12.1 min', tone: 'warn', note: 'Still row-major' },
        { label: 'CROSS-SOURCE', value: 'Manual CSV', tone: 'bad', note: 'Cannot join SaaS' },
        { label: 'COST', value: '2× DB VM', tone: 'warn' },
      ],
      diagram: {
        nodes: [
          { id: 'app', label: 'Checkout App', sublabel: 'Live traffic', shape: 'hexagon', tone: 'sage', x: 145, y: 175, w: 138, h: 30 },
          { id: 'pri', label: 'OLTP Primary', sublabel: '3.4 ms P95 ✓', shape: 'cylinder', tone: 'sky', x: 425, y: 175, w: 142, h: 34, badge: 'ISOLATED', badgeTone: 'sage' },
          { id: 'rep', label: 'Read Replica', sublabel: 'Row storage', shape: 'cylinder', tone: 'amber', x: 425, y: 315, w: 142, h: 34, badge: 'STILL SLOW', badgeTone: 'amber' },
          { id: 'bi', label: 'BI Analysts', sublabel: '12 min scan', shape: 'block', tone: 'amber', x: 745, y: 315, w: 140, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'app', to: 'pri', color: 'green', packets: 2 },
          { id: 'e2', from: 'pri', to: 'rep', color: 'blue', label: 'WAL replication', dashed: true, packets: 2 },
          { id: 'e3', from: 'rep', to: 'bi', color: 'amber', label: 'Slow scan', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Healthy OLTP writes' },
          { color: 'blue', label: 'Async replica stream' },
          { color: 'amber', label: 'Row-major OLAP bottleneck' },
        ],
      },
    },
    {
      id: 'cdc-into-lakehouse',
      shortTitle: 'CDC → Lakehouse',
      headline: 'Stream changes into a columnar Delta Lakehouse for 100× faster analytics',
      paragraphs: [
        'The architectural breakthrough is **Change Data Capture (CDC)** (or incremental batch extraction): capture inserts, updates, and deletes from Postgres WAL and write them into columnar **Delta Lake** tables.',
        'Now analysts, data scientists, and dashboards query a Photon-powered SQL Warehouse across **orders + Stripe + clickstream** in seconds—with zero load on production checkout.',
      ],
      whatChanged: [
        'Connected Postgres WAL CDC feed directly into Bronze/Silver Delta tables',
        'Enabled multi-source joins across SaaS, events, and operational data',
        'BI latency dropped from 12.1 minutes to 3.8 seconds',
      ],
      kpis: [
        { label: 'CHECKOUT P95', value: '3.2 ms', tone: 'good', note: 'Zero BI load' },
        { label: 'BI QUERY TIME', value: '3.8 s', tone: 'good', note: '190× faster' },
        { label: 'SOURCES JOINED', value: '12+ systems', tone: 'good' },
        { label: 'STORAGE COST', value: '$0.023 / GB', tone: 'good', note: 'Object storage' },
      ],
      code: {
        language: 'sql',
        title: 'Fast unified OLAP query on Databricks SQL',
        snippet: `SELECT o.region, c.tier, SUM(o.amount_usd) AS revenue
FROM commerce.silver.orders o
JOIN commerce.silver.dim_customer c ON o.customer_id = c.customer_id
WHERE o.order_date >= '2024-01-01'
GROUP BY 1, 2; -- Vectorized Photon scan in 3.8 s`,
      },
      diagram: {
        boundaries: [
          { id: 'b-lh', label: 'Databricks Lakehouse (OLAP)', x: 435, y: 78, w: 425, h: 315, tone: 'sage' },
        ],
        nodes: [
          { id: 'pg', label: 'Postgres OLTP', sublabel: 'Row-major · 3 ms', shape: 'cylinder', tone: 'sky', x: 145, y: 245, w: 140, h: 36, badge: 'PROTECTED', badgeTone: 'sage' },
          { id: 'cdc', label: 'CDC Pipeline', sublabel: 'WAL incremental', shape: 'diamond', tone: 'amber', x: 345, y: 245, w: 122, h: 30 },
          { id: 'dl', label: 'Delta Lake', sublabel: 'Columnar Parquet', shape: 'grid', tone: 'sage', x: 565, y: 245, w: 142, h: 36, badge: '40× LESS I/O', badgeTone: 'sage' },
          { id: 'wh', label: 'SQL Warehouse', sublabel: 'Photon · 3.8 s', shape: 'hexagon', tone: 'sage', x: 770, y: 175, w: 132, h: 32 },
          { id: 'ml', label: 'ML & AI', sublabel: 'Same copy', shape: 'hexagon', tone: 'lavender', x: 770, y: 315, w: 132, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'pg', to: 'cdc', color: 'amber', label: 'WAL', packets: 2 },
          { id: 'e2', from: 'cdc', to: 'dl', color: 'blue', packets: 2 },
          { id: 'e3', from: 'dl', to: 'wh', color: 'green', packets: 3 },
          { id: 'e4', from: 'dl', to: 'ml', color: 'purple', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Incremental change feed' },
          { color: 'green', label: 'Fast columnar BI query' },
          { color: 'purple', label: 'Shared ML table read' },
        ],
      },
    },
    {
      id: 'oltp-olap-matrix',
      shortTitle: 'When to pick each',
      headline: 'Right-sizing every workload between operational DBs and the Lakehouse',
      paragraphs: [
        'Great data engineers pair both worlds rather than forcing one engine to do everything. Use **OLTP** for live application state, shopping carts, and sub-10 ms user logins. Use **OLAP (Delta Lakehouse)** for historical analysis, cross-domain reporting, batch/streaming pipelines, and ML training.',
      ],
      examTip: 'Remember: Databricks is an analytical Lakehouse (OLAP + AI). For serving single-key millisecond lookups back to apps, sync Gold features to Online Tables / Lakebase.',
      kpis: [
        { label: 'OLTP TARGET', value: '< 10 ms', tone: 'default', note: 'Single row CRUD' },
        { label: 'OLAP TARGET', value: '1–10 s', tone: 'good', note: 'Billions of rows' },
        { label: 'RETENTION', value: 'Years (S3)', tone: 'good', note: 'Low $/TB' },
        { label: 'BRIDGE', value: 'CDC + Reverse', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'q', label: 'Query Pattern?', sublabel: 'Architecture rule', shape: 'diamond', tone: 'lavender', x: 165, y: 245, w: 140, h: 34 },
          { id: 'oltp', label: 'OLTP DB', sublabel: 'Row · B-Tree · ACID tx', shape: 'cylinder', tone: 'sky', x: 485, y: 160, w: 168, h: 34, badge: 'USER-FACING APPS', badgeTone: 'sky' },
          { id: 'olap', label: 'Delta Lakehouse', sublabel: 'Columnar · Photon', shape: 'grid', tone: 'sage', x: 485, y: 330, w: 168, h: 34, badge: 'BI · ML · HISTORY', badgeTone: 'sage' },
          { id: 'sync', label: 'Online Sync', sublabel: 'Closed loop', shape: 'hexagon', tone: 'lavender', x: 775, y: 245, w: 138, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 'q', to: 'oltp', color: 'blue', label: '1 row CRUD', packets: 2 },
          { id: 'e2', from: 'q', to: 'olap', color: 'green', label: 'Bulk scan', packets: 2 },
          { id: 'e3', from: 'olap', to: 'sync', color: 'purple', dashed: true, label: 'Features', packets: 1 },
          { id: 'e4', from: 'oltp', to: 'sync', color: 'blue', dashed: true, label: 'CDC', packets: 1 },
        ],
        legend: [
          { color: 'blue', label: 'Operational state path' },
          { color: 'green', label: 'Analytical Lakehouse path' },
          { color: 'purple', label: 'Bi-directional sync' },
        ],
      },
    },
  ],
};
