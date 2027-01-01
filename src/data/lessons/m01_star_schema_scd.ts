import { FullLesson } from '../../types/schema';

export const m01StarSchemaScd: FullLesson = {
  id: 'm01-l2',
  moduleNumber: '01',
  moduleTitle: 'DE Foundations & Modeling',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Star Schema, Snowflake & SCD Type 1/2',
  subtitle: 'Model clean analytical facts and dimensions—and animate SCD Type 2 history rows updating atomically via Delta MERGE.',
  duration: '12 min',
  difficulty: 'Beginner',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Why flat normalized OLTP schemas cause painful 12-way joins in BI tools',
    'How Star Schema separates measurable Facts from descriptive Dimensions',
    'When Snowflake normalization helps vs hurts query performance',
    'SCD Type 1 (overwrite in place) vs SCD Type 2 (preserve full history)',
    'How to implement atomic SCD Type 2 updates using effective_start, effective_end, is_current, and Delta MERGE',
  ],
  steps: [
    {
      id: 'normalized-pain',
      shortTitle: 'Normalized OLTP',
      headline: 'Normalized 3NF schemas prevent duplicates—but force 12-way BI joins',
      paragraphs: [
        'In OLTP databases, data is normalized into Third Normal Form (`orders` → `order_items` → `products` → `subcategories` → `categories` → `departments`) so renaming a category only updates 1 row.',
        'For BI analysts, querying revenue by department forces expensive multi-hop joins across tiny lookup tables every single time.',
      ],
      kpis: [
        { label: 'JOINS / QUERY', value: '11 joins', tone: 'bad', note: 'Slow & error-prone' },
        { label: 'MODEL STYLE', value: '3NF (OLTP)', tone: 'warn' },
        { label: 'ANALYST EASE', value: 'Low', tone: 'bad' },
        { label: 'QUERY TIME', value: '38 s', tone: 'warn' },
      ],
      diagram: {
        nodes: [
          { id: 'ord', label: 'orders', shape: 'cylinder', tone: 'sky', x: 130, y: 245, w: 112, h: 30 },
          { id: 'li', label: 'line_items', shape: 'block', tone: 'amber', x: 280, y: 175, w: 115, h: 26 },
          { id: 'prd', label: 'products', shape: 'block', tone: 'amber', x: 435, y: 245, w: 115, h: 26 },
          { id: 'sub', label: 'subcat', shape: 'block', tone: 'coral', x: 590, y: 175, w: 108, h: 26 },
          { id: 'cat', label: 'category', shape: 'block', tone: 'coral', x: 715, y: 295, w: 108, h: 26, pulse: true },
          { id: 'dpt', label: 'dept', shape: 'block', tone: 'coral', x: 825, y: 195, w: 92, h: 26 },
        ],
        edges: [
          { id: 'e1', from: 'ord', to: 'li', color: 'amber', packets: 2 },
          { id: 'e2', from: 'li', to: 'prd', color: 'amber', packets: 2 },
          { id: 'e3', from: 'prd', to: 'sub', color: 'red', packets: 2 },
          { id: 'e4', from: 'sub', to: 'cat', color: 'red', packets: 2 },
          { id: 'e5', from: 'cat', to: 'dpt', color: 'red', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Chained OLTP join hop' },
          { color: 'red', label: 'Excessive Snowflake/3NF depth' },
        ],
      },
    },
    {
      id: 'star-schema',
      shortTitle: 'Star Schema',
      headline: 'One central Fact table surrounded by wide, friendly Dimension tables',
      paragraphs: [
        'A **Star Schema** puts numerical events (`fact_sales`: `qty`, `amount_usd`, foreign keys) in the center, and denormalized descriptive attributes (`dim_customer`, `dim_product`, `dim_store`, `dim_date`) directly around it—only **1 join hop away**.',
        'Star Schema shines with Spark Broadcast Joins because dimension tables are small enough to broadcast cleanly into executor RAM.',
      ],
      keyInsight: 'Always define the **grain** of a Fact table first (e.g., “one row per order line item”)—mixing grains causes double-counting bugs.',
      whatChanged: [
        'Flattened category/department attributes into `dim_product`',
        'Cut join depth from 11 hops down to 1 hop from `fact_sales`',
        'Unlocked instant Broadcast Hash Joins in Databricks SQL',
      ],
      kpis: [
        { label: 'JOINS / QUERY', value: '1–3 hops', tone: 'good', note: 'Direct star join' },
        { label: 'BROADCAST FIT', value: 'Dims <10 MB', tone: 'good' },
        { label: 'QUERY TIME', value: '2.4 s', tone: 'good', note: '15× faster' },
        { label: 'BI CLARITY', value: 'High', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Clean Gold Star Schema query',
        snippet: `SELECT d.year, p.department, c.tier, SUM(f.amount_usd) AS rev
FROM gold.fact_sales f
JOIN gold.dim_date d     ON f.date_sk = d.date_sk
JOIN gold.dim_product p  ON f.product_sk = p.product_sk
JOIN gold.dim_customer c ON f.customer_sk = c.customer_sk
GROUP BY 1, 2, 3;`,
      },
      diagram: {
        boundaries: [
          { id: 'b-star', label: 'Gold Layer · Star Schema', x: 185, y: 72, w: 550, h: 335, tone: 'sage' },
        ],
        nodes: [
          { id: 'fact', label: 'fact_sales', sublabel: '1 row / line item', shape: 'cylinder', tone: 'sage', x: 460, y: 242, w: 150, h: 42, badge: 'CENTRAL FACT', badgeTone: 'sage' },
          { id: 'dc', label: 'dim_customer', sublabel: 'tier · region', shape: 'block', tone: 'sky', x: 265, y: 155, w: 132, h: 28 },
          { id: 'dp', label: 'dim_product', sublabel: 'cat · dept flat', shape: 'block', tone: 'sky', x: 655, y: 155, w: 132, h: 28 },
          { id: 'ds', label: 'dim_store', sublabel: 'city · format', shape: 'block', tone: 'sky', x: 265, y: 335, w: 132, h: 28 },
          { id: 'dd', label: 'dim_date', sublabel: 'fiscal calendar', shape: 'block', tone: 'lavender', x: 655, y: 335, w: 132, h: 28 },
        ],
        edges: [
          { id: 'e1', from: 'dc', to: 'fact', color: 'blue', label: '1 hop', packets: 2 },
          { id: 'e2', from: 'dp', to: 'fact', color: 'blue', label: '1 hop', packets: 2 },
          { id: 'e3', from: 'ds', to: 'fact', color: 'blue', packets: 2 },
          { id: 'e4', from: 'dd', to: 'fact', color: 'purple', packets: 1 },
        ],
        legend: [
          { color: 'blue', label: 'Single-hop broadcastable dimension' },
          { color: 'purple', label: 'Conformed date dimension' },
        ],
      },
    },
    {
      id: 'star-vs-snowflake',
      shortTitle: 'Star vs Snowflake',
      headline: 'Snowflake saves tiny disk bytes—Star saves huge join time',
      paragraphs: [
        'In a **Snowflake Schema**, dimensions are split into sub-tables (`dim_product` → `dim_category` → `dim_brand`) to remove repeated text strings.',
        'With modern **Parquet Dictionary Encoding**, repeating `"Electronics"` costs almost **zero extra disk bytes** inside a wide Star dimension. Therefore, Star Schema almost always wins on Lakehouse engines.',
      ],
      whatChanged: [
        'Compared storage footprint under Parquet Dictionary Encoding',
        'Star Schema kept sub-2s queries with virtually identical file size',
      ],
      kpis: [
        { label: 'STAR DISK SIZE', value: '14 MB', tone: 'good', note: 'Dict encoded!' },
        { label: 'SNOWFLAKE SIZE', value: '12 MB', tone: 'default', note: 'Only 2 MB less' },
        { label: 'BI JOINS', value: 'Star: 1 vs 4', tone: 'good' },
        { label: 'WINNER', value: 'Star Schema', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 's', label: 'Star dim_product', sublabel: '14 MB Dict Parquet', shape: 'grid', tone: 'sage', x: 245, y: 245, w: 165, h: 36, badge: 'RECOMMENDED', badgeTone: 'sage' },
          { id: 'sn1', label: 'dim_product', sublabel: 'IDs only', shape: 'block', tone: 'amber', x: 575, y: 170, w: 128, h: 26 },
          { id: 'sn2', label: 'dim_category', sublabel: 'Extra join', shape: 'block', tone: 'amber', x: 575, y: 245, w: 128, h: 26 },
          { id: 'sn3', label: 'dim_brand', sublabel: 'Extra join', shape: 'block', tone: 'amber', x: 575, y: 320, w: 128, h: 26 },
          { id: 'bi', label: 'Extra Shuffle', sublabel: 'Not worth 2 MB', shape: 'hexagon', tone: 'coral', x: 790, y: 245, w: 125, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'sn1', to: 'sn2', color: 'amber', packets: 1 },
          { id: 'e2', from: 'sn2', to: 'sn3', color: 'amber', packets: 1 },
          { id: 'e3', from: 'sn2', to: 'bi', color: 'red', packets: 2 },
        ],
        callouts: [
          { id: 'c1', x: 145, y: 332, title: 'Why Parquet Changed This', lines: ['Repeated strings compress 10×', 'Flattening dims is nearly free'], tone: 'sage' },
        ],
        legend: [
          { color: 'amber', label: 'Snowflake sub-dimension chain' },
          { color: 'red', label: 'Unnecessary join cost' },
        ],
      },
    },
    {
      id: 'scd-type-1',
      shortTitle: 'SCD Type 1',
      headline: 'SCD Type 1 overwrites attributes in place—fast, simple, no history',
      paragraphs: [
        'What happens when customer `c_101` moves from `"Free"` to `"Enterprise"`? With **SCD Type 1**, you simply overwrite the row in `dim_customer`.',
        'Type 1 is ideal for typo corrections (`"Nw York"` → `"New York"`) or attributes where history doesn’t matter—but it **rewrites the past**: last year’s orders suddenly appear to come from an Enterprise customer.',
      ],
      kpis: [
        { label: 'ROW COUNT', value: '1 / customer', tone: 'default' },
        { label: 'HISTORY KEPT', value: 'None', tone: 'warn', note: 'Overwrites past' },
        { label: 'BEST FOR', value: 'Typo fixes', tone: 'good' },
        { label: 'DELTA OP', value: 'Simple MERGE', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'SCD Type 1 overwrite in place',
        snippet: `MERGE INTO gold.dim_customer t
USING updates s ON t.customer_id = s.customer_id
WHEN MATCHED THEN UPDATE SET t.tier = s.tier, t.city = s.city
WHEN NOT MATCHED THEN INSERT *;`,
      },
      diagram: {
        nodes: [
          { id: 'old', label: 'c_101 · Free', sublabel: 'Before update', shape: 'block', tone: 'neutral', x: 185, y: 245, w: 145, h: 32, dimmed: true },
          { id: 'm', label: 'MERGE Overwrite', sublabel: 'Type 1', shape: 'diamond', tone: 'amber', x: 460, y: 245, w: 145, h: 34 },
          { id: 'new', label: 'c_101 · Enterprise', sublabel: 'Old tier LOST!', shape: 'cylinder', tone: 'amber', x: 745, y: 245, w: 162, h: 36, badge: 'NO HISTORY', badgeTone: 'amber' },
        ],
        edges: [
          { id: 'e1', from: 'old', to: 'm', color: 'amber', packets: 2 },
          { id: 'e2', from: 'm', to: 'new', color: 'amber', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Destructive in-place overwrite' },
        ],
      },
    },
    {
      id: 'scd-type-2-schema',
      shortTitle: 'SCD Type 2 rows',
      headline: 'SCD Type 2 preserves history with effective_start, effective_end & is_current',
      paragraphs: [
        'For revenue attribution and compliance audits, Finance needs to know what tier `c_101` held **on the day they bought**. **SCD Type 2** adds a surrogate key (`customer_sk`) plus three history columns:',
        '`effective_start` (when this version began), `effective_end` (`NULL` or `9999-12-31` if active), and `is_current` (`true` for the latest row only).',
      ],
      keyInsight: 'Fact tables join on the **surrogate key** (`customer_sk`), never the natural business key (`customer_id`), so historical facts always point to the exact version active at purchase time.',
      whatChanged: [
        'Added surrogate key `customer_sk` separating versions of `c_101`',
        'Tracked `effective_start`, `effective_end`, and `is_current` flags',
      ],
      kpis: [
        { label: 'ACTIVE ROW', value: 'is_current=true', tone: 'good' },
        { label: 'KEY TYPE', value: 'Surrogate SK', tone: 'good' },
        { label: 'HISTORY KEPT', value: '100% full', tone: 'good' },
        { label: 'POINT-IN-TIME', value: 'Accurate ✓', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'cur', label: 'SK=1 · c_101', sublabel: 'Free · is_current=true', shape: 'block', tone: 'sage', x: 310, y: 245, w: 185, h: 36, badge: '2026-01-01 → NULL', badgeTone: 'sage' },
          { id: 'evt', label: 'Upgrade Event', sublabel: '2026-10-15: Enterprise', shape: 'hexagon', tone: 'sky', x: 685, y: 245, w: 175, h: 34, badge: 'INCOMING CHANGE', badgeTone: 'sky' },
        ],
        edges: [
          { id: 'e1', from: 'evt', to: 'cur', color: 'blue', label: 'Triggers Type 2 split', packets: 2 },
        ],
        callouts: [
          { id: 'c1', x: 220, y: 335, title: 'Table Schema Columns', lines: ['customer_sk | customer_id | tier', 'effective_start | effective_end | is_current'], tone: 'lavender' },
        ],
        legend: [
          { color: 'blue', label: 'Incoming dimension attribute change' },
        ],
      },
    },
    {
      id: 'scd-type-2-merge',
      shortTitle: 'SCD2 MERGE anim',
      headline: 'Watch one atomic MERGE expire the old row AND insert the new row',
      paragraphs: [
        'In Delta Lake, you update SCD Type 2 in a **single atomic transaction** using the staged-key `MERGE` pattern: duplicate the changed row with `merge_key = customer_id` (to match and **expire** the old row) and `merge_key = NULL` (to miss and **insert** the brand-new active row).',
        'Row SK=1 gets `effective_end = 2026-10-15` and `is_current = false`. Row SK=2 lands with `effective_start = 2026-10-15`, `effective_end = NULL`, and `is_current = true`.',
      ],
      whatChanged: [
        'Expired old row SK=1 (`effective_end = 2026-10-15`, `is_current = false`)',
        'Inserted new row SK=2 (`effective_start = 2026-10-15`, `is_current = true`)',
        'Both changes committed atomically inside a single `_delta_log` JSON commit',
      ],
      kpis: [
        { label: 'SK=1 (Free)', value: 'is_current=false', tone: 'warn', note: 'Ended 2026-10-15' },
        { label: 'SK=2 (Ent.)', value: 'is_current=true', tone: 'good', note: 'Active now' },
        { label: 'ATOMICITY', value: '1 Delta Commit', tone: 'good' },
        { label: 'PARTIAL STATE', value: '0% possible', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Classic staged-key atomic SCD Type 2 MERGE',
        snippet: `MERGE INTO gold.dim_customer AS t
USING (
  SELECT customer_id AS merge_key, * FROM updates
  UNION ALL
  SELECT NULL AS merge_key, u.* FROM updates u
  JOIN gold.dim_customer d ON u.customer_id = d.customer_id
  WHERE d.is_current = true AND d.tier <> u.tier
) AS s
ON t.customer_id = s.merge_key AND t.is_current = true
WHEN MATCHED AND t.tier <> s.tier THEN
  UPDATE SET t.is_current = false, t.effective_end = s.change_date
WHEN NOT MATCHED THEN
  INSERT (customer_id, tier, effective_start, effective_end, is_current)
  VALUES (s.customer_id, s.tier, s.change_date, NULL, true);`,
      },
      diagram: {
        boundaries: [
          { id: 'b-scd', label: 'Single Atomic Delta Commit', x: 350, y: 74, w: 495, h: 332, tone: 'sage' },
        ],
        nodes: [
          { id: 'u1', label: 'merge_key=c_101', sublabel: 'Branch 1: Match', shape: 'block', tone: 'amber', x: 155, y: 165, w: 145, h: 28 },
          { id: 'u2', label: 'merge_key=NULL', sublabel: 'Branch 2: Insert', shape: 'block', tone: 'sage', x: 155, y: 315, w: 145, h: 28 },
          { id: 'm', label: 'MERGE Engine', sublabel: 'ON cust_id=merge_key', shape: 'diamond', tone: 'lavender', x: 455, y: 245, w: 145, h: 34, badge: 'ATOMIC', badgeTone: 'lavender' },
          { id: 'r1', label: 'SK=1 · Free', sublabel: 'end=Oct 15 · false', shape: 'block', tone: 'amber', x: 705, y: 165, w: 158, h: 34, badge: 'EXPIRED', badgeTone: 'amber' },
          { id: 'r2', label: 'SK=2 · Enterprise', sublabel: 'end=NULL · true', shape: 'block', tone: 'sage', x: 705, y: 315, w: 158, h: 34, badge: 'ACTIVE ✓', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'u1', to: 'm', color: 'amber', label: 'Update', packets: 2 },
          { id: 'e2', from: 'u2', to: 'm', color: 'green', label: 'Insert', packets: 2 },
          { id: 'e3', from: 'm', to: 'r1', color: 'amber', label: 'Expire old', packets: 2 },
          { id: 'e4', from: 'm', to: 'r2', color: 'green', label: 'Insert new', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Close old effective window' },
          { color: 'green', label: 'Open new active row' },
        ],
      },
    },
    {
      id: 'dlt-auto-cdc',
      shortTitle: 'Declarative AUTO CDC',
      headline: 'In Lakeflow DLT, skip hand-written MERGE boilerplate with APPLY CHANGES',
      paragraphs: [
        'Writing staged-key `UNION ALL` MERGE SQL by hand is tricky—especially when CDC events arrive **out of order**. Lakeflow Declarative Pipelines (DLT) handles SCD Type 1 and Type 2 out of the box with `APPLY CHANGES INTO ... STORED AS SCD TYPE 2`.',
        'DLT even retroactively repairs `effective_start` and `effective_end` if a delayed Tuesday event arrives on Thursday!',
      ],
      examTip: 'Remember: `APPLY CHANGES` (now `AUTO CDC`) requires a `SEQUENCE BY` column (timestamp or monotonic LSN) to handle out-of-order CDC arrivals accurately.',
      kpis: [
        { label: 'BOILERPLATE', value: '5 lines SQL', tone: 'good', note: 'vs 40-line MERGE' },
        { label: 'OUT-OF-ORDER', value: 'Handled ✓', tone: 'good' },
        { label: 'SCD MODES', value: 'Type 1 & 2', tone: 'good' },
        { label: 'COLUMNS', value: '__START_AT / END', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Declarative SCD Type 2 in Lakeflow DLT',
        snippet: `CREATE OR REFRESH STREAMING TABLE dim_customer;

APPLY CHANGES INTO LIVE.dim_customer
FROM STREAM(LIVE.bronze_cdc_customers)
KEYS (customer_id)
SEQUENCE BY updated_at
STORED AS SCD TYPE 2;`,
      },
      diagram: {
        nodes: [
          { id: 'cdc', label: 'CDC Stream', sublabel: 'Out-of-order OK', shape: 'stack', tone: 'amber', x: 165, y: 245, w: 145, h: 32 },
          { id: 'dlt', label: 'AUTO CDC', sublabel: 'SEQUENCE BY ts', shape: 'hexagon', tone: 'sky', x: 455, y: 245, w: 148, h: 36, badge: 'SCD TYPE 2', badgeTone: 'sage' },
          { id: 'dim', label: 'dim_customer', sublabel: '__START_AT / __END_AT', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 155, h: 38, badge: 'AUTO MANAGED', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'cdc', to: 'dlt', color: 'amber', packets: 2 },
          { id: 'e2', from: 'dlt', to: 'dim', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Unordered CDC stream' },
          { color: 'green', label: 'Ordered SCD Type 2 history' },
        ],
      },
    },
  ],
};
