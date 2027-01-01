import { FullLesson } from '../../types/schema';

export const m01RowVsColumnar: FullLesson = {
  id: 'm01-l3',
  moduleNumber: '01',
  moduleTitle: 'DE Foundations & Modeling',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'Row vs Columnar & Parquet',
  subtitle: 'How columnar layout, row-group statistics, encoding, and predicate pushdown cut analytical I/O by 98%.',
  duration: '10 min',
  difficulty: 'Beginner',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Why row-oriented CSV/JSON forces full table scans on wide analytical tables',
    'How Apache Parquet organizes data into Row Groups and Column Chunks',
    'How min/max statistics skip irrelevant files before reading payload bytes',
    'Why Dictionary and Run-Length Encoding shrink storage by 5–10x',
    'How Spark pushes WHERE filters straight into the Parquet reader',
  ],
  steps: [
    {
      id: 'csv-full-scan',
      shortTitle: 'CSV full scan',
      headline: 'Every byte gets read—even when you only need one column',
      paragraphs: [
        'Suppose you want the sum of revenue for Q4 across a 1 TB table of 50 columns. In a row-oriented format like CSV or JSON, every column of a row sits side by side on disk.',
        'To read just `amount_usd` and `order_date`, the compute engine still has to stream all 48 unused columns (addresses, notes, user agents) across the network and parse text commas into numbers.',
      ],
      keyInsight: 'Analytical queries usually read 3–6 columns out of 50+. Row formats pay 100% of the I/O and CPU parsing tax to discard 90% of the data.',
      kpis: [
        { label: 'BYTES SCANNED', value: '1,024 GB', tone: 'bad', note: '100% of table' },
        { label: 'COLUMNS USED', value: '2 / 50', tone: 'warn', note: '96% wasted I/O' },
        { label: 'QUERY TIME', value: '14.2 min', tone: 'bad' },
        { label: 'STORAGE SIZE', value: '1,024 GB', tone: 'bad', note: 'Uncompressed text' },
      ],
      code: {
        language: 'sql',
        title: 'Simple aggregate triggers a full CSV scan',
        snippet: `SELECT SUM(amount_usd) AS q4_revenue
FROM csv.\`s3://lake/raw_orders_csv/\`
WHERE order_date >= '2026-10-01';`,
      },
      diagram: {
        boundaries: [
          { id: 'b-store', label: 'Object Storage (Row CSV)', x: 50, y: 80, w: 340, h: 310, tone: 'coral' },
        ],
        nodes: [
          { id: 'r1', label: 'Row 1–10M', sublabel: '50 cols packed', shape: 'block', tone: 'coral', x: 220, y: 155, w: 185, h: 28, badge: 'READ 100%', badgeTone: 'coral', pulse: true },
          { id: 'r2', label: 'Row 10M–20M', sublabel: '50 cols packed', shape: 'block', tone: 'coral', x: 220, y: 245, w: 185, h: 28 },
          { id: 'r3', label: 'Row 20M–30M', sublabel: '50 cols packed', shape: 'block', tone: 'coral', x: 220, y: 335, w: 185, h: 28 },
          { id: 'eng', label: 'Spark Reader', sublabel: 'Parse text → drop 48 cols', shape: 'hexagon', tone: 'sky', x: 640, y: 240, w: 150, h: 38, badge: 'CPU 96%', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e1', from: 'r1', to: 'eng', color: 'red', label: '340 GB', speed: 'fast', packets: 3 },
          { id: 'e2', from: 'r2', to: 'eng', color: 'red', label: '342 GB', speed: 'fast', packets: 3 },
          { id: 'e3', from: 'r3', to: 'eng', color: 'red', label: '342 GB', speed: 'fast', packets: 3 },
        ],
        callouts: [
          { id: 'c1', x: 520, y: 78, title: 'Wasted I/O', lines: ['Reads customer_note, ua, ip...', 'Discards 48 of 50 columns'], tone: 'coral', anchorTo: { x: 640, y: 195 } },
        ],
        legend: [
          { color: 'red', label: 'Unused bytes streamed over network' },
        ],
      },
    },
    {
      id: 'parquet-column-pruning',
      shortTitle: 'Column pruning',
      headline: 'Apache Parquet flips the layout so you only touch needed columns',
      paragraphs: [
        'Parquet stores each column contiguously inside a file. When your query asks for `order_date` and `amount_usd`, Spark issues HTTP byte-range GET requests strictly for those two column chunks.',
        'The remaining 48 columns stay completely untouched on S3/ADLS—zero network transfer, zero parsing overhead.',
      ],
      whatChanged: [
        'Replaced row-major CSV layout with column-major Parquet chunks',
        'Spark now skips 48 irrelevant columns using footer byte offsets',
        'Bytes scanned plunged from 1,024 GB to 41 GB immediately',
      ],
      kpis: [
        { label: 'BYTES SCANNED', value: '41 GB', tone: 'good', note: '-96% I/O' },
        { label: 'COLUMNS USED', value: '2 / 50', tone: 'good', note: '48 skipped' },
        { label: 'QUERY TIME', value: '58 s', tone: 'good', note: '14x faster' },
        { label: 'STORAGE SIZE', value: '280 GB', tone: 'good', note: 'Binary typed' },
      ],
      code: {
        language: 'python',
        title: 'Convert raw CSV to columnar Parquet/Delta',
        snippet: `(spark.read.option("header", True).csv("s3://lake/raw_orders_csv/")
  .write.format("parquet")
  .save("s3://lake/orders_parquet/"))`,
      },
      diagram: {
        boundaries: [
          { id: 'b-pq', label: 'Parquet File (Column Chunks)', x: 50, y: 80, w: 390, h: 310, tone: 'sage' },
        ],
        nodes: [
          { id: 'c-date', label: 'order_date', sublabel: 'Column chunk', shape: 'grid', tone: 'sage', x: 155, y: 185, w: 125, h: 34, badge: 'READ', badgeTone: 'sage' },
          { id: 'c-amt', label: 'amount_usd', sublabel: 'Column chunk', shape: 'grid', tone: 'sage', x: 155, y: 300, w: 125, h: 34, badge: 'READ', badgeTone: 'sage' },
          { id: 'c-note', label: 'notes / ua', sublabel: '40 cols skipped', shape: 'grid', tone: 'neutral', x: 340, y: 185, w: 120, h: 34, dimmed: true },
          { id: 'c-addr', label: 'addresses', sublabel: '8 cols skipped', shape: 'grid', tone: 'neutral', x: 340, y: 300, w: 120, h: 34, dimmed: true },
          { id: 'eng', label: 'Spark Reader', sublabel: 'Reads 2 offsets only', shape: 'hexagon', tone: 'sky', x: 675, y: 242, w: 150, h: 38, badge: 'I/O -96%', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'c-date', to: 'eng', color: 'green', label: '14 GB', packets: 2 },
          { id: 'e2', from: 'c-amt', to: 'eng', color: 'green', label: '27 GB', packets: 2 },
        ],
        callouts: [
          { id: 'f1', x: 530, y: 84, title: 'Parquet Footer', lines: ['Stores byte offset + schema', 'Direct range-GET requests'], tone: 'sky', anchorTo: { x: 675, y: 196 } },
        ],
        legend: [
          { color: 'green', label: 'Selected column chunks only' },
        ],
      },
    },
    {
      id: 'row-group-stats',
      shortTitle: 'Row group stats',
      headline: 'Min/max statistics in the footer skip entire Row Groups before reading',
      paragraphs: [
        'Each Parquet file is horizontally sliced into Row Groups (typically 128 MB each). In the file footer, Parquet records the `min`, `max`, and `null_count` of every column inside each Row Group.',
        'When your query asks for `order_date >= "2026-10-01"`, Spark inspects the tiny footer metadata first. Any Row Group whose `max(order_date)` is earlier than October 1st is skipped completely.',
      ],
      keyInsight: 'Reading a 4 KB footer avoids downloading 128 MB of payload bytes—this is called data skipping.',
      whatChanged: [
        'Parquet footer metadata inspected prior to scanning chunks',
        'Row Groups 1 & 2 pruned because max(order_date) < 2026-10-01',
        'Only Row Group 3 (Q4 data) is fetched across the network',
      ],
      kpis: [
        { label: 'BYTES SCANNED', value: '11 GB', tone: 'good', note: 'Q4 slice only' },
        { label: 'ROW GROUPS SKIPPED', value: '3 / 4', tone: 'good', note: 'Via min/max' },
        { label: 'QUERY TIME', value: '19 s', tone: 'good' },
        { label: 'FOOTER READ', value: '4 KB', tone: 'default' },
      ],
      diagram: {
        boundaries: [
          { id: 'b-rg', label: 'Parquet File · 3 Row Groups', x: 45, y: 80, w: 380, h: 315, tone: 'sky' },
        ],
        nodes: [
          { id: 'rg1', label: 'Row Group 1', sublabel: 'Jan–Mar 2026', shape: 'stack', tone: 'neutral', x: 235, y: 145, w: 155, h: 30, badge: 'SKIPPED', badgeTone: 'neutral', dimmed: true },
          { id: 'rg2', label: 'Row Group 2', sublabel: 'Apr–Sep 2026', shape: 'stack', tone: 'neutral', x: 235, y: 242, w: 155, h: 30, badge: 'SKIPPED', badgeTone: 'neutral', dimmed: true },
          { id: 'rg3', label: 'Row Group 3', sublabel: 'Oct–Dec 2026', shape: 'stack', tone: 'sage', x: 235, y: 342, w: 155, h: 30, badge: 'MATCH ✓', badgeTone: 'sage' },
          { id: 'ft', label: 'File Footer', sublabel: 'min/max stats', shape: 'block', tone: 'lavender', x: 580, y: 155, w: 140, h: 28, badge: '4 KB META', badgeTone: 'lavender' },
          { id: 'eng', label: 'Spark Reader', sublabel: 'Vectorized scan', shape: 'hexagon', tone: 'sky', x: 690, y: 318, w: 145, h: 36 },
        ],
        edges: [
          { id: 'e-meta', from: 'ft', to: 'eng', color: 'purple', label: 'Filter RG3 only', dashed: true, packets: 1 },
          { id: 'e-rg3', from: 'rg3', to: 'eng', color: 'green', label: '11 GB Q4', packets: 3 },
        ],
        callouts: [
          { id: 'c-stats', x: 485, y: 65, title: 'Footer Stats Check', lines: ['RG1 max: 2026-03-31 -> skip', 'RG2 max: 2026-09-30 -> skip', 'RG3 max: 2026-12-31 -> KEEP'], tone: 'lavender', anchorTo: { x: 580, y: 132 } },
        ],
        legend: [
          { color: 'purple', label: 'Metadata statistics lookup' },
          { color: 'green', label: 'Matching Row Group payload' },
        ],
      },
    },
    {
      id: 'encoding-compression',
      shortTitle: 'Dict & RLE encoding',
      headline: 'Similar values sit together—so compression crushes them 8× smaller',
      paragraphs: [
        'In a row file, `"US"`, `"2026-10-12"`, `"49.99"`, and a long JSON note sit side by side—very low repetition, hard to compress.',
        'In a columnar file, every value in a column shares the exact same type and repeats frequently. Parquet applies **Dictionary Encoding** (replacing `"United States"` with integer `0`) and **Run-Length Encoding** (storing `0 × 50,000` instead of fifty thousand zeros), then wraps the result in Snappy or Zstd compression.',
      ],
      whatChanged: [
        'Applied Dictionary Encoding + RLE on repetitive categorical columns',
        'Wrapped encoded column pages with Zstd/Snappy compression',
        'Footprint dropped from 280 GB to 132 GB (87% smaller than CSV)',
      ],
      kpis: [
        { label: 'BYTES SCANNED', value: '5.2 GB', tone: 'good' },
        { label: 'COMPRESSION', value: '7.8×', tone: 'good', note: 'vs raw CSV' },
        { label: 'QUERY TIME', value: '9.4 s', tone: 'good' },
        { label: 'STORAGE SIZE', value: '132 GB', tone: 'good', note: 'Snappy / Zstd' },
      ],
      examTip: 'Databricks defaults to Snappy for fast decompression during scans. For cold archival tables, Zstd gives ~20–30% smaller files with slightly higher write CPU.',
      diagram: {
        nodes: [
          { id: 'raw', label: 'Raw Column', sublabel: 'US, US, US, US, CA...', shape: 'block', tone: 'amber', x: 160, y: 245, w: 145, h: 34, badge: '100 MB', badgeTone: 'amber' },
          { id: 'dict', label: 'Dictionary', sublabel: '0="US", 1="CA"', shape: 'block', tone: 'sky', x: 405, y: 170, w: 135, h: 28 },
          { id: 'rle', label: 'RLE Pages', sublabel: '(0 × 4), (1 × 1)', shape: 'block', tone: 'sky', x: 405, y: 315, w: 135, h: 28 },
          { id: 'zstd', label: 'Snappy / Zstd', sublabel: 'Page compression', shape: 'cylinder', tone: 'sage', x: 695, y: 245, w: 145, h: 38, badge: '12.8 MB', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'raw', to: 'dict', color: 'blue', label: 'Map strings', packets: 2 },
          { id: 'e2', from: 'raw', to: 'rle', color: 'blue', label: 'Collapse runs', packets: 2 },
          { id: 'e3', from: 'dict', to: 'zstd', color: 'green', packets: 2 },
          { id: 'e4', from: 'rle', to: 'zstd', color: 'green', packets: 2 },
        ],
        callouts: [
          { id: 'c-enc', x: 545, y: 78, title: 'Why Columnar Wins', lines: ['Homogeneous types compress 8×', 'Vectorized CPU decodes ints fast'], tone: 'sage', anchorTo: { x: 695, y: 205 } },
        ],
        legend: [
          { color: 'blue', label: 'Encoding transform' },
          { color: 'green', label: 'Compact compressed page' },
        ],
      },
    },
    {
      id: 'predicate-pushdown',
      shortTitle: 'Predicate pushdown',
      headline: 'Catalyst pushes filters down into the storage reader itself',
      paragraphs: [
        'Without pushdown, the reader deserializes all rows, builds Spark DataFrame objects, and only then throws away non-matching rows in a `Filter` stage.',
        'With **Predicate Pushdown**, Spark’s Catalyst optimizer hands `order_date >= "2026-10-01"` directly to the Parquet reader—combining column pruning, min/max Row Group skipping, and page-level filtering into one vectorized pass.',
      ],
      whatChanged: [
        'WHERE predicate pushed straight into Parquet scan operator',
        'Avoided deserializing non-matching rows into JVM/Photon memory',
        'Query completes in 4.1 seconds scanning only 5.2 GB (99.5% reduction vs CSV)',
      ],
      kpis: [
        { label: 'BYTES SCANNED', value: '5.2 GB', tone: 'good', note: '99.5% less I/O' },
        { label: 'ROWS SKIPPED', value: '75%', tone: 'good', note: 'Before decode' },
        { label: 'QUERY TIME', value: '4.1 s', tone: 'good', note: '208× faster' },
        { label: 'CACHE HIT', value: 'Warm', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Confirm PushedFilters in the physical plan',
        snippet: `EXPLAIN SELECT SUM(amount_usd)
FROM parquet.\`s3://lake/orders_parquet/\`
WHERE order_date >= '2026-10-01';
-- Look for: PushedFilters: [GreaterThanOrEqual(order_date,2026-10-01)]`,
      },
      diagram: {
        boundaries: [
          { id: 'b-opt', label: 'Catalyst Optimized Scan', x: 55, y: 80, w: 790, h: 310, tone: 'sage' },
        ],
        nodes: [
          { id: 'q', label: 'SQL Query', sublabel: 'WHERE date >= Q4', shape: 'block', tone: 'lavender', x: 165, y: 235, w: 135, h: 32 },
          { id: 'cat', label: 'Catalyst', sublabel: 'PushedFilters', shape: 'hexagon', tone: 'sky', x: 375, y: 235, w: 130, h: 36, badge: 'PUSH DOWN', badgeTone: 'sky' },
          { id: 'pq', label: 'Parquet Reader', sublabel: 'Prunes cols + RGs', shape: 'grid', tone: 'sage', x: 590, y: 235, w: 145, h: 34, badge: '5.2 GB', badgeTone: 'sage' },
          { id: 'out', label: 'SUM(amount)', sublabel: '4.1 s result', shape: 'cylinder', tone: 'sage', x: 770, y: 235, w: 110, h: 34, badge: '208×', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'q', to: 'cat', color: 'purple', label: 'AST', packets: 1 },
          { id: 'e2', from: 'cat', to: 'pq', color: 'blue', label: 'date >= Q4', packets: 2 },
          { id: 'e3', from: 'pq', to: 'out', color: 'green', label: 'Matching only', packets: 3 },
        ],
        callouts: [
          { id: 'c-next', x: 320, y: 318, title: 'What Parquet Alone Lacks', lines: ['No ACID transactions or rollbacks', 'That is why Delta Lake adds _delta_log'], tone: 'amber' },
        ],
        legend: [
          { color: 'purple', label: 'Logical query plan' },
          { color: 'blue', label: 'Pushed filter predicate' },
          { color: 'green', label: 'Filtered vectorized batch' },
        ],
      },
    },
    {
      id: 'parquet-pitfalls',
      shortTitle: 'When Parquet slows',
      headline: 'Know the limits: too many tiny files & high-cardinality point updates',
      paragraphs: [
        'Parquet shines on large sequential analytical scans (128 MB–1 GB per file). However, Parquet alone suffers from three pain points in real production lakes:',
        '1) **Small files**: streaming 1,000 tiny 20 KB files spends 95% of time opening HTTP connections instead of reading data. 2) **Immutability**: updating one customer row requires rewriting an entire file. 3) **No ACID**: a crashed job leaves half-written corrupted files.',
      ],
      keyInsight: 'Delta Lake builds directly on top of Parquet—keeping 100% of its columnar speed while adding ACID transactions, data skipping stats, and Deletion Vectors.',
      kpis: [
        { label: 'IDEAL FILE SIZE', value: '128–1024 MB', tone: 'good', note: 'Sweet spot' },
        { label: 'POINT UPDATES', value: 'Slow', tone: 'warn', note: 'Needs Delta DVs' },
        { label: 'ACID SUPPORT', value: 'None', tone: 'bad', note: 'Raw Parquet' },
        { label: 'BEST FOR', value: 'OLAP Scans', tone: 'good' },
      ],
      examTip: 'Remember: Parquet is the open storage format inside Delta Lake tables. Every Delta table is a directory of Parquet files plus a `_delta_log/` folder.',
      diagram: {
        nodes: [
          { id: 'pq', label: 'Raw Parquet', sublabel: 'Great columnar I/O', shape: 'grid', tone: 'sky', x: 220, y: 245, w: 145, h: 36, badge: 'BASE FORMAT', badgeTone: 'sky' },
          { id: 'p1', label: 'Tiny Files', sublabel: '100K × 20 KB', shape: 'stack', tone: 'coral', x: 525, y: 140, w: 140, h: 28, badge: 'LIST SLOW', badgeTone: 'coral' },
          { id: 'p2', label: 'No ACID', sublabel: 'Partial writes', shape: 'block', tone: 'coral', x: 525, y: 245, w: 140, h: 28, badge: 'CORRUPT', badgeTone: 'coral' },
          { id: 'p3', label: 'No Updates', sublabel: 'Immutable files', shape: 'block', tone: 'amber', x: 525, y: 350, w: 140, h: 28, badge: 'REWRITE', badgeTone: 'amber' },
          { id: 'dl', label: 'Delta Lake', sublabel: '+ _delta_log', shape: 'cylinder', tone: 'sage', x: 780, y: 245, w: 135, h: 38, badge: 'SOLVES ALL', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'pq', to: 'p1', color: 'red', dashed: true, packets: 1 },
          { id: 'e2', from: 'pq', to: 'p2', color: 'red', dashed: true, packets: 1 },
          { id: 'e3', from: 'pq', to: 'p3', color: 'amber', dashed: true, packets: 1 },
          { id: 'e4', from: 'p1', to: 'dl', color: 'green', packets: 2 },
          { id: 'e5', from: 'p2', to: 'dl', color: 'green', packets: 2 },
          { id: 'e6', from: 'p3', to: 'dl', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'red', label: 'Raw Parquet failure modes' },
          { color: 'green', label: 'Solved by Delta Lake layer' },
        ],
      },
    },
  ],
};
