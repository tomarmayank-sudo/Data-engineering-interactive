import { Blueprint } from '../../types/schema';
import { EXTRA_BLUEPRINTS } from './extraBlueprints';

export const BLUEPRINTS: Blueprint[] = [
  {
    id: 'bp-ecommerce',
    title: 'E-Commerce Analytics Lakehouse',
    subtitle: 'Evolve a single Postgres + Python cron into a multi-region governed Delta Lakehouse with CDC, Liquid Clustering, and FinOps.',
    volumeRange: '1 GB → 100 TB/day',
    stageCount: 5,
    domain: 'Retail & Commerce',
    examTag: 'Associate & Pro',
    isFull: true,
    stages: [
      {
        stageNumber: 1,
        scaleLabel: '1 GB / day',
        shortLabel: 'Stage 1 · Startup',
        title: 'Single Postgres Replica + Scheduled Python Script',
        summary:
          'At early startup scale (a few thousand orders a day), simplicity beats distributed infrastructure. A nightly Python script copies incremental rows from a read replica into a small analytics table and feeds executive dashboards.',
        kpis: [
          { label: 'VOLUME / DAY', value: '1 GB', tone: 'good' },
          { label: 'INGESTION', value: 'Nightly Cron', tone: 'default' },
          { label: 'COMPUTE TIER', value: '1 VM Python', tone: 'good' },
          { label: 'P95 LATENCY', value: '24 hrs', tone: 'warn', note: 'Batch only' },
          { label: 'EST. COST / MO', value: '$180', tone: 'good', note: 'VM + DB' },
        ],
        invariants: ['Zero Infra Bloat', 'Daily Reconciliation', 'Read Replica Isolated'],
        newAtThisSize: [
          { title: 'Read Replica Extraction', description: 'Protects production checkout transactions from analytical SELECT scans.' },
          { title: 'Simple CSV/Parquet Backup', description: 'Cheap cloud bucket dump enables future migration to Delta.' },
        ],
        notYet: ['No Kafka or Debezium CDC yet', 'No Spark cluster—single machine handles 1 GB in 20 seconds', 'No Data Mesh or multi-region replication'],
        diagram: {
          nodes: [
            { id: 'pg', label: 'Postgres Primary', sublabel: 'Checkout OLTP', shape: 'cylinder', tone: 'sky', x: 165, y: 245, w: 145, h: 36, details: { role: 'Operational order database serving live web traffic.', specs: 'db.r6g.large · 1 GB/day delta', costNote: 'Shared with app team' } },
            { id: 'py', label: 'Python Cron', sublabel: '02:00 UTC pull', shape: 'block', tone: 'amber', x: 455, y: 245, w: 145, h: 32, badge: '20 sec RUN', badgeTone: 'sage', details: { role: 'Extracts yesterday’s orders into Parquet.', specs: 'Single t3.medium VM', costNote: '$35 / mo' } },
            { id: 'bi', label: 'BI Dashboards', sublabel: 'Daily sales KPI', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 34, details: { role: 'Executive revenue reporting refreshed every morning.', specs: 'SQL read replica' } },
          ],
          edges: [
            { id: 'e1', from: 'pg', to: 'py', color: 'amber', label: 'Nightly dump', packets: 2 },
            { id: 'e2', from: 'py', to: 'bi', color: 'green', label: '1 GB/day', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 2,
        scaleLabel: '100 GB / day',
        shortLabel: 'Stage 2 · Growth',
        title: 'Object Storage + Bronze / Silver / Gold Delta Lake',
        summary:
          'At 100 GB/day with 10+ SaaS sources (Stripe, Shopify, Ads), cron scripts break silently. You move onto cloud object storage with a **Medallion Delta Lakehouse** orchestrated by an ephemeral Databricks Job Cluster.',
        kpis: [
          { label: 'VOLUME / DAY', value: '100 GB', tone: 'good' },
          { label: 'INGESTION', value: 'Hourly Batch', tone: 'good' },
          { label: 'COMPUTE TIER', value: 'Job Cluster', tone: 'good', note: 'Auto-terminates' },
          { label: 'P95 LATENCY', value: '60 min', tone: 'good' },
          { label: 'EST. COST / MO', value: '$1,450', tone: 'good', note: 'DBUs + S3' },
        ],
        invariants: ['ACID Guarantees', 'Time Travel Rollback', 'Idempotent MERGE'],
        newAtThisSize: [
          { title: 'Delta Lake _delta_log', description: 'Eliminates corrupted partial writes and unlocks 7-day Time Travel.', learnRef: { lessonId: 'm03-l2', stepIndex: 1, label: 'Delta Lake' } },
          { title: 'Bronze → Silver → Gold', description: 'Separates raw immutable landing payloads from curated BI aggregates.' },
          { title: 'Columnar Parquet Storage', description: 'Cuts BI scan I/O by 95% vs raw CSV exports.', learnRef: { lessonId: 'm01-l3', stepIndex: 1, label: 'Parquet' } },
        ],
        notYet: ['No 24/7 streaming cluster—hourly Job runs cost 78% less', 'No custom multi-dimensional Z-Order until tables pass 1 TB'],
        diagram: {
          boundaries: [
            { id: 'b-med', label: 'Medallion Delta Lakehouse (S3)', x: 265, y: 78, w: 415, h: 320, tone: 'sage' },
          ],
          nodes: [
            { id: 'src', label: 'App + SaaS', sublabel: 'Stripe · Shopify', shape: 'block', tone: 'amber', x: 120, y: 245, w: 128, h: 32, details: { role: 'Operational databases & SaaS webhook exports.' } },
            { id: 'bz', label: 'Bronze Delta', sublabel: 'Raw append', shape: 'cylinder', tone: 'amber', x: 355, y: 175, w: 128, h: 30, details: { role: 'Immutable raw JSON/Parquet with _delta_log.', learnRef: { lessonId: 'm03-l2', stepIndex: 1, label: 'Delta _delta_log' } } },
            { id: 'sv', label: 'Silver Delta', sublabel: 'Clean + MERGE', shape: 'cylinder', tone: 'sky', x: 475, y: 295, w: 130, h: 30, details: { role: 'Deduplicated orders & customer SCD Type 2.' } },
            { id: 'gd', label: 'Gold Delta', sublabel: 'BI aggregates', shape: 'cylinder', tone: 'sage', x: 600, y: 175, w: 126, h: 30, details: { role: 'Business-ready star schema tables.' } },
            { id: 'bi', label: 'BI + Reports', sublabel: 'Hourly refresh', shape: 'hexagon', tone: 'sage', x: 805, y: 245, w: 125, h: 34 },
          ],
          edges: [
            { id: 'e1', from: 'src', to: 'bz', color: 'amber', packets: 2 },
            { id: 'e2', from: 'bz', to: 'sv', color: 'blue', packets: 2 },
            { id: 'e3', from: 'sv', to: 'gd', color: 'green', packets: 2 },
            { id: 'e4', from: 'gd', to: 'bi', color: 'green', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 3,
        scaleLabel: '1 TB / day',
        shortLabel: 'Stage 3 · Scale-Up',
        title: 'Debezium CDC + Auto Loader + Lakeflow DLT + SQL Warehouse',
        summary:
          'At 1 TB/day, full hourly extracts strain Postgres. You introduce **Debezium CDC** for change feeds, **Auto Loader** for incremental file ingestion, **Lakeflow Declarative Pipelines (DLT)** with data quality expectations, and a dedicated **Databricks SQL Warehouse** for analysts.',
        kpis: [
          { label: 'VOLUME / DAY', value: '1 TB', tone: 'good' },
          { label: 'INGESTION', value: 'CDC + Micro-batch', tone: 'good' },
          { label: 'COMPUTE TIER', value: 'DLT + SQL WH', tone: 'good' },
          { label: 'P95 LATENCY', value: '5 min', tone: 'good' },
          { label: 'EST. COST / MO', value: '$6,800', tone: 'default', note: 'Incl. SQL WH' },
        ],
        invariants: ['Zero Data Loss', 'Schema Rescue', 'Quality Quarantine'],
        newAtThisSize: [
          { title: 'Auto Loader (cloudFiles)', description: 'Eliminates expensive S3 LIST scans using cloud event queues.', learnRef: { lessonId: 'm04-l2', stepIndex: 1, label: 'Auto Loader' } },
          { title: 'Lakeflow DLT & Expectations', description: 'Quarantines null/negative orders declaratively without crashing.' },
          { title: 'SQL Warehouse Separation', description: 'Isolates 80 concurrent BI analysts from ETL clusters.' },
        ],
        notYet: ['No global multi-region replication yet', 'No manual key salting—AQE handles moderate skew'],
        diagram: {
          boundaries: [
            { id: 'b-dlt', label: 'Lakeflow DLT Pipeline', x: 350, y: 80, w: 300, h: 315, tone: 'sky' },
          ],
          nodes: [
            { id: 'cdc', label: 'Debezium CDC', sublabel: 'Postgres WAL', shape: 'block', tone: 'amber', x: 115, y: 175, w: 128, h: 30 },
            { id: 'al', label: 'Auto Loader', sublabel: 'SQS + rescue', shape: 'hexagon', tone: 'sky', x: 195, y: 315, w: 130, h: 32, badge: 'O(new)', badgeTone: 'sage', details: { role: 'Queue-based incremental ingestion.', learnRef: { lessonId: 'm04-l2', stepIndex: 1, label: 'Auto Loader' } } },
            { id: 'sv', label: 'Silver ST', sublabel: 'APPLY CHANGES', shape: 'cylinder', tone: 'sky', x: 495, y: 185, w: 136, h: 32, details: { role: 'SCD Type 2 streaming table with expectations.' } },
            { id: 'qr', label: 'Quarantine', sublabel: 'Bad rows saved', shape: 'block', tone: 'amber', x: 495, y: 320, w: 132, h: 28 },
            { id: 'wh', label: 'SQL Warehouse', sublabel: 'Photon BI', shape: 'hexagon', tone: 'sage', x: 785, y: 245, w: 138, h: 36, badge: '5 MIN FRESH', badgeTone: 'sage' },
          ],
          edges: [
            { id: 'e1', from: 'cdc', to: 'al', color: 'amber', packets: 2 },
            { id: 'e2', from: 'al', to: 'sv', color: 'blue', packets: 3 },
            { id: 'e3', from: 'sv', to: 'qr', color: 'amber', dashed: true, label: 'Violations', packets: 1 },
            { id: 'e4', from: 'sv', to: 'wh', color: 'green', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 4,
        scaleLabel: '15 TB / day',
        shortLabel: 'Stage 4 · Enterprise',
        title: 'Kafka + Liquid Clustering + Unity Catalog + Photon Serverless',
        summary:
          'At 15 TB/day across 300 analysts and ML teams, governance and data layout become critical. **Unity Catalog** enforces column masking on PII, **Liquid Clustering** keeps multi-TB scans sub-second, and **Photon Serverless** auto-scales instantly.',
        kpis: [
          { label: 'VOLUME / DAY', value: '15 TB', tone: 'good' },
          { label: 'INGESTION', value: 'Kafka Streaming', tone: 'good' },
          { label: 'COMPUTE TIER', value: 'Photon Serverless', tone: 'good' },
          { label: 'P95 LATENCY', value: '15 s', tone: 'good' },
          { label: 'EST. COST / MO', value: '$28,400', tone: 'default', note: 'Auto-scaled' },
        ],
        invariants: ['PII Governed', 'ACID + DVs', 'Auto-Optimized'],
        newAtThisSize: [
          { title: 'Unity Catalog RBAC + Masks', description: 'Single metastore masks customer email/SSN across SQL & ML.', learnRef: { lessonId: 'm08-l1', stepIndex: 3, label: 'Row Filters & Masks' } },
          { title: 'Liquid Clustering (CLUSTER BY)', description: 'Incremental Hilbert clustering replaces rigid Hive partitions.', learnRef: { lessonId: 'm06-l2', stepIndex: 3, label: 'Liquid Clustering' } },
          { title: 'AQE Skew Protection', description: 'Dynamically splits hot enterprise tenant keys at runtime.', learnRef: { lessonId: 'm02-l3', stepIndex: 4, label: 'AQE Skew Split' } },
        ],
        notYet: ['Multi-region active-active reserved for Stage 5 global SLA'],
        diagram: {
          boundaries: [
            { id: 'b-uc', label: 'Unity Catalog Governed Plane', x: 240, y: 72, w: 465, h: 335, tone: 'lavender' },
          ],
          nodes: [
            { id: 'k', label: 'Apache Kafka', sublabel: '250K msg/s', shape: 'stack', tone: 'amber', x: 115, y: 245, w: 130, h: 36 },
            { id: 'lc', label: 'Liquid Silver', sublabel: 'CLUSTER BY date', shape: 'grid', tone: 'sky', x: 365, y: 245, w: 138, h: 34, badge: 'DVs ON', badgeTone: 'sage', details: { role: 'Incremental Hilbert clustering + Deletion Vectors.', learnRef: { lessonId: 'm06-l2', stepIndex: 3, label: 'Liquid Clustering' } } },
            { id: 'uc', label: 'UC Policies', sublabel: 'Masks + Lineage', shape: 'diamond', tone: 'lavender', x: 565, y: 160, w: 132, h: 30, badge: 'PII MASKED', badgeTone: 'lavender', details: { role: 'Enforces RBAC, row filters, and column masks.', learnRef: { lessonId: 'm08-l1', stepIndex: 1, label: 'Unity Catalog' } } },
            { id: 'ml', label: 'ML / Features', sublabel: 'Zero-copy read', shape: 'hexagon', tone: 'lavender', x: 565, y: 330, w: 132, h: 30 },
            { id: 'srv', label: 'Serverless SQL', sublabel: 'Photon instant', shape: 'hexagon', tone: 'sage', x: 805, y: 245, w: 136, h: 36, badge: '15 s SLA', badgeTone: 'sage' },
          ],
          edges: [
            { id: 'e1', from: 'k', to: 'lc', color: 'amber', packets: 3 },
            { id: 'e2', from: 'uc', to: 'lc', color: 'purple', dashed: true, packets: 1 },
            { id: 'e3', from: 'lc', to: 'srv', color: 'green', packets: 3 },
            { id: 'e4', from: 'lc', to: 'ml', color: 'purple', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 5,
        scaleLabel: '100 TB / day',
        shortLabel: 'Stage 5 · Global Scale',
        title: 'Multi-Region Delta Sharing + Monitoring + FinOps System Tables',
        summary:
          'At petabyte-per-month scale, you operate a resilient multi-region Lakehouse. **Delta Sharing** publishes live data zero-copy to external partners, **Lakehouse Monitoring** catches drift automatically, and **System Tables** drive automated DBU chargeback and cost guardrails.',
        kpis: [
          { label: 'VOLUME / DAY', value: '100 TB', tone: 'good' },
          { label: 'INGESTION', value: 'Multi-Region Stream', tone: 'good' },
          { label: 'COMPUTE TIER', value: 'Serverless Pools', tone: 'good' },
          { label: 'P95 LATENCY', value: '1.8 s', tone: 'good', note: 'Real-time Gold' },
          { label: 'EST. COST / MO', value: '$112,000', tone: 'default', note: 'FinOps tuned' },
        ],
        invariants: ['99.99% Availability', 'Zero-Copy Sharing', 'Continuous Drift Watch'],
        newAtThisSize: [
          { title: 'Delta Sharing & UniForm', description: 'Serves partners across clouds with zero duplicated ETL.', learnRef: { lessonId: 'm03-l2', stepIndex: 6, label: 'Delta UniForm' } },
          { title: 'Lakehouse Monitoring', description: 'Detects null spikes and distribution drift in production.' },
          { title: 'FinOps System Tables', description: 'Joins `system.billing.usage` to teams for automated chargeback.' },
        ],
        notYet: ['Custom binary storage formats—open Parquet/Delta/Iceberg remains fastest & safest'],
        diagram: {
          boundaries: [
            { id: 'b-gl', label: 'Global Multi-Region Lakehouse', x: 185, y: 72, w: 530, h: 335, tone: 'sage' },
          ],
          nodes: [
            { id: 'in', label: 'US + EU Kafka', sublabel: '100 TB/day', shape: 'stack', tone: 'amber', x: 95, y: 245, w: 118, h: 36 },
            { id: 'gold', label: 'Real-Time Gold', sublabel: 'Liquid + Photon', shape: 'cylinder', tone: 'sage', x: 325, y: 245, w: 142, h: 38, badge: '1.8 s P95', badgeTone: 'sage' },
            { id: 'mon', label: 'Monitoring', sublabel: 'Drift + Null watch', shape: 'hexagon', tone: 'sky', x: 555, y: 145, w: 136, h: 30 },
            { id: 'fin', label: 'System Tables', sublabel: 'DBU FinOps', shape: 'block', tone: 'lavender', x: 555, y: 345, w: 136, h: 30, badge: 'CHARGEBACK', badgeTone: 'lavender' },
            { id: 'sh', label: 'Delta Sharing', sublabel: 'Partner clouds', shape: 'hexagon', tone: 'lavender', x: 815, y: 245, w: 134, h: 36, badge: 'ZERO COPY', badgeTone: 'sage' },
          ],
          edges: [
            { id: 'e1', from: 'in', to: 'gold', color: 'amber', packets: 3 },
            { id: 'e2', from: 'gold', to: 'mon', color: 'blue', packets: 2 },
            { id: 'e3', from: 'gold', to: 'fin', color: 'purple', dashed: true, packets: 1 },
            { id: 'e4', from: 'gold', to: 'sh', color: 'green', packets: 3 },
          ],
        },
      },
    ],
  },
  {
    id: 'bp-clickstream',
    title: 'Real-Time Clickstream & IoT',
    subtitle: 'Scale telemetry ingestion from 10K to 10M events/sec with watermarks, micro-batch compaction, and Online Gold views.',
    volumeRange: '10K → 10M events/sec',
    stageCount: 5,
    domain: 'Telemetry & IoT',
    examTag: 'Databricks Pro',
    isFull: true,
    stages: [
      {
        stageNumber: 1,
        scaleLabel: '10K evt / sec',
        shortLabel: 'Stage 1 · Single Stream',
        title: 'API Gateway → Object Storage → Auto Loader (availableNow)',
        summary: 'At 10K events/sec (~20 GB/hour), an always-on streaming cluster is overkill. Land gzipped JSON batches on S3 and drain them every 15 minutes using Auto Loader with `trigger(availableNow=True)`.',
        kpis: [
          { label: 'INGEST RATE', value: '10K / s', tone: 'good' },
          { label: 'VOLUME / DAY', value: '480 GB', tone: 'good' },
          { label: 'COMPUTE TIER', value: 'availableNow', tone: 'good' },
          { label: 'P95 LATENCY', value: '15 min', tone: 'good' },
          { label: 'EST. COST / MO', value: '$920', tone: 'good' },
        ],
        invariants: ['Exactly-Once Checkpoint', 'Schema Rescue'],
        newAtThisSize: [
          { title: 'Auto Loader availableNow', description: 'Keeps streaming state at batch-job prices.', learnRef: { lessonId: 'm04-l2', stepIndex: 5, label: 'availableNow' } },
        ],
        notYet: ['No dedicated Kafka cluster needed below 50K events/sec'],
        diagram: {
          nodes: [
            { id: 'gw', label: 'API Gateway', sublabel: '10K evt/s', shape: 'hexagon', tone: 'amber', x: 165, y: 245, w: 138, h: 34 },
            { id: 'al', label: 'Auto Loader', sublabel: 'Every 15 min', shape: 'hexagon', tone: 'sky', x: 455, y: 245, w: 142, h: 34, badge: 'AUTO-STOP', badgeTone: 'sage' },
            { id: 'dl', label: 'Bronze Delta', sublabel: 'Appended safely', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 34 },
          ],
          edges: [
            { id: 'e1', from: 'gw', to: 'al', color: 'amber', packets: 2 },
            { id: 'e2', from: 'al', to: 'dl', color: 'green', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 2,
        scaleLabel: '100K evt / sec',
        shortLabel: 'Stage 2 · Kafka Bus',
        title: 'Kafka Partitioned Topics + Continuous Structured Streaming',
        summary: 'Sub-minute alerting requires moving off 15-minute file drops to Apache Kafka / Event Hubs with continuous Spark Structured Streaming into Bronze Delta.',
        kpis: [
          { label: 'INGEST RATE', value: '100K / s', tone: 'good' },
          { label: 'VOLUME / DAY', value: '4.5 TB', tone: 'good' },
          { label: 'COMPUTE TIER', value: 'Continuous Job', tone: 'default' },
          { label: 'P95 LATENCY', value: '12 s', tone: 'good' },
          { label: 'EST. COST / MO', value: '$5,400', tone: 'default' },
        ],
        invariants: ['At-Least-Once Bus', 'Exactly-Once Sink'],
        newAtThisSize: [
          { title: 'Kafka Key Partitioning', description: 'Partitions events by device_id for ordered per-device replay.' },
          { title: 'Auto-Compact Writes', description: 'Prevents 5-second micro-batches from generating tiny files.' },
        ],
        notYet: ['Multi-region failover deferred until Stage 4'],
        diagram: {
          nodes: [
            { id: 'k', label: 'Kafka (32 parts)', sublabel: '100K evt/s', shape: 'stack', tone: 'amber', x: 165, y: 245, w: 145, h: 36 },
            { id: 'ss', label: 'Spark Stream', sublabel: '10s trigger', shape: 'hexagon', tone: 'sky', x: 455, y: 245, w: 142, h: 34 },
            { id: 'bz', label: 'Bronze Delta', sublabel: 'Auto-compact', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: '12 s LAG', badgeTone: 'sage' },
          ],
          edges: [
            { id: 'e1', from: 'k', to: 'ss', color: 'amber', packets: 3 },
            { id: 'e2', from: 'ss', to: 'bz', color: 'green', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 3,
        scaleLabel: '500K evt / sec',
        shortLabel: 'Stage 3 · Stateful Windows',
        title: 'RocksDB Watermarked Windows + Late-Event Handling',
        summary: 'Product analytics needs 5-minute rolling session metrics while mobile devices reconnect minutes late. Enable **RocksDB state store** + explicit **watermarks** to prevent unbounded OOMs.',
        kpis: [
          { label: 'INGEST RATE', value: '500K / s', tone: 'good' },
          { label: 'VOLUME / DAY', value: '22 TB', tone: 'good' },
          { label: 'COMPUTE TIER', value: 'Photon Stream', tone: 'good' },
          { label: 'P95 LATENCY', value: '8 s', tone: 'good' },
          { label: 'EST. COST / MO', value: '$16,200', tone: 'default' },
        ],
        invariants: ['Bounded State Memory', 'Late-Event Safe'],
        newAtThisSize: [
          { title: 'Watermarking + RocksDB', description: 'Evicts expired 5-min windows cleanly after 10 min tolerance.', learnRef: { lessonId: 'm04-l2', stepIndex: 3, label: 'Watermarks' } },
        ],
        notYet: ['No cross-cloud Geo-routing yet'],
        diagram: {
          nodes: [
            { id: 'k', label: 'Kafka (128 parts)', sublabel: '500K evt/s', shape: 'stack', tone: 'amber', x: 155, y: 245, w: 142, h: 36 },
            { id: 'wm', label: 'Watermark Gate', sublabel: '10 min + RocksDB', shape: 'diamond', tone: 'lavender', x: 445, y: 245, w: 150, h: 36, badge: 'FLAT RAM', badgeTone: 'sage' },
            { id: 'gd', label: 'Gold Windows', sublabel: '5-min sessions', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 34 },
          ],
          edges: [
            { id: 'e1', from: 'k', to: 'wm', color: 'amber', packets: 3 },
            { id: 'e2', from: 'wm', to: 'gd', color: 'green', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 4,
        scaleLabel: '2M evt / sec',
        shortLabel: 'Stage 4 · Liquid Scale',
        title: 'Liquid Clustering + Hot/Cold Tiering + Anomaly Alerts',
        summary: 'At 2M events/sec, dashboards query only the last 24 hours while ML trains on 2 years. Liquid Clustering separates hot queries from cold historical blocks seamlessly.',
        kpis: [
          { label: 'INGEST RATE', value: '2M / s', tone: 'good' },
          { label: 'VOLUME / DAY', value: '90 TB', tone: 'good' },
          { label: 'COMPUTE TIER', value: 'Enhanced Auto', tone: 'good' },
          { label: 'P95 LATENCY', value: '4 s', tone: 'good' },
          { label: 'EST. COST / MO', value: '$46,000', tone: 'default' },
        ],
        invariants: ['99.95% SLA', 'Zero Skew Compaction'],
        newAtThisSize: [
          { title: 'Liquid Clustering on (date, tenant)', description: 'Keeps 90 TB/day dashboards skipping 99%+ of files.', learnRef: { lessonId: 'm06-l2', stepIndex: 3, label: 'Liquid Clustering' } },
        ],
        notYet: ['Single cloud provider suffices until global compliance requires multi-region'],
        diagram: {
          nodes: [
            { id: 'k', label: 'Regional Kafka', sublabel: '2M evt/s', shape: 'stack', tone: 'amber', x: 155, y: 245, w: 140, h: 36 },
            { id: 'lc', label: 'Liquid Table', sublabel: '90 TB/day', shape: 'grid', tone: 'sky', x: 455, y: 245, w: 148, h: 36, badge: 'CLUSTER BY', badgeTone: 'sage' },
            { id: 'bi', label: 'Live Ops Wall', sublabel: '4 s refresh', shape: 'hexagon', tone: 'sage', x: 755, y: 245, w: 138, h: 34 },
          ],
          edges: [
            { id: 'e1', from: 'k', to: 'lc', color: 'amber', packets: 3 },
            { id: 'e2', from: 'lc', to: 'bi', color: 'green', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 5,
        scaleLabel: '10M evt / sec',
        shortLabel: 'Stage 5 · Global Edge',
        title: 'Edge Collectors + Multi-Region Lakehouse + Predictive FinOps',
        summary: 'At 10M events/sec (~450 TB/day), edge PoPs compress and batch telemetry in protobuf before writing into geo-distributed Delta Lakehouses governed by Unity Catalog.',
        kpis: [
          { label: 'INGEST RATE', value: '10M / s', tone: 'good' },
          { label: 'VOLUME / DAY', value: '450 TB', tone: 'good' },
          { label: 'COMPUTE TIER', value: 'Serverless Fabric', tone: 'good' },
          { label: 'P95 LATENCY', value: '1.2 s', tone: 'good' },
          { label: 'EST. COST / MO', value: '$168,000', tone: 'default', note: 'Edge batched' },
        ],
        invariants: ['99.99% Global SLA', 'Protobuf Edge Batch', 'Full Governance'],
        newAtThisSize: [
          { title: 'Edge Protobuf Compression', description: 'Cuts cross-region network egress bills by 72%.' },
          { title: 'Predictive Optimization', description: 'Automates compaction & vacuum across petabyte tables.' },
        ],
        notYet: ['Never stream raw uncompressed verbose JSON at 10M events/sec'],
        diagram: {
          nodes: [
            { id: 'ed', label: 'Global Edge PoPs', sublabel: 'Protobuf batch', shape: 'hexagon', tone: 'amber', x: 155, y: 245, w: 145, h: 34 },
            { id: 'gl', label: 'Geo Delta Mesh', sublabel: '450 TB/day', shape: 'cylinder', tone: 'sage', x: 455, y: 245, w: 150, h: 38, badge: 'PETABYTE', badgeTone: 'sage' },
            { id: 'ai', label: 'Anomaly + BI', sublabel: '1.2 s P95', shape: 'hexagon', tone: 'lavender', x: 755, y: 245, w: 140, h: 34 },
          ],
          edges: [
            { id: 'e1', from: 'ed', to: 'gl', color: 'amber', packets: 3 },
            { id: 'e2', from: 'gl', to: 'ai', color: 'green', packets: 3 },
          ],
        },
      },
    ],
  },
  ...EXTRA_BLUEPRINTS,
];
