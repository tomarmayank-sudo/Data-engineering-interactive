import { FullLesson } from '../../types/schema';

export const m01WarehouseLakeLakehouse: FullLesson = {
  id: 'm01-l4',
  moduleNumber: '01',
  moduleTitle: 'DE Foundations & Modeling',
  lessonNumber: 4,
  totalInModule: 4,
  title: 'Data Warehouse vs Data Lake vs Lakehouse',
  subtitle: 'See why the fragile two-tier Warehouse + Lake split gave way to one open, ACID-governed Lakehouse for BI, streaming, and AI.',
  duration: '9 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'The strengths and closed-format lock-in of traditional Enterprise Data Warehouses',
    'Why early Data Lakes turned into unreliable “data swamps” without ACID logs',
    'The hidden cost and drift of maintaining two-tier Lake → Warehouse ETL copies',
    'How the Lakehouse unifies cheap object storage, open formats, ACID, and governance',
    'Why BI SQL and Mosaic AI / ML benefit from querying one single copy of data',
  ],
  steps: [
    {
      id: 'classic-warehouse',
      shortTitle: 'Data Warehouse',
      headline: 'Classic warehouses give crisp SQL & ACID—at steep cost and rigid schemas',
      paragraphs: [
        'Traditional Data Warehouses (Teradata, Oracle Exadata, early cloud MPP warehouses) bundled compute and proprietary storage together. Business analysts loved fast SQL, ACID commits, and governance.',
        'The cracks showed when companies needed **raw JSON, images, audio, streaming telemetry, or ML training**: proprietary formats locked data in, schema-on-write slowed onboarding, and storing petabytes became prohibitively expensive.',
      ],
      kpis: [
        { label: 'SQL & ACID', value: 'Strong ✓', tone: 'good' },
        { label: 'UNSTRUCTURED / AI', value: 'Poor', tone: 'bad', note: 'Tables only' },
        { label: 'STORAGE FORMAT', value: 'Proprietary', tone: 'warn', note: 'Vendor lock-in' },
        { label: 'COST AT PB', value: 'Very High', tone: 'bad' },
      ],
      diagram: {
        nodes: [
          { id: 'erp', label: 'ERP / SQL DBs', sublabel: 'Structured only', shape: 'cylinder', tone: 'sky', x: 165, y: 185, w: 140, h: 32 },
          { id: 'raw', label: 'PDFs / Logs / ML', sublabel: 'Rejected!', shape: 'stack', tone: 'coral', x: 165, y: 315, w: 140, h: 30, badge: 'NOT SUPPORTED', badgeTone: 'coral' },
          { id: 'dw', label: 'Proprietary DW', sublabel: 'Closed format', shape: 'cylinder', tone: 'amber', x: 515, y: 245, w: 160, h: 40, badge: '$$$ STORAGE', badgeTone: 'amber' },
          { id: 'bi', label: 'BI Reports', sublabel: 'Fast SQL ✓', shape: 'hexagon', tone: 'sage', x: 785, y: 245, w: 128, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'erp', to: 'dw', color: 'blue', packets: 2 },
          { id: 'e2', from: 'raw', to: 'dw', color: 'red', dashed: true, label: 'Blocked', packets: 1 },
          { id: 'e3', from: 'dw', to: 'bi', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Structured ETL load' },
          { color: 'red', label: 'Unsupported raw/ML data' },
          { color: 'green', label: 'SQL BI query' },
        ],
      },
    },
    {
      id: 'data-lake-swamp',
      shortTitle: 'Data Lake swamp',
      headline: 'Early Data Lakes solved cost & variety—but lost reliability and governance',
      paragraphs: [
        'Organizations dumped everything—CSV, JSON, Parquet, images—onto cheap cloud object storage (S3/ADLS/GCS). Great for ML flexibility and petabyte storage pricing.',
        'Without a transaction log or central catalog, failed jobs left half-written directories, duplicate records piled up, and no BI tool wanted to query it directly.',
      ],
      whatChanged: [
        'Moved raw structured + unstructured files onto low-cost object storage',
        'Lost ACID guarantees, time travel, and fine-grained RBAC governance',
      ],
      kpis: [
        { label: 'STORAGE COST', value: '$0.023 / GB', tone: 'good', note: 'Cheap S3/ADLS' },
        { label: 'DATA TYPES', value: 'All formats', tone: 'good' },
        { label: 'ACID RELIABILITY', value: 'None', tone: 'bad', note: 'Data swamp risk' },
        { label: 'BI PERFORMANCE', value: 'Slow', tone: 'bad' },
      ],
      diagram: {
        boundaries: [
          { id: 'b-sw', label: 'Ungoverned Object Storage', x: 280, y: 78, w: 350, h: 315, tone: 'coral' },
        ],
        nodes: [
          { id: 's1', label: 'JSON Drops', shape: 'block', tone: 'amber', x: 135, y: 175, w: 120, h: 28 },
          { id: 's2', label: 'Logs + PDFs', shape: 'stack', tone: 'amber', x: 135, y: 315, w: 120, h: 28 },
          { id: 'lk', label: 'Raw Data Lake', sublabel: 'No _delta_log · no ACL', shape: 'grid', tone: 'coral', x: 455, y: 245, w: 168, h: 38, badge: 'SWAMP RISK', badgeTone: 'coral', pulse: true },
          { id: 'bi', label: 'BI Dashboards', sublabel: 'Stale / corrupt', shape: 'hexagon', tone: 'coral', x: 775, y: 245, w: 132, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 's1', to: 'lk', color: 'amber', packets: 2 },
          { id: 'e2', from: 's2', to: 'lk', color: 'amber', packets: 2 },
          { id: 'e3', from: 'lk', to: 'bi', color: 'red', dashed: true, label: 'Unreliable', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Unvalidated raw drops' },
          { color: 'red', label: 'Corrupt / slow BI read' },
        ],
      },
    },
    {
      id: 'two-tier-fragility',
      shortTitle: 'Two-tier ETL tax',
      headline: 'Chaining a Lake AND a Warehouse doubled costs, copies, and drift',
      paragraphs: [
        'For a decade, enterprises ran BOTH: land data in a Data Lake for ML, then run brittle nightly ETL jobs to copy a subset into a Data Warehouse for BI dashboards.',
        'Every failure broke sync between the two platforms—resulting in two sets of numbers (“Finance says $4.2M, ML model predicts on $3.9M”), double storage bills, and duplicated security policies.',
      ],
      whatChanged: [
        'Added duplicated nightly ETL hop from Lake into Data Warehouse',
        'Created two diverging security models and out-of-sync data copies',
      ],
      kpis: [
        { label: 'DATA COPIES', value: '2×–3×', tone: 'bad', note: 'Staleness & drift' },
        { label: 'ETL FAILURE MODES', value: 'High', tone: 'bad' },
        { label: 'GOVERNANCE', value: 'Fragmented', tone: 'bad', note: '2 ACL systems' },
        { label: 'TOTAL COST', value: 'Doubled', tone: 'bad' },
      ],
      diagram: {
        nodes: [
          { id: 'lk', label: 'Data Lake (S3)', sublabel: 'Copy #1 (ML)', shape: 'grid', tone: 'sky', x: 185, y: 245, w: 145, h: 36 },
          { id: 'etl', label: 'Fragile ETL', sublabel: 'Nightly sync breaks', shape: 'diamond', tone: 'coral', x: 425, y: 245, w: 138, h: 32, badge: 'DRIFT RISK', badgeTone: 'coral', pulse: true },
          { id: 'dw', label: 'Warehouse', sublabel: 'Copy #2 (BI)', shape: 'cylinder', tone: 'amber', x: 665, y: 175, w: 140, h: 34 },
          { id: 'ml', label: 'ML Pipelines', sublabel: 'Different metrics!', shape: 'hexagon', tone: 'lavender', x: 665, y: 320, w: 140, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'lk', to: 'etl', color: 'red', label: 'Duplicate copy', packets: 3 },
          { id: 'e2', from: 'etl', to: 'dw', color: 'amber', packets: 2 },
          { id: 'e3', from: 'lk', to: 'ml', color: 'purple', dashed: true, packets: 1 },
        ],
        legend: [
          { color: 'red', label: 'Expensive sync & drift hop' },
          { color: 'amber', label: 'Delayed warehouse copy' },
          { color: 'purple', label: 'Isolated ML read' },
        ],
      },
    },
    {
      id: 'lakehouse-layer-cake',
      shortTitle: 'The Lakehouse',
      headline: 'The Lakehouse puts ACID metadata & governance directly on cloud storage',
      paragraphs: [
        'Instead of copying data out of object storage, the **Data Lakehouse** adds a thin **Metadata & Transaction Layer (Delta Lake)** plus **Unified Governance (Unity Catalog)** right on top of cheap open-format Parquet files.',
        'You get Data Warehouse reliability, SQL speed, and fine-grained security **with** Data Lake economics and native support for streaming, PDFs, and AI.',
      ],
      keyInsight: 'Lakehouse = Cheap open object storage + ACID transaction log (Delta/Iceberg) + Central Governance (Unity Catalog) + Elastic engines (Photon SQL & Spark).',
      whatChanged: [
        'Eliminated the separate warehouse copy and brittle sync ETL',
        'Layered Delta Lake `_delta_log` and Unity Catalog directly over S3/ADLS',
      ],
      kpis: [
        { label: 'DATA COPIES', value: '1× single', tone: 'good', note: 'Zero drift' },
        { label: 'ACID + TIME TRAVEL', value: 'Built-in ✓', tone: 'good' },
        { label: 'OPEN FORMAT', value: 'Parquet / Delta', tone: 'good', note: 'No lock-in' },
        { label: 'GOV. PLANE', value: 'Unity Catalog', tone: 'good' },
      ],
      diagram: {
        boundaries: [
          { id: 'b-lh', label: 'Unified Data Lakehouse Architecture', x: 115, y: 68, w: 690, h: 342, tone: 'sage' },
        ],
        nodes: [
          { id: 's3', label: 'Cloud Object Store', sublabel: 'Parquet + Volumes', shape: 'cylinder', tone: 'sky', x: 460, y: 340, w: 185, h: 32, badge: 'LOW $/TB', badgeTone: 'sky' },
          { id: 'dl', label: 'Delta Lake Log', sublabel: 'ACID · Stats · DVs', shape: 'block', tone: 'sage', x: 460, y: 255, w: 185, h: 30 },
          { id: 'uc', label: 'Unity Catalog', sublabel: 'RBAC · Masks · Lineage', shape: 'block', tone: 'lavender', x: 460, y: 170, w: 185, h: 30, badge: 'ONE ACL MODEL', badgeTone: 'lavender' },
          { id: 'bi', label: 'SQL Warehouses', sublabel: 'Photon BI', shape: 'hexagon', tone: 'sage', x: 220, y: 170, w: 132, h: 32 },
          { id: 'ml', label: 'Spark + Mosaic AI', sublabel: 'ETL & RAG', shape: 'hexagon', tone: 'lavender', x: 700, y: 170, w: 136, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'bi', to: 'uc', color: 'green', packets: 2 },
          { id: 'e2', from: 'ml', to: 'uc', color: 'purple', packets: 2 },
          { id: 'e3', from: 'uc', to: 'dl', color: 'purple', packets: 2 },
          { id: 'e4', from: 'dl', to: 's3', color: 'blue', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Direct BI SQL access' },
          { color: 'purple', label: 'Governed metadata & AI' },
          { color: 'blue', label: 'Open Parquet storage I/O' },
        ],
      },
    },
    {
      id: 'multi-persona-single-copy',
      shortTitle: 'One copy, all teams',
      headline: 'BI, Streaming, ML, and GenAI all share the exact same live Delta tables',
      paragraphs: [
        'Because Delta Lake supports batch SQL, Structured Streaming, Python DataFrames, and Change Data Feed (for Vector Search RAG) over a single directory, every persona works off the exact same metrics.',
        'And with **Delta UniForm**, even external Iceberg engines (Trino, Snowflake, BigQuery) read that same copy with zero extra ETL.',
      ],
      kpis: [
        { label: 'BI + ML METRIC DRIFT', value: '0%', tone: 'good', note: 'Single source' },
        { label: 'INTEROPERABILITY', value: 'Delta + Iceberg', tone: 'good', note: 'UniForm' },
        { label: 'INGESTION', value: 'Batch + Stream', tone: 'good' },
        { label: 'TCO SAVINGS', value: '40–60%', tone: 'good', note: 'vs two-tier' },
      ],
      code: {
        language: 'sql',
        title: 'One Lakehouse table serving SQL, ML & Iceberg readers',
        snippet: `CREATE TABLE prod.gold.customer_ltv
CLUSTER BY (region, segment)
TBLPROPERTIES ('delta.universalFormat.enabledFormats' = 'iceberg')
AS SELECT customer_id, region, segment, SUM(amount_usd) AS ltv
FROM prod.silver.orders GROUP BY 1, 2, 3;`,
      },
      diagram: {
        nodes: [
          { id: 'tbl', label: 'prod.gold.orders', sublabel: 'Single Delta copy', shape: 'cylinder', tone: 'sage', x: 455, y: 245, w: 158, h: 40, badge: 'SINGLE TRUTH', badgeTone: 'sage' },
          { id: 'p1', label: 'BI / Dashboards', sublabel: 'Serverless SQL', shape: 'hexagon', tone: 'sky', x: 165, y: 155, w: 138, h: 30 },
          { id: 'p2', label: 'Data Engineers', sublabel: 'Lakeflow DLT', shape: 'hexagon', tone: 'sage', x: 165, y: 335, w: 138, h: 30 },
          { id: 'p3', label: 'ML / Vector RAG', sublabel: 'Feature Store', shape: 'hexagon', tone: 'lavender', x: 755, y: 155, w: 142, h: 30 },
          { id: 'p4', label: 'External Engines', sublabel: 'UniForm Iceberg', shape: 'block', tone: 'amber', x: 755, y: 335, w: 142, h: 30 },
        ],
        edges: [
          { id: 'e1', from: 'tbl', to: 'p1', color: 'blue', packets: 2 },
          { id: 'e2', from: 'p2', to: 'tbl', color: 'green', packets: 2 },
          { id: 'e3', from: 'tbl', to: 'p3', color: 'purple', packets: 2 },
          { id: 'e4', from: 'tbl', to: 'p4', color: 'amber', dashed: true, packets: 1 },
        ],
        legend: [
          { color: 'green', label: 'Incremental ETL writer' },
          { color: 'blue', label: 'SQL BI reader' },
          { color: 'purple', label: 'ML / AI reader' },
          { color: 'amber', label: 'Zero-copy Iceberg share' },
        ],
      },
    },
    {
      id: 'lakehouse-summary',
      shortTitle: 'Scorecard recap',
      headline: 'Side-by-side comparison for interviews & Databricks Associate exams',
      paragraphs: [
        'Remember the three pillars when explaining why the Lakehouse wins: **openness** (Parquet/Delta/Iceberg with zero lock-in), **reliability** (ACID transactions + Time Travel + DVs), and **unification** (structured tables + unstructured Volumes under one Unity Catalog plane).',
      ],
      examTip: 'On the Associate exam, Databricks emphasizes that the Lakehouse eliminates the two-tier copy between Data Lakes and Data Warehouses while supporting BI, Streaming, and ML directly on cloud object storage.',
      kpis: [
        { label: 'WAREHOUSE', value: 'Closed BI', tone: 'warn', note: 'High cost' },
        { label: 'DATA LAKE', value: 'Cheap Raw', tone: 'warn', note: 'No ACID' },
        { label: 'LAKEHOUSE', value: 'Best of Both', tone: 'good', note: 'Open + ACID' },
        { label: 'GOVERNANCE', value: 'Unity Catalog', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'dw', label: 'Data Warehouse', sublabel: 'ACID · $$$ · Closed', shape: 'cylinder', tone: 'amber', x: 185, y: 245, w: 148, h: 34 },
          { id: 'dl', label: 'Data Lake', sublabel: 'Cheap · Open · Raw', shape: 'grid', tone: 'sky', x: 455, y: 245, w: 148, h: 34 },
          { id: 'lh', label: 'Lakehouse', sublabel: 'ACID + Open + AI', shape: 'hexagon', tone: 'sage', x: 735, y: 245, w: 158, h: 38, badge: 'MODERN STANDARD', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'dw', to: 'dl', color: 'amber', dashed: true, label: '+ Openness', packets: 1 },
          { id: 'e2', from: 'dl', to: 'lh', color: 'green', label: '+ Delta & UC', packets: 3 },
        ],
        legend: [
          { color: 'green', label: 'Unified Lakehouse evolution' },
        ],
      },
    },
  ],
};
