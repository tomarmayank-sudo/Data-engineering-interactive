import { FullLesson } from '../../types/schema';

export const m05MedallionArchitecture: FullLesson = {
  id: 'm05-l1',
  moduleNumber: '05',
  moduleTitle: 'Medallion & Transformations',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'Medallion Architecture (Bronze, Silver, Gold)',
  subtitle: 'Transform messy raw JSON drops into cleansed deduplicated Silver entities and fast business-ready Gold aggregates.',
  duration: '10 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'Why dumping raw, cleaned, and BI-aggregated logic into one job creates fragile pipelines',
    'Bronze layer: immutable raw payload storage with ingestion audit metadata',
    'Silver layer: type casting, null filtering, deduplication, and entity conformance',
    'Gold layer: business-level Star Schemas & pre-aggregated KPI tables',
    'How replayability lets you fix Silver/Gold bugs without re-calling source APIs',
  ],
  steps: [
    {
      id: 'monolith-spaghetti',
      shortTitle: 'Fragile monolith',
      headline: 'Transforming raw API JSON straight into BI dashboards destroys replayability',
      paragraphs: [
        'Many early pipelines parse JSON, join 5 lookup tables, filter bad rows, and compute monthly totals in one giant script writing directly to a single `dashboard_sales` table.',
        'When Finance spots a currency-conversion bug 3 weeks later, the raw original payloads are gone—you have to re-pull gigabytes from rate-limited upstream APIs.',
      ],
      kpis: [
        { label: 'REPLAYABILITY', value: 'None', tone: 'bad', note: 'Raw data lost' },
        { label: 'DEBUGGING', value: 'Hard', tone: 'bad', note: '1 giant script' },
        { label: 'BAD ROWS', value: 'Mixed into BI', tone: 'bad' },
        { label: 'SLA RECOVERY', value: '6+ hrs', tone: 'bad' },
      ],
      diagram: {
        nodes: [
          { id: 'raw', label: 'Raw JSON API', sublabel: 'Nested + messy', shape: 'stack', tone: 'amber', x: 145, y: 245, w: 138, h: 32 },
          { id: 'mono', label: 'One Giant Job', sublabel: 'Parse+Join+Filter+Agg', shape: 'hexagon', tone: 'coral', x: 455, y: 245, w: 168, h: 38, badge: 'NO CHECKPOINT', badgeTone: 'coral', pulse: true },
          { id: 'bi', label: 'BI Dashboard', sublabel: 'Buggy totals!', shape: 'cylinder', tone: 'coral', x: 775, y: 245, w: 138, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 'raw', to: 'mono', color: 'amber', packets: 2 },
          { id: 'e2', from: 'mono', to: 'bi', color: 'red', label: 'Irreversible', packets: 3, speed: 'fast' },
        ],
        legend: [
          { color: 'amber', label: 'Unparsed raw source payload' },
          { color: 'red', label: 'Unrecoverable coupled transform' },
        ],
      },
    },
    {
      id: 'bronze-raw-landing',
      shortTitle: 'Bronze layer',
      headline: 'Bronze keeps an immutable, append-only copy of every raw event + audit metadata',
      paragraphs: [
        'In the **Bronze** layer, you never drop bad rows or rename nested fields aggressively. Land the raw payload as-is into Delta Lake using Auto Loader, appending only helpful metadata columns: `_metadata.file_path`, `ingested_at`, and `_rescued_data`.',
        'Bronze is your permanent **source of truth archive**—if downstream business logic ever changes, you simply reprocess from Bronze instead of begging upstream teams to re-send data.',
      ],
      keyInsight: 'Rule for Bronze: keep fidelity close to 100% of the source system. Defer cleaning, joins, and filtering to Silver.',
      whatChanged: [
        'Persisted raw immutable JSON payloads into `bronze.orders_raw`',
        'Stamped `_metadata.file_path` and `current_timestamp()` for lineage',
        'Captured unexpected schema drift in `_rescued_data`',
      ],
      kpis: [
        { label: 'BRONZE FIDELITY', value: '100% raw', tone: 'good', note: 'Append-only' },
        { label: 'AUDIT TRAIL', value: 'Complete ✓', tone: 'good' },
        { label: 'DUPLICATES', value: 'Allowed here', tone: 'warn', note: 'Cleaned in Silver' },
        { label: 'REPLAYABLE', value: 'Instant', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Bronze table with ingestion lineage metadata',
        snippet: `CREATE OR REFRESH STREAMING TABLE commerce.bronze.orders_raw
AS SELECT
  *,
  _metadata.file_path AS source_file,
  current_timestamp() AS ingested_at
FROM STREAM read_files('/Volumes/raw/orders/', format => 'json');`,
      },
      diagram: {
        boundaries: [
          { id: 'b-bz', label: 'Bronze Layer (Raw History)', x: 325, y: 78, w: 320, h: 315, tone: 'amber' },
        ],
        nodes: [
          { id: 'api', label: 'JSON / Kafka', sublabel: 'Raw payloads', shape: 'stack', tone: 'amber', x: 145, y: 245, w: 138, h: 32 },
          { id: 'bz', label: 'bronze.orders', sublabel: 'Append-only + audit', shape: 'cylinder', tone: 'amber', x: 485, y: 245, w: 158, h: 40, badge: 'IMMUTABLE RAW', badgeTone: 'amber' },
          { id: 'meta', label: '_metadata', sublabel: 'file + ingested_at', shape: 'block', tone: 'lavender', x: 765, y: 245, w: 142, h: 30 },
        ],
        edges: [
          { id: 'e1', from: 'api', to: 'bz', color: 'amber', label: 'Auto Loader', packets: 3 },
          { id: 'e2', from: 'meta', to: 'bz', color: 'purple', dashed: true, label: 'Stamp', packets: 1 },
        ],
        legend: [
          { color: 'amber', label: 'Append-only raw event flow' },
          { color: 'purple', label: 'Lineage audit columns' },
        ],
      },
    },
    {
      id: 'silver-cleansing',
      shortTitle: 'Silver layer',
      headline: 'Silver deduplicates, enforces types, and conforms entities across domains',
      paragraphs: [
        'Moving from **Bronze → Silver** turns raw event logs into clean, trustworthy **enterprise tables**. Here you cast string timestamps to `TIMESTAMP`, flatten nested JSON structs, remove duplicate retries by `order_id`, and standardize currency/country codes.',
        'Data scientists and ad-hoc analysts love querying Silver directly because it holds fine-grained row-level history without duplicates or corrupt values.',
      ],
      whatChanged: [
        'Deduplicated duplicate webhook deliveries on `order_id`',
        'Parsed ISO timestamps and enforced positive `amount_usd`',
        'Routed malformed records cleanly to a quarantine table',
      ],
      kpis: [
        { label: 'DUPLICATES', value: '0%', tone: 'good', note: 'Deduplicated' },
        { label: 'SCHEMA', value: 'Strictly typed', tone: 'good' },
        { label: 'BAD ROWS', value: 'Quarantined', tone: 'warn', note: '0.4% isolated' },
        { label: 'GRANULARITY', value: 'Row-level', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Clean, typed, deduplicated Silver transformation',
        snippet: `CREATE OR REFRESH MATERIALIZED VIEW commerce.silver.orders AS
SELECT
  order_id,
  customer_id,
  CAST(event_ts AS TIMESTAMP) AS order_ts,
  UPPER(currency) AS currency,
  CAST(amount AS DECIMAL(12,2)) AS amount_usd
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY ingested_at DESC) AS rn
  FROM commerce.bronze.orders_raw
) WHERE rn = 1 AND amount > 0;`,
      },
      diagram: {
        boundaries: [
          { id: 'b-sv', label: 'Silver Layer (Validated Entities)', x: 350, y: 74, w: 480, h: 330, tone: 'sky' },
        ],
        nodes: [
          { id: 'bz', label: 'bronze.orders', sublabel: 'Raw + dupes', shape: 'cylinder', tone: 'amber', x: 145, y: 245, w: 136, h: 34 },
          { id: 'cl', label: 'Clean & Dedup', sublabel: 'Cast · filter · join', shape: 'hexagon', tone: 'sky', x: 455, y: 245, w: 148, h: 36, badge: 'QUALITY GATE', badgeTone: 'sky' },
          { id: 'sv', label: 'silver.orders', sublabel: 'Clean atomic rows', shape: 'cylinder', tone: 'sky', x: 715, y: 175, w: 142, h: 34, badge: 'TRUSTED ✓', badgeTone: 'sage' },
          { id: 'qr', label: 'orders_quarantine', sublabel: '0.4% bad rows', shape: 'block', tone: 'amber', x: 715, y: 325, w: 148, h: 28 },
        ],
        edges: [
          { id: 'e1', from: 'bz', to: 'cl', color: 'amber', packets: 3 },
          { id: 'e2', from: 'cl', to: 'sv', color: 'green', label: 'Valid 99.6%', packets: 3 },
          { id: 'e3', from: 'cl', to: 'qr', color: 'amber', dashed: true, label: '0.4%', packets: 1 },
        ],
        legend: [
          { color: 'amber', label: 'Raw input / quarantined rows' },
          { color: 'green', label: 'Clean validated Silver rows' },
        ],
      },
    },
    {
      id: 'gold-aggregates',
      shortTitle: 'Gold layer',
      headline: 'Gold shapes clean Silver rows into fast business-ready Star Schemas & KPIs',
      paragraphs: [
        'Executive dashboards shouldn’t scan billions of raw line items on every page load. The **Gold** layer pre-joins Silver tables into **Star Schemas**, daily KPI rollups, and ML feature tables tailored to exact business questions.',
        'Gold tables are small, fast, heavily governed with Unity Catalog column descriptions, and optimized with Liquid Clustering.',
      ],
      whatChanged: [
        'Added Gold rollup `gold.daily_revenue_by_region` from Silver orders',
        'Cut executive BI dashboard latency from 42 s down to 0.9 s',
      ],
      kpis: [
        { label: 'BI QUERY TIME', value: '0.9 s', tone: 'good', note: '46× faster' },
        { label: 'METRIC LOGIC', value: 'Centralized', tone: 'good', note: '1 definition' },
        { label: 'SCAN SIZE', value: '18 MB', tone: 'good', note: 'vs 42 GB raw' },
        { label: 'CONSUMERS', value: 'BI · Exec · ML', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Business-ready Gold revenue mart',
        snippet: `CREATE TABLE commerce.gold.daily_revenue_by_region
CLUSTER BY (order_date, region) AS
SELECT
  CAST(order_ts AS DATE) AS order_date,
  region,
  COUNT(DISTINCT order_id) AS total_orders,
  SUM(amount_usd) AS gross_revenue_usd
FROM commerce.silver.orders
GROUP BY 1, 2;`,
      },
      diagram: {
        nodes: [
          { id: 'bz', label: 'Bronze', sublabel: 'Raw JSON Delta', shape: 'cylinder', tone: 'amber', x: 135, y: 245, w: 124, h: 32 },
          { id: 'sv', label: 'Silver', sublabel: 'Conformed rows', shape: 'cylinder', tone: 'sky', x: 345, y: 245, w: 128, h: 34 },
          { id: 'gd', label: 'Gold Marts', sublabel: 'Daily KPIs + Star', shape: 'cylinder', tone: 'sage', x: 565, y: 245, w: 136, h: 38, badge: '0.9 s BI', badgeTone: 'sage' },
          { id: 'bi', label: 'Dashboards', sublabel: 'Power BI / SQL', shape: 'hexagon', tone: 'sage', x: 785, y: 175, w: 128, h: 30 },
          { id: 'ml', label: 'ML Features', sublabel: 'Churn model', shape: 'hexagon', tone: 'lavender', x: 785, y: 315, w: 128, h: 30 },
        ],
        edges: [
          { id: 'e1', from: 'bz', to: 'sv', color: 'amber', label: 'Clean', packets: 2 },
          { id: 'e2', from: 'sv', to: 'gd', color: 'blue', label: 'Aggregate', packets: 2 },
          { id: 'e3', from: 'gd', to: 'bi', color: 'green', packets: 3 },
          { id: 'e4', from: 'gd', to: 'ml', color: 'purple', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Bronze raw stream' },
          { color: 'blue', label: 'Silver conformed transform' },
          { color: 'green', label: 'Gold BI consumption' },
          { color: 'purple', label: 'Gold ML feature read' },
        ],
      },
    },
    {
      id: 'replay-from-bronze',
      shortTitle: 'Bug replayability',
      headline: 'When business logic changes, reprocess Silver & Gold safely from Bronze',
      paragraphs: [
        'Suppose Finance discovers EU VAT tax should be subtracted from `net_revenue` for all 2026 orders. Because **Bronze stayed untouched and immutable**, you fix one SQL expression in Silver and rebuild Silver + Gold in minutes—zero API rate limits, zero lost history.',
      ],
      whatChanged: [
        'Fixed tax calculation rule in Silver SQL without touching Bronze',
        'Rebuilt Silver & Gold cleanly from immutable Bronze history',
      ],
      kpis: [
        { label: 'BRONZE RE-INGEST', value: '0 API calls', tone: 'good', note: 'Untouched!' },
        { label: 'FIX + REBUILD', value: '4.5 min', tone: 'good', note: 'Was 6+ hrs' },
        { label: 'DOWNTIME', value: '0 s', tone: 'good', note: 'Delta ACID swap' },
        { label: 'TIME TRAVEL', value: 'Roll back ok', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'bz', label: 'Bronze Archive', sublabel: 'Untouched 2026', shape: 'cylinder', tone: 'amber', x: 165, y: 245, w: 145, h: 36, badge: 'SOURCE SAFE', badgeTone: 'sage' },
          { id: 'sv', label: 'Silver v2', sublabel: 'VAT fix applied', shape: 'cylinder', tone: 'sky', x: 455, y: 245, w: 142, h: 36, badge: 'REBUILT 4.5 m', badgeTone: 'sky' },
          { id: 'gd', label: 'Gold v2', sublabel: 'Accurate net_rev', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 142, h: 36, badge: 'ACID SWAP ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'bz', to: 'sv', color: 'blue', label: 'Replay', packets: 3 },
          { id: 'e2', from: 'sv', to: 'gd', color: 'green', label: 'Refresh', packets: 3 },
        ],
        callouts: [
          { id: 'c1', x: 300, y: 332, title: 'Why Medallion Pays Off', lines: ['Fix logic bugs in minutes', 'Zero upstream API re-extraction'], tone: 'sage' },
        ],
        legend: [
          { color: 'blue', label: 'Replay from Bronze' },
          { color: 'green', label: 'Atomic Gold rebuild' },
        ],
      },
    },
    {
      id: 'medallion-governance',
      shortTitle: 'Layer governance',
      headline: 'Align Unity Catalog schemas & access directly to Bronze, Silver, and Gold',
      paragraphs: [
        'In Unity Catalog, each layer becomes a clean schema (`commerce_prod.bronze`, `commerce_prod.silver`, `commerce_prod.gold`). Data Engineers write to all three; Data Scientists read Silver & Gold; BI analysts read **only Gold**—zero chance of querying unvalidated Bronze junk.',
      ],
      examTip: 'Remember: Medallion is a **logical** design pattern, not a rigid rule requiring exactly 3 hops. Simple tables can skip Silver if no cleansing is needed, or add a “Platinum” serving layer for external Delta Shares.',
      kpis: [
        { label: 'BRONZE ACCESS', value: 'DE / Platform', tone: 'default' },
        { label: 'SILVER ACCESS', value: 'DE + ML Sci', tone: 'default' },
        { label: 'GOLD ACCESS', value: 'BI + All Org', tone: 'good' },
        { label: 'SCHEMA NAMES', value: '3 UC schemas', tone: 'good' },
      ],
      diagram: {
        boundaries: [
          { id: 'b-uc', label: 'Catalog: commerce_prod', x: 105, y: 74, w: 710, h: 325, tone: 'lavender' },
        ],
        nodes: [
          { id: 'bz', label: 'bronze.*', sublabel: 'DE Service Prin.', shape: 'cylinder', tone: 'amber', x: 245, y: 245, w: 138, h: 36, badge: 'RESTRICTED', badgeTone: 'amber' },
          { id: 'sv', label: 'silver.*', sublabel: 'DE + ML Teams', shape: 'cylinder', tone: 'sky', x: 460, y: 245, w: 138, h: 36, badge: 'CURATED', badgeTone: 'sky' },
          { id: 'gd', label: 'gold.*', sublabel: 'BI + Execs', shape: 'cylinder', tone: 'sage', x: 675, y: 245, w: 138, h: 36, badge: 'PUBLIC ORG', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'bz', to: 'sv', color: 'blue', packets: 2 },
          { id: 'e2', from: 'sv', to: 'gd', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Schema promotion flow' },
          { color: 'green', label: 'Certified BI consumption' },
        ],
      },
    },
  ],
};
