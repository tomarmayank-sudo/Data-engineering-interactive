import { FullLesson } from '../../types/schema';

export const m08UnityCatalog: FullLesson = {
  id: 'm08-l1',
  moduleNumber: '08',
  moduleTitle: 'Governance & Unity Catalog',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'Unity Catalog & 3-Level Namespace',
  subtitle: 'Centralize permissions, raw file Volumes, PII row filters, column masking, lineage, and Delta Sharing across every workspace.',
  duration: '12 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Why workspace-siloed Hive metastores create permission drift and duplicated data',
    'How one central Unity Catalog metastore governs multiple workspaces per region',
    'The 3-level namespace: `catalog.schema.table` (plus governed `Volumes`)',
    'How dynamic Row Filters & Column Masks protect PII in place',
    'How automatic column-level lineage and Delta Sharing eliminate ETL copies',
  ],
  steps: [
    {
      id: 'siloed-metastores',
      shortTitle: 'Siloed metastores',
      headline: 'Every workspace had its own separate Hive metastore and IAM keys',
      paragraphs: [
        'Without Unity Catalog, Workspace A (Data Engineering), Workspace B (BI Analytics), and Workspace C (ML Science) each kept an isolated Hive metastore, separate user lists, and scattered cloud credentials.',
        'Security teams had to audit permissions three times, analysts couldn’t trace where a dashboard metric came from, and nobody governed raw files like PDFs or CSV drops.',
      ],
      kpis: [
        { label: 'METASTORES', value: '3 isolated', tone: 'bad', note: 'Duplicate ACLs' },
        { label: 'LINEAGE', value: 'None', tone: 'bad', note: 'Blind impact' },
        { label: 'PII AUDIT TIME', value: '2 weeks', tone: 'bad' },
        { label: 'FILE GOVERNANCE', value: 'Raw S3 keys', tone: 'warn' },
      ],
      diagram: {
        nodes: [
          { id: 'w1', label: 'DE Workspace', sublabel: 'Hive Metastore A', shape: 'block', tone: 'coral', x: 175, y: 155, w: 148, h: 30, badge: 'SILOED ACL', badgeTone: 'coral' },
          { id: 'w2', label: 'BI Workspace', sublabel: 'Hive Metastore B', shape: 'block', tone: 'coral', x: 175, y: 255, w: 148, h: 30, badge: 'DRIFTING', badgeTone: 'coral', pulse: true },
          { id: 'w3', label: 'ML Workspace', sublabel: 'Hive Metastore C', shape: 'block', tone: 'amber', x: 175, y: 355, w: 148, h: 30, badge: 'COPIED DATA', badgeTone: 'amber' },
          { id: 'iam', label: 'Scattered IAM', sublabel: 'Hardcoded keys', shape: 'cylinder', tone: 'coral', x: 645, y: 255, w: 150, h: 38, badge: 'AUDIT RISK', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e1', from: 'w1', to: 'iam', color: 'red', dashed: true, packets: 2 },
          { id: 'e2', from: 'w2', to: 'iam', color: 'red', dashed: true, packets: 2 },
          { id: 'e3', from: 'w3', to: 'iam', color: 'amber', dashed: true, packets: 2 },
        ],
        legend: [
          { color: 'red', label: 'Ungoverned / duplicated access path' },
          { color: 'amber', label: 'Drifting permission copy' },
        ],
      },
    },
    {
      id: 'central-metastore',
      shortTitle: 'Central metastore',
      headline: 'One regional Unity Catalog metastore governs every workspace together',
      paragraphs: [
        'Unity Catalog places a **single governance control plane** above all your Databricks workspaces in a cloud region. You grant permissions once—using enterprise SSO groups (`data_engineers`, `finance_analysts`)—and every SQL Warehouse, notebook, and ML cluster enforces the exact same rule.',
        'Raw cloud credentials stay hidden inside **Storage Credentials** and **External Locations**; users never touch S3 secret keys again.',
      ],
      whatChanged: [
        'Consolidated 3 isolated Hive metastores into 1 regional Unity Catalog metastore',
        'Moved IAM role access behind Storage Credentials & External Locations',
        'Unified RBAC enforcement across DE, BI, and ML workspaces',
      ],
      kpis: [
        { label: 'METASTORES', value: '1 unified', tone: 'good', note: 'Single source' },
        { label: 'CREDENTIALS', value: '0 raw keys', tone: 'good', note: 'Central IAM' },
        { label: 'AUDIT LOGS', value: 'Centralized', tone: 'good' },
        { label: 'CROSS-WORKSPACE', value: 'Instant', tone: 'good' },
      ],
      diagram: {
        boundaries: [
          { id: 'b-uc', label: 'Unity Catalog Metastore (Region)', x: 295, y: 72, w: 300, h: 332, tone: 'lavender' },
        ],
        nodes: [
          { id: 'w1', label: 'DE Workspace', sublabel: 'Jobs & DLT', shape: 'hexagon', tone: 'sky', x: 130, y: 155, w: 132, h: 30 },
          { id: 'w2', label: 'BI Workspace', sublabel: 'SQL Warehouses', shape: 'hexagon', tone: 'sky', x: 130, y: 245, w: 132, h: 30 },
          { id: 'w3', label: 'ML Workspace', sublabel: 'Mosaic AI', shape: 'hexagon', tone: 'sky', x: 130, y: 335, w: 132, h: 30 },
          { id: 'uc', label: 'Unity Catalog', sublabel: 'Single RBAC + Audit', shape: 'block', tone: 'lavender', x: 445, y: 245, w: 162, h: 42, badge: 'CENTRAL GOVERNANCE', badgeTone: 'lavender' },
          { id: 's3', label: 'Cloud Storage', sublabel: 'Via Storage Cred', shape: 'cylinder', tone: 'sage', x: 765, y: 245, w: 145, h: 38, badge: 'ZERO KEYS', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'w1', to: 'uc', color: 'purple', packets: 2 },
          { id: 'e2', from: 'w2', to: 'uc', color: 'purple', packets: 2 },
          { id: 'e3', from: 'w3', to: 'uc', color: 'purple', packets: 2 },
          { id: 'e4', from: 'uc', to: 's3', color: 'green', label: 'Short-lived token', packets: 3 },
        ],
        legend: [
          { color: 'purple', label: 'Centralized permission check' },
          { color: 'green', label: 'Vended scoped cloud token' },
        ],
      },
    },
    {
      id: 'three-level-namespace',
      shortTitle: '3-level namespace',
      headline: 'Every table, view, function, and raw file lives at catalog.schema.object',
      paragraphs: [
        'Unity Catalog standardizes naming into three clean levels: **`catalog`** (environment or business domain, e.g., `commerce_prod`), **`schema`** (layer or subdomain, e.g., `silver`), and **`object`** (table, view, model, UDF, or Volume).',
        '**Volumes** are a breakthrough for unstructured data: raw JSON drops, PDFs, audio clips, and streaming checkpoints all sit under `/Volumes/catalog/schema/volume/` with the exact same RBAC as SQL tables.',
      ],
      whatChanged: [
        'Adopted `catalog.schema.table` hierarchy (e.g., `commerce_prod.silver.orders`)',
        'Governed non-tabular files via Unity Catalog Volumes',
        'Enforced hierarchical grants (`USE CATALOG` → `USE SCHEMA` → `SELECT`)',
      ],
      kpis: [
        { label: 'NAMESPACE', value: '3 Levels', tone: 'good', note: 'cat.schema.obj' },
        { label: 'ASSETS COVERED', value: 'Tables + Files', tone: 'good', note: 'Incl. ML models' },
        { label: 'VOLUME PATH', value: '/Volumes/...', tone: 'default' },
        { label: 'GRANT MODEL', value: 'Least-privilege', tone: 'good' },
      ],
      code: {
        language: 'sql',
        title: 'Standard 3-level namespace grants (all 3 required!)',
        snippet: `CREATE CATALOG IF NOT EXISTS commerce_prod;
CREATE SCHEMA IF NOT EXISTS commerce_prod.silver;
CREATE VOLUME IF NOT EXISTS commerce_prod.raw.landing;

GRANT USE CATALOG ON CATALOG commerce_prod TO analysts;
GRANT USE SCHEMA ON SCHEMA commerce_prod.silver TO analysts;
GRANT SELECT ON TABLE commerce_prod.silver.orders TO analysts;`,
      },
      examTip: 'Classic Databricks Associate exam question: granting `SELECT` on a table is NOT enough—the user ALSO needs `USE CATALOG` on the parent catalog and `USE SCHEMA` on the parent schema!',
      diagram: {
        nodes: [
          { id: 'cat', label: 'commerce_prod', sublabel: 'Level 1 · Catalog', shape: 'block', tone: 'lavender', x: 165, y: 245, w: 148, h: 34, badge: 'USE CATALOG', badgeTone: 'lavender' },
          { id: 'sch', label: 'silver', sublabel: 'Level 2 · Schema', shape: 'block', tone: 'sky', x: 425, y: 185, w: 138, h: 30, badge: 'USE SCHEMA', badgeTone: 'sky' },
          { id: 'raw', label: 'raw', sublabel: 'Level 2 · Schema', shape: 'block', tone: 'amber', x: 425, y: 315, w: 138, h: 30 },
          { id: 'tbl', label: 'orders', sublabel: 'Delta Table', shape: 'cylinder', tone: 'sage', x: 725, y: 145, w: 135, h: 30, badge: 'SELECT', badgeTone: 'sage' },
          { id: 'fn', label: 'fn_mask_email', sublabel: 'SQL UDF', shape: 'hexagon', tone: 'lavender', x: 725, y: 240, w: 135, h: 28 },
          { id: 'vol', label: '/Volumes/landing', sublabel: 'JSON · PDF · chk', shape: 'stack', tone: 'amber', x: 725, y: 335, w: 145, h: 30, badge: 'READ VOLUME', badgeTone: 'amber' },
        ],
        edges: [
          { id: 'e1', from: 'cat', to: 'sch', color: 'purple', packets: 2 },
          { id: 'e2', from: 'cat', to: 'raw', color: 'amber', packets: 1 },
          { id: 'e3', from: 'sch', to: 'tbl', color: 'green', packets: 2 },
          { id: 'e4', from: 'sch', to: 'fn', color: 'purple', packets: 1 },
          { id: 'e5', from: 'raw', to: 'vol', color: 'amber', packets: 2 },
        ],
        legend: [
          { color: 'purple', label: 'Catalog & function hierarchy' },
          { color: 'green', label: 'Tabular Delta access' },
          { color: 'amber', label: 'Governed Volume files' },
        ],
      },
    },
    {
      id: 'row-filters-column-masks',
      shortTitle: 'Row filters & masks',
      headline: 'Protect PII in one table instead of maintaining 10 duplicated views',
      paragraphs: [
        'Suppose EU analysts may only see EU customers, and only the Compliance team may see raw email addresses or SSNs. Traditionally, teams created dozens of brittle shadow copies.',
        'Unity Catalog attaches SQL **Row Filters** and **Column Masks** directly to the base table. Every query—whether from Power BI, Photon SQL, or PySpark—automatically filters rows and redacts PII at read time.',
      ],
      whatChanged: [
        'Attached `fn_region_filter` to isolate EU vs US rows dynamically',
        'Attached `fn_mask_email` to redact PII for non-privileged roles',
        'Eliminated duplicated masked table copies completely',
      ],
      kpis: [
        { label: 'TABLE COPIES', value: '1×', tone: 'good', note: 'No shadow copies' },
        { label: 'PII EXPOSURE', value: '0 rows', tone: 'good', note: 'Masked on read' },
        { label: 'ENFORCEMENT', value: 'SQL + PySpark', tone: 'good' },
        { label: 'POLICY LOC', value: 'Central UC', tone: 'default' },
      ],
      code: {
        language: 'sql',
        title: 'Dynamic Column Mask & Row Filter',
        snippet: `CREATE FUNCTION governance.fn_mask_email(email STRING)
RETURN CASE WHEN is_account_group_member('pii_admins') THEN email
            ELSE CONCAT('***@', SPLIT(email, '@')[1]) END;

ALTER TABLE commerce_prod.silver.customers
ALTER COLUMN email SET MASK governance.fn_mask_email;`,
      },
      diagram: {
        nodes: [
          { id: 'tbl', label: 'Base Customers', sublabel: 'US + EU + raw email', shape: 'cylinder', tone: 'sky', x: 155, y: 245, w: 145, h: 36 },
          { id: 'pol', label: 'UC Policy Engine', sublabel: 'Row Filter + Mask', shape: 'diamond', tone: 'lavender', x: 435, y: 245, w: 145, h: 36, badge: 'ENFORCED', badgeTone: 'lavender' },
          { id: 'eu', label: 'EU Analyst', sublabel: 'EU only · ***@x.com', shape: 'block', tone: 'sage', x: 745, y: 165, w: 148, h: 30, badge: 'MASKED VIEW', badgeTone: 'sage' },
          { id: 'adm', label: 'PII Compliance', sublabel: 'All rows · full email', shape: 'block', tone: 'amber', x: 745, y: 325, w: 148, h: 30, badge: 'AUDITED ACCESS', badgeTone: 'amber' },
        ],
        edges: [
          { id: 'e1', from: 'tbl', to: 'pol', color: 'blue', packets: 2 },
          { id: 'e2', from: 'pol', to: 'eu', color: 'green', label: 'Filtered + masked', packets: 2 },
          { id: 'e3', from: 'pol', to: 'adm', color: 'purple', label: 'Unmasked + logged', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Raw base table read' },
          { color: 'green', label: 'Redacted least-privilege output' },
          { color: 'purple', label: 'Authorized audited output' },
        ],
      },
    },
    {
      id: 'lineage-delta-sharing',
      shortTitle: 'Lineage & Sharing',
      headline: 'Automatic column-level lineage and zero-copy cross-cloud Delta Sharing',
      paragraphs: [
        'Because Unity Catalog intercepts every query plan, it automatically builds a **live column-level lineage graph** showing exactly which upstream Bronze column feeds each Gold dashboard KPI—zero manual YAML tagging required.',
        'When external partners or sister companies need live data, **Delta Sharing** publishes your Delta tables directly via pre-signed short-lived URLs—zero SFTP drops, zero duplicated storage.',
      ],
      whatChanged: [
        'Column-level lineage captured automatically across notebooks, SQL, and DLT',
        'Published partner tables zero-copy via open-protocol Delta Sharing',
        'Full audit trail logs every external query in `system.access.audit`',
      ],
      kpis: [
        { label: 'LINEAGE LEVEL', value: 'Column', tone: 'good', note: 'Auto-captured' },
        { label: 'SHARING COPY', value: '0 bytes', tone: 'good', note: 'Zero-copy open' },
        { label: 'PARTNER ENGINE', value: 'Any (Python/BI)', tone: 'good' },
        { label: 'AUDIT COVERAGE', value: '100%', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'bz', label: 'bronze.orders', sublabel: 'raw_amt', shape: 'cylinder', tone: 'amber', x: 145, y: 245, w: 132, h: 32 },
          { id: 'sv', label: 'silver.orders', sublabel: 'amount_usd', shape: 'cylinder', tone: 'sky', x: 375, y: 245, w: 132, h: 32, badge: 'AUTO LINEAGE', badgeTone: 'lavender' },
          { id: 'gd', label: 'gold.rev_daily', sublabel: 'total_rev', shape: 'cylinder', tone: 'sage', x: 605, y: 170, w: 132, h: 32 },
          { id: 'sh', label: 'Delta Share', sublabel: 'Zero-copy URL', shape: 'hexagon', tone: 'lavender', x: 605, y: 325, w: 135, h: 32, badge: 'OPEN PROTOCOL', badgeTone: 'lavender' },
          { id: 'ext', label: 'Partner Cloud', sublabel: 'Snowflake / Pandas', shape: 'block', tone: 'sage', x: 810, y: 325, w: 120, h: 30 },
        ],
        edges: [
          { id: 'e1', from: 'bz', to: 'sv', color: 'purple', label: 'raw_amt→usd', packets: 2 },
          { id: 'e2', from: 'sv', to: 'gd', color: 'green', label: 'SUM()', packets: 2 },
          { id: 'e3', from: 'sv', to: 'sh', color: 'purple', label: 'Share', packets: 2 },
          { id: 'e4', from: 'sh', to: 'ext', color: 'green', label: 'Pre-signed', packets: 2 },
        ],
        legend: [
          { color: 'purple', label: 'Auto lineage / share control' },
          { color: 'green', label: 'Live zero-copy data flow' },
        ],
      },
    },
    {
      id: 'uc-managed-vs-external',
      shortTitle: 'Managed vs External',
      headline: 'Know the #1 exam gotcha: DROP TABLE behaves differently for Managed vs External',
      paragraphs: [
        'For **Managed tables** (Databricks’ default), Unity Catalog owns both the metadata AND the underlying Parquet files. Running `DROP TABLE` deletes the data (after a brief recovery window).',
        'For **External tables** (declared with `LOCATION`), Unity Catalog owns only the catalog metadata pointer. Running `DROP TABLE` removes it from the catalog while leaving every single Parquet file untouched in S3/ADLS.',
      ],
      kpis: [
        { label: 'MANAGED DROP', value: 'Meta + Data', tone: 'warn', note: 'UC owns lifecycle' },
        { label: 'EXTERNAL DROP', value: 'Meta Only', tone: 'good', note: 'Files stay on S3' },
        { label: 'PREDICTIVE OPT', value: 'Managed only', tone: 'default' },
        { label: 'DEFAULT TYPE', value: 'Managed', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'm', label: 'Managed Table', sublabel: 'DROP TABLE', shape: 'cylinder', tone: 'coral', x: 245, y: 245, w: 150, h: 36, badge: 'DELETES FILES', badgeTone: 'coral' },
          { id: 'ex', label: 'External Table', sublabel: 'LOCATION "s3://..."', shape: 'cylinder', tone: 'sage', x: 645, y: 245, w: 155, h: 36, badge: 'FILES PRESERVED', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'm', to: 'ex', color: 'purple', dashed: true, label: 'Compare DROP behavior', packets: 1 },
        ],
        callouts: [
          { id: 'c1', x: 145, y: 340, title: 'Managed Default', lines: ['Best for Liquid Clustering', '& Predictive Optimization'], tone: 'sky' },
          { id: 'c2', x: 545, y: 340, title: 'External Table', lines: ['Keep when other tools own', 'the underlying S3 path'], tone: 'sage' },
        ],
        legend: [
          { color: 'purple', label: 'Lifecycle comparison' },
        ],
      },
    },
  ],
};
