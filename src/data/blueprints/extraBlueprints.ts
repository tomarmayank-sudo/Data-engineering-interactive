import { Blueprint } from '../../types/schema';

export const EXTRA_BLUEPRINTS: Blueprint[] = [
  /* ===================== 3. FINANCIAL FRAUD & FEATURE STORE ===================== */
  {
    id: 'bp-fraud',
    title: 'Financial Fraud & Feature Store',
    subtitle: 'Sub-50ms online card scoring synced with immutable offline Delta audit trails, point-in-time joins, and Online Tables.',
    volumeRange: '100 → 500K tx/sec',
    stageCount: 5,
    domain: 'FinTech & Risk',
    examTag: 'Databricks Pro',
    isFull: true,
    stages: [
      {
        stageNumber: 1,
        scaleLabel: '100 tx / sec',
        shortLabel: 'Stage 1 · Rule Engine',
        title: 'Postgres Ledger + Rules Engine + Nightly Audit Snapshot',
        summary:
          'At 100 card authorizations per second, simple deterministic rules (velocity > 5/min, impossible geo jump) run synchronously against the payment API database. A nightly batch copies flagged events into Delta for chargeback audits.',
        kpis: [
          { label: 'THROUGHPUT', value: '100 tx/s', tone: 'good' },
          { label: 'SCORING P99', value: '18 ms', tone: 'good' },
          { label: 'MODEL TYPE', value: 'SQL Rules', tone: 'default' },
          { label: 'CLOUD + DBU', value: '$1,100', tone: 'good', note: '$280 DBU · $820 cloud' },
          { label: 'AUDIT TRAIL', value: '24 hr lag', tone: 'warn' },
        ],
        invariants: ['Fail-Open Guard', 'Immutable Chargeback Log', 'Zero Cardholder PAN'],
        newAtThisSize: [
          {
            title: 'Tokenized Card IDs',
            description: 'Replaces raw PANs upstream so analytics and risk tables stay out of heavy PCI scope.',
          },
          {
            title: 'Nightly Delta Audit Export',
            description: 'Preserves immutable transaction snapshots for dispute replay and regulators.',
            learnRef: { lessonId: 'm03-l2', stepIndex: 1, label: 'Delta _delta_log' },
          },
        ],
        notYet: [
          'No Online Feature Store yet—rule checks hit a single indexed DB',
          'No Kafka cluster required below a few thousand transactions/sec',
          'No real-time GPU model inference',
        ],
        diagram: {
          nodes: [
            { id: 'pos', label: 'Payment API', sublabel: '100 tx/s live', shape: 'hexagon', tone: 'amber', x: 155, y: 245, w: 140, h: 34, details: { role: 'Tokenizes card requests and enforces synchronous approve/decline SLA.', specs: '100 tx/s · PCI Vault upstream', costNote: 'Cloud infra: ~$420/mo' } },
            { id: 'rule', label: 'SQL Rule Engine', sublabel: '18 ms P99 check', shape: 'diamond', tone: 'sky', x: 455, y: 245, w: 152, h: 36, badge: '18 MS P99', badgeTone: 'sage', details: { role: 'Evaluates static thresholds: max spend, blocklist, and geo mismatch.', specs: 'Postgres read replica + Redis allowlist', costNote: 'Cloud infra: ~$400/mo' } },
            { id: 'aud', label: 'Delta Audit Log', sublabel: 'Nightly snapshot', shape: 'cylinder', tone: 'sage', x: 755, y: 245, w: 145, h: 36, details: { role: 'Immutable Delta table backing dispute evidence and false-positive reviews.', specs: 'Nightly Job Cluster (15 min run)', costNote: 'DBU: ~$280/mo', learnRef: { lessonId: 'm03-l2', stepIndex: 4, label: 'Time Travel' } } },
          ],
          edges: [
            { id: 'e1', from: 'pos', to: 'rule', color: 'amber', label: 'Auth req', packets: 2 },
            { id: 'e2', from: 'rule', to: 'aud', color: 'green', label: 'Nightly sync', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 2,
        scaleLabel: '2K tx / sec',
        shortLabel: 'Stage 2 · Offline ML',
        title: 'CDC Stream → Bronze/Silver Delta + Offline XGBoost Scoring',
        summary:
          'Static rules miss evolving fraud rings. You stream transaction changes into a Medallion Delta Lakehouse and train an XGBoost classifier with Unity Catalog Feature Engineering using point-in-time joins to avoid future data leakage.',
        kpis: [
          { label: 'THROUGHPUT', value: '2K tx/s', tone: 'good' },
          { label: 'SCORING P99', value: '42 ms', tone: 'good' },
          { label: 'MODEL TYPE', value: 'XGBoost v1', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$5,600', tone: 'good', note: '$2.4K DBU · $3.2K cloud' },
          { label: 'FEATURE LAG', value: '15 min', tone: 'warn' },
        ],
        invariants: ['Point-in-Time Correctness', 'Tokenized PII', 'Model Lineage'],
        newAtThisSize: [
          {
            title: 'Medallion Feature Pipeline',
            description: 'Computes clean rolling merchant & card velocity tables in Silver Delta.',
            learnRef: { lessonId: 'm05-l1', stepIndex: 2, label: 'Silver Layer' },
          },
          {
            title: 'Feature Registry in Unity Catalog',
            description: 'Versioned feature tables shared across fraud, credit, and chargeback models.',
            learnRef: { lessonId: 'm08-l1', stepIndex: 2, label: '3-Level Namespace' },
          },
        ],
        notYet: [
          'Batch-updated features (every 15 min) suffice before instant card-testing attacks peak',
          'No multi-region active-active scoring clusters yet',
        ],
        diagram: {
          boundaries: [
            { id: 'b-uc', label: 'Unity Catalog Feature Lakehouse', x: 265, y: 80, w: 415, h: 320, tone: 'lavender' },
          ],
          nodes: [
            { id: 'cdc', label: 'Card CDC Bus', sublabel: '2K tx/s events', shape: 'stack', tone: 'amber', x: 120, y: 245, w: 126, h: 34, details: { role: 'Streams tokenized authorizations and chargeback labels in near real time.', specs: 'Managed Kafka · 8 partitions', costNote: 'Cloud infra: ~$1,400/mo' } },
            { id: 'sv', label: 'Silver Tx Delta', sublabel: 'Clean + dedup', shape: 'cylinder', tone: 'sky', x: 365, y: 175, w: 132, h: 32, details: { role: 'Idempotent Silver table with standardized currency and MCC codes.', specs: 'Auto-compacted Delta · DVs ON', costNote: 'DBU: ~$950/mo', learnRef: { lessonId: 'm05-l2', stepIndex: 1, label: 'Idempotent MERGE' } } },
            { id: 'fs', label: 'Offline Features', sublabel: 'ASOF point-in-time', shape: 'grid', tone: 'lavender', x: 475, y: 300, w: 142, h: 32, details: { role: 'Stores 1h / 24h / 30d rolling spend and merchant risk ratios.', specs: 'Unity Catalog Feature Table', costNote: 'DBU: ~$650/mo' } },
            { id: 'tr', label: 'XGBoost Train', sublabel: 'Daily MLflow run', shape: 'hexagon', tone: 'sage', x: 605, y: 175, w: 126, h: 32, details: { role: 'Nightly retraining logged and promoted via Unity Catalog Model Registry.', specs: 'Job Cluster + MLflow', costNote: 'DBU: ~$800/mo' } },
            { id: 'api', label: 'Scoring API', sublabel: '42 ms REST', shape: 'hexagon', tone: 'sage', x: 805, y: 245, w: 124, h: 34, details: { role: 'Serves model weights with cached 15-min feature snapshots.', specs: 'Model Serving · CPU small', costNote: 'Cloud + Serving: ~$1,800/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'cdc', to: 'sv', color: 'amber', packets: 2 },
            { id: 'e2', from: 'sv', to: 'fs', color: 'blue', packets: 2 },
            { id: 'e3', from: 'fs', to: 'tr', color: 'purple', packets: 2 },
            { id: 'e4', from: 'tr', to: 'api', color: 'green', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 3,
        scaleLabel: '25K tx / sec',
        shortLabel: 'Stage 3 · Online Tables',
        title: 'Kafka + Stateful Streaming → Delta → Online Tables + Serving',
        summary:
          'At 25K tx/sec, fraudsters fire 50 card checks in 10 seconds—stale 15-minute features catch nothing. You add watermarked Structured Streaming into Delta synced continuously to Databricks Online Tables for single-digit millisecond feature lookups.',
        kpis: [
          { label: 'THROUGHPUT', value: '25K tx/s', tone: 'good' },
          { label: 'SCORING P99', value: '29 ms', tone: 'good' },
          { label: 'FEATURE LAG', value: '4.2 s', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$19,400', tone: 'default', note: '$9.8K DBU · $9.6K cloud' },
          { label: 'TRAIN/SERVE SKEW', value: '0%', tone: 'good' },
        ],
        invariants: ['Single Feature Definition', 'RocksDB Bounded State', 'Zero Label Leakage'],
        newAtThisSize: [
          {
            title: 'Online Tables (Synced KV)',
            description: 'Mirrors Delta feature rows to a low-latency key-value store for sub-10ms online lookup.',
          },
          {
            title: 'Watermarked Velocity Windows',
            description: 'Computes 1-min, 10-min, and 1-hr card velocity without unbounded memory growth.',
            learnRef: { lessonId: 'm04-l2', stepIndex: 3, label: 'Watermarks' },
          },
          {
            title: 'Unified Train/Serve Endpoint',
            description: 'Model Serving automatically joins Online Table features at inference time.',
          },
        ],
        notYet: [
          'No multi-cloud active-active failover until Stage 5 regulated SLA',
          'No custom FPGA/C++ rule sidecar needed yet',
        ],
        diagram: {
          boundaries: [
            { id: 'b-fs', label: 'Offline + Online Feature Sync', x: 295, y: 76, w: 390, h: 325, tone: 'sky' },
          ],
          nodes: [
            { id: 'k', label: 'Kafka (64 parts)', sublabel: '25K tx/s', shape: 'stack', tone: 'amber', x: 120, y: 245, w: 132, h: 36, details: { role: 'High-throughput partitioned event bus keyed by card_id.', specs: '64 partitions · 7d retention', costNote: 'Cloud infra: ~$4,100/mo' } },
            { id: 'ss', label: 'Spark Stream', sublabel: 'RocksDB windows', shape: 'hexagon', tone: 'sky', x: 375, y: 175, w: 136, h: 32, badge: '4.2 s LAG', badgeTone: 'sage', details: { role: 'Continuous Structured Streaming computing 1m/10m/1h velocity features.', specs: 'Photon Streaming · RocksDB off-heap', costNote: 'DBU: ~$5,200/mo', learnRef: { lessonId: 'm04-l2', stepIndex: 4, label: 'Checkpointing' } } },
            { id: 'off', label: 'Delta Features', sublabel: 'CDF enabled', shape: 'cylinder', tone: 'sky', x: 495, y: 315, w: 138, h: 32, details: { role: 'Offline source of truth with Change Data Feed powering Online Sync.', specs: 'Liquid Clustered on card_id', costNote: 'Storage + DBU: ~$1,900/mo' } },
            { id: 'onl', label: 'Online Table', sublabel: '6 ms KV lookup', shape: 'grid', tone: 'lavender', x: 615, y: 175, w: 132, h: 32, badge: '6 MS READ', badgeTone: 'sage', details: { role: 'Triggered/Continuous synced low-latency KV mirror for real-time fraud scoring.', specs: 'Read latency P99: 6 ms', costNote: 'Online compute: ~$4,200/mo' } },
            { id: 'ms', label: 'Model Serving', sublabel: '29 ms end-to-end', shape: 'hexagon', tone: 'sage', x: 815, y: 245, w: 130, h: 36, badge: '29 MS P99', badgeTone: 'sage', details: { role: 'Real-time endpoint fetching Online Table features + returning fraud score.', specs: 'Auto-scaled Serverless Serving', costNote: 'Serving DBU: ~$4,000/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'k', to: 'ss', color: 'amber', packets: 3 },
            { id: 'e2', from: 'ss', to: 'off', color: 'blue', label: 'Delta CDF', packets: 2 },
            { id: 'e3', from: 'off', to: 'onl', color: 'purple', label: 'Sync', packets: 2 },
            { id: 'e4', from: 'onl', to: 'ms', color: 'green', label: '6 ms', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 4,
        scaleLabel: '120K tx / sec',
        shortLabel: 'Stage 4 · Champion/Challenger',
        title: 'Dual-Region Kafka + Liquid Features + Shadow Models + Drift Alerts',
        summary:
          'At 120K tx/sec during peak holidays, a silent data bug can decline millions of real purchases. You add **Champion/Challenger shadow scoring**, **Lakehouse Monitoring** for feature drift, and **Liquid Clustering** on petabyte-scale dispute history.',
        kpis: [
          { label: 'THROUGHPUT', value: '120K tx/s', tone: 'good' },
          { label: 'SCORING P99', value: '24 ms', tone: 'good' },
          { label: 'FEATURE LAG', value: '1.8 s', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$58,000', tone: 'default', note: '$29K DBU · $29K cloud' },
          { label: 'FALSE POSITIVES', value: '-34%', tone: 'good', note: 'Shadow validated' },
        ],
        invariants: ['Zero Downtime Rollout', 'Feature Drift Watch', 'Explainable Decisions'],
        newAtThisSize: [
          {
            title: 'Champion / Challenger Routing',
            description: 'Sends 10% shadow traffic to candidate models before shifting live payment decisions.',
          },
          {
            title: 'Lakehouse Monitoring Drift Checks',
            description: 'Flags sudden shifts in currency mix, null rates, or card-decline probability.',
            learnRef: { lessonId: 'm09-l3', stepIndex: 4, label: 'Drift Monitoring' },
          },
          {
            title: 'AQE Skew Guard on Mega-Merchants',
            description: 'Stops Black Friday mega-retailers from stalling hourly model retraining joins.',
            learnRef: { lessonId: 'm02-l3', stepIndex: 4, label: 'AQE Skew Split' },
          },
        ],
        notYet: [
          'Avoid retraining full neural graph models every minute—hourly micro-tuning keeps cost sane',
        ],
        diagram: {
          boundaries: [
            { id: 'b-prod', label: 'Governed Production Risk Plane', x: 255, y: 74, w: 445, h: 332, tone: 'lavender' },
          ],
          nodes: [
            { id: 'k', label: 'Dual-AZ Kafka', sublabel: '120K tx/s', shape: 'stack', tone: 'amber', x: 115, y: 245, w: 126, h: 36, details: { role: 'Multi-AZ replicated payment stream with dead-letter fallback.', specs: '128 partitions · 2 AZs', costNote: 'Cloud infra: ~$13,000/mo' } },
            { id: 'lc', label: 'Liquid History', sublabel: 'CLUSTER BY card,date', shape: 'grid', tone: 'sky', x: 355, y: 170, w: 142, h: 32, details: { role: 'Sub-second historical dispute and chargeback retrieval across 3 years.', specs: 'Liquid Clustering · Photon', costNote: 'Storage + DBU: ~$12,000/mo', learnRef: { lessonId: 'm06-l2', stepIndex: 3, label: 'Liquid Clustering' } } },
            { id: 'onl', label: 'Sharded Online', sublabel: '1.8 s fresh KV', shape: 'stack', tone: 'lavender', x: 355, y: 320, w: 142, h: 32, badge: 'SHARDED KV', badgeTone: 'sage', details: { role: 'Horizontally sharded online feature table handling 120K lookups/sec.', specs: 'P99 read: 4.5 ms', costNote: 'Online KV: ~$14,000/mo' } },
            { id: 'mon', label: 'Drift Monitor', sublabel: 'PSI + null alerts', shape: 'diamond', tone: 'amber', x: 585, y: 170, w: 136, h: 32, details: { role: 'Detects upstream processor schema drift and fraud pattern shifts.', specs: 'Lakehouse Monitoring', costNote: 'DBU: ~$3,000/mo' } },
            { id: 'srv', label: 'Shadow Serving', sublabel: '90% / 10% split', shape: 'hexagon', tone: 'sage', x: 585, y: 320, w: 138, h: 32, badge: '24 MS P99', badgeTone: 'sage', details: { role: 'Scores live traffic with Champion while logging Challenger predictions.', specs: 'Serverless GPU/CPU auto-scale', costNote: 'Serving DBU: ~$16,000/mo' } },
            { id: 'dec', label: 'Decision Log', sublabel: 'Explainable audit', shape: 'cylinder', tone: 'sage', x: 815, y: 245, w: 130, h: 36, details: { role: 'Logs exact feature vector + SHAP reason codes for every decline.', specs: '7-year compliance Delta', costNote: 'Included above' } },
          ],
          edges: [
            { id: 'e1', from: 'k', to: 'lc', color: 'amber', packets: 2 },
            { id: 'e2', from: 'k', to: 'onl', color: 'amber', packets: 3 },
            { id: 'e3', from: 'lc', to: 'mon', color: 'blue', packets: 2 },
            { id: 'e4', from: 'onl', to: 'srv', color: 'purple', packets: 3 },
            { id: 'e5', from: 'srv', to: 'dec', color: 'green', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 5,
        scaleLabel: '500K tx / sec',
        shortLabel: 'Stage 5 · Global Active-Active',
        title: 'Multi-Region Active-Active Scoring + Graph Rings + System FinOps',
        summary:
          'At global card-network scale (500K tx/sec), regional outages cannot pause payments. Active-active serving endpoints run inside each region with local low-latency Online Feature replicas, async cross-region Delta replication, and automated DBU chargeback.',
        kpis: [
          { label: 'THROUGHPUT', value: '500K tx/s', tone: 'good' },
          { label: 'SCORING P99', value: '19 ms', tone: 'good' },
          { label: 'AVAILABILITY', value: '99.999%', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$184,000', tone: 'default', note: '$92K DBU · $92K cloud' },
          { label: 'COST / 1M TX', value: '$0.14', tone: 'good', note: 'Unit-econ tuned' },
        ],
        invariants: ['Active-Active Failover', 'Regional Residency', 'Every Decline Audited'],
        newAtThisSize: [
          {
            title: 'Multi-Region Feature Replicas',
            description: 'Keeps cardholder scoring local (<20 ms) across US, EU, and APAC data zones.',
          },
          {
            title: 'System Tables Unit-Cost Tracking',
            description: 'Tracks exact DBU cost per 1M scored transactions via system.billing.usage.',
            learnRef: { lessonId: 'm09-l3', stepIndex: 1, label: 'Billing Table' },
          },
        ],
        notYet: [
          'Never execute synchronous cross-region joins inside the 50 ms card authorization path',
        ],
        diagram: {
          boundaries: [
            { id: 'b-glob', label: 'US + EU + APAC Active-Active Mesh', x: 185, y: 74, w: 530, h: 332, tone: 'sage' },
          ],
          nodes: [
            { id: 'reg', label: 'Global Gateways', sublabel: '500K tx/s geo', shape: 'hexagon', tone: 'amber', x: 95, y: 245, w: 122, h: 36, details: { role: 'Routes each payment authorization to its nearest compliant region.', specs: 'Anycast DNS · <5 ms hop', costNote: 'Cloud egress: ~$26,000/mo' } },
            { id: 'us', label: 'US / EU / APAC', sublabel: 'Local Online KV', shape: 'stack', tone: 'lavender', x: 325, y: 175, w: 142, h: 34, badge: '19 MS P99', badgeTone: 'sage', details: { role: 'Regional low-latency Online Feature stores + Serving endpoints.', specs: '3 active regions · failover <2 s', costNote: 'Serving + KV: ~$88,000/mo' } },
            { id: 'gnn', label: 'Ring Graph Job', sublabel: 'Cross-entity ML', shape: 'diamond', tone: 'sky', x: 325, y: 315, w: 142, h: 34, details: { role: 'Near-real-time graph analytics linking shared devices, IPs, and mules.', specs: 'Photon Serverless Jobs', costNote: 'DBU: ~$32,000/mo' } },
            { id: 'dl', label: 'Geo Delta Vault', sublabel: 'Immutable WORM', shape: 'cylinder', tone: 'sage', x: 565, y: 245, w: 144, h: 38, details: { role: '7-year audit lakehouse with Deep Clone replication for DR.', specs: 'Unity Catalog + Delta Sharing', costNote: 'Storage + DBU: ~$30,000/mo', learnRef: { lessonId: 'm08-l1', stepIndex: 4, label: 'Lineage & Sharing' } } },
            { id: 'fin', label: 'FinOps + Audit', sublabel: '$0.14 / 1M tx', shape: 'block', tone: 'lavender', x: 815, y: 245, w: 132, h: 34, badge: 'SYSTEM TABLES', badgeTone: 'lavender', details: { role: 'Joins system.billing.usage and system.access.audit for live unit economics.', specs: 'Automated chargeback alerts', costNote: 'Serverless SQL: ~$8,000/mo', learnRef: { lessonId: 'm09-l3', stepIndex: 2, label: 'Audit & Lineage' } } },
          ],
          edges: [
            { id: 'e1', from: 'reg', to: 'us', color: 'amber', packets: 3 },
            { id: 'e2', from: 'us', to: 'dl', color: 'green', packets: 3 },
            { id: 'e3', from: 'gnn', to: 'us', color: 'purple', packets: 2 },
            { id: 'e4', from: 'dl', to: 'gnn', color: 'blue', packets: 2 },
            { id: 'e5', from: 'dl', to: 'fin', color: 'purple', dashed: true, packets: 1 },
          ],
        },
      },
    ],
  },

  /* ===================== 4. ENTERPRISE MULTI-DOMAIN DATA MESH ===================== */
  {
    id: 'bp-mesh',
    title: 'Enterprise Multi-Domain Data Mesh',
    subtitle: 'Decentralized Finance, Marketing, and Supply Chain catalogs unified under one Unity Catalog metastore with Delta Sharing & Federation.',
    volumeRange: '3 → 50 domains',
    stageCount: 5,
    domain: 'Enterprise Governance',
    examTag: 'Databricks Pro',
    isFull: true,
    stages: [
      {
        stageNumber: 1,
        scaleLabel: '3 domains',
        shortLabel: 'Stage 1 · Core Catalogs',
        title: 'One Central Team, Three Domain Catalogs (Prod Only)',
        summary:
          'With 3 core domains (Finance, Sales, Product), a single platform team can manage one Unity Catalog metastore cleanly using one catalog per domain and simple group-based RBAC.',
        kpis: [
          { label: 'DOMAINS', value: '3 catalogs', tone: 'good' },
          { label: 'DATA TEAMS', value: '18 users', tone: 'good' },
          { label: 'FEDERATION', value: 'Direct ETL', tone: 'default' },
          { label: 'CLOUD + DBU', value: '$4,200', tone: 'good', note: '$1.8K DBU · $2.4K cloud' },
          { label: 'POLICY DRIFT', value: 'Low', tone: 'good' },
        ],
        invariants: ['Single UC Metastore', '3-Level Namespace', 'Group-Based RBAC'],
        newAtThisSize: [
          {
            title: '3-Level Namespace Isolation',
            description: 'Replaces messy hive_metastore tables with catalog.schema.table per domain.',
            learnRef: { lessonId: 'm08-l1', stepIndex: 2, label: '3-Level Namespace' },
          },
          {
            title: 'Service Principal Writes',
            description: 'Pipelines write via automated Service Principals instead of personal tokens.',
          },
        ],
        notYet: [
          'No federated cross-cloud sharing or chargeback portals needed at 3 domains',
          'No separate workspace per domain yet',
        ],
        diagram: {
          boundaries: [
            { id: 'b-uc', label: 'Single Unity Catalog Metastore', x: 260, y: 78, w: 420, h: 320, tone: 'lavender' },
          ],
          nodes: [
            { id: 'fin', label: 'finance_prod', sublabel: 'Ledger & ARR', shape: 'cylinder', tone: 'sage', x: 380, y: 155, w: 140, h: 32, details: { role: 'Owns revenue, invoicing, and GAAP reconciliation tables.', specs: 'Managed UC Catalog · 45 tables', costNote: 'DBU: ~$650/mo', learnRef: { lessonId: 'm08-l1', stepIndex: 5, label: 'Managed Tables' } } },
            { id: 'sls', label: 'sales_prod', sublabel: 'CRM & Pipeline', shape: 'cylinder', tone: 'sky', x: 560, y: 245, w: 140, h: 32, details: { role: 'Holds CRM opportunities, territories, and account metrics.', specs: 'Managed UC Catalog · 38 tables', costNote: 'DBU: ~$600/mo' } },
            { id: 'prd', label: 'product_prod', sublabel: 'Usage & Events', shape: 'cylinder', tone: 'amber', x: 380, y: 335, w: 140, h: 32, details: { role: 'Captures app telemetry and feature adoption funnels.', specs: 'Managed UC Catalog · 60 tables', costNote: 'DBU: ~$550/mo' } },
            { id: 'bi', label: 'Central BI', sublabel: 'Serverless SQL', shape: 'hexagon', tone: 'sage', x: 805, y: 245, w: 132, h: 34, details: { role: 'Executive dashboards querying across all 3 catalogs securely.', specs: 'SQL Warehouse Small', costNote: 'Cloud + SQL: ~$2,400/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'fin', to: 'bi', color: 'green', packets: 2 },
            { id: 'e2', from: 'sls', to: 'bi', color: 'blue', packets: 2 },
            { id: 'e3', from: 'prd', to: 'bi', color: 'amber', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 2,
        scaleLabel: '10 domains',
        shortLabel: 'Stage 2 · Ownership',
        title: 'Domain Ownership + Dev/Stage/Prod Catalogs + Lakehouse Federation',
        summary:
          'At 10 domains, central bottlenecks slow teams down. Each domain owns its own Git repo, **dev/stage/prod catalogs**, and Databricks Asset Bundle—while **Lakehouse Federation** queries legacy Snowflake and Postgres systems without fragile copy jobs.',
        kpis: [
          { label: 'DOMAINS', value: '10 domains', tone: 'good' },
          { label: 'DATA TEAMS', value: '85 users', tone: 'good' },
          { label: 'FEDERATION', value: 'Postgres + SF', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$14,800', tone: 'good', note: '$7.2K DBU · $7.6K cloud' },
          { label: 'ONBOARDING', value: '2 days', tone: 'good' },
        ],
        invariants: ['Catalog-per-Env Isolation', 'DABs GitOps Promotion', 'Read-Only Federation'],
        newAtThisSize: [
          {
            title: 'Lakehouse Federation',
            description: 'Queries Snowflake, BigQuery, and Postgres in place under Unity Catalog ACLs.',
          },
          {
            title: 'DABs Template per Domain',
            description: 'Standardizes CI/CD promotion from dev → staging → prod catalogs.',
            learnRef: { lessonId: 'm07-l3', stepIndex: 1, label: 'databricks.yml' },
          },
        ],
        notYet: [
          'No external partner Delta Sharing contracts yet',
          'No automated SLA data contract billing chargebacks',
        ],
        diagram: {
          boundaries: [
            { id: 'b-mesh', label: 'Federated Unity Catalog Governance', x: 245, y: 74, w: 460, h: 332, tone: 'lavender' },
          ],
          nodes: [
            { id: 'ext', label: 'External DBs', sublabel: 'Postgres · Snowflake', shape: 'stack', tone: 'amber', x: 115, y: 245, w: 132, h: 36, details: { role: 'Legacy operational stores queried in place via Lakehouse Federation.', specs: 'Zero-copy JDBC/OAuth connectors', costNote: 'Source egress: ~$1,200/mo' } },
            { id: 'fed', label: 'UC Foreign Cat', sublabel: 'Federated ACLs', shape: 'diamond', tone: 'lavender', x: 365, y: 165, w: 142, h: 32, badge: 'FEDERATED', badgeTone: 'lavender', details: { role: 'Applies Unity Catalog row/column policies to external databases.', specs: 'Pushdown SQL predicates', costNote: 'Included in UC' } },
            { id: 'dom', label: '10 Domain Cats', sublabel: 'dev / stage / prod', shape: 'grid', tone: 'sky', x: 365, y: 315, w: 146, h: 34, details: { role: 'Self-serve catalogs managed via Databricks Asset Bundles.', specs: '30 total env catalogs', costNote: 'DBU: ~$7,200/mo', learnRef: { lessonId: 'm07-l3', stepIndex: 4, label: 'Dev→Stage→Prod' } } },
            { id: 'dab', label: 'Git CI/CD Hub', sublabel: 'PR validation', shape: 'hexagon', tone: 'sage', x: 595, y: 245, w: 136, h: 34, details: { role: 'Runs unit tests and deploys domain jobs + grants declaratively.', specs: 'GitHub Actions + DABs CLI', costNote: 'Cloud CI: ~$400/mo' } },
            { id: 'con', label: '85 Analysts', sublabel: 'Cross-domain SQL', shape: 'hexagon', tone: 'sage', x: 815, y: 245, w: 130, h: 34, details: { role: 'Discovers governed products via Catalog Explorer & tags.', specs: 'Serverless SQL Warehouses', costNote: 'SQL + Cloud: ~$6,000/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'ext', to: 'fed', color: 'amber', label: 'No copy', packets: 2 },
            { id: 'e2', from: 'fed', to: 'con', color: 'purple', packets: 2 },
            { id: 'e3', from: 'dab', to: 'dom', color: 'green', packets: 2 },
            { id: 'e4', from: 'dom', to: 'con', color: 'blue', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 3,
        scaleLabel: '20 domains',
        shortLabel: 'Stage 3 · Data Products',
        title: 'Dedicated Domain Workspaces + Lineage + Marketplace Contracts',
        summary:
          'At 20 domains, blast-radius isolation matters. High-regulation domains get dedicated workspaces bound to the **same UC metastore**. Teams publish certified Gold tables as versioned **Internal Data Products** with column-level lineage.',
        kpis: [
          { label: 'DOMAINS', value: '20 domains', tone: 'good' },
          { label: 'WORKSPACES', value: '8 isolated', tone: 'good' },
          { label: 'DATA PRODUCTS', value: '140 certified', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$36,500', tone: 'default', note: '$19K DBU · $17.5K cloud' },
          { label: 'LINEAGE SLA', value: '100% auto', tone: 'good' },
        ],
        invariants: ['Single Control Plane', 'Workspace Binding', 'Column-Level Lineage'],
        newAtThisSize: [
          {
            title: 'Catalog-to-Workspace Binding',
            description: 'Ensures sensitive Finance or HR catalogs are only accessible inside approved workspaces.',
          },
          {
            title: 'Automated Column Lineage',
            description: 'Shows exact downstream dashboards impacted before a producer drops or renames a column.',
            learnRef: { lessonId: 'm09-l3', stepIndex: 2, label: 'Lineage Tables' },
          },
        ],
        notYet: [
          'Avoid duplicating raw Silver data across domains—share Gold tables via RBAC grants',
        ],
        diagram: {
          boundaries: [
            { id: 'b-ctrl', label: 'Shared UC Metastore + Lineage Graph', x: 245, y: 72, w: 465, h: 336, tone: 'lavender' },
          ],
          nodes: [
            { id: 'w1', label: 'Finance WS', sublabel: 'Bound workspace', shape: 'block', tone: 'sage', x: 120, y: 165, w: 126, h: 32, details: { role: 'Restricted workspace for SOX-audited Finance pipelines.', specs: 'Dedicated VPC + PrivateLink', costNote: 'Cloud infra: ~$4,500/mo' } },
            { id: 'w2', label: 'Marketing WS', sublabel: 'Growth & Ads', shape: 'block', tone: 'sky', x: 120, y: 315, w: 126, h: 32, details: { role: 'High-velocity experimentation and attribution workspace.', specs: 'Serverless + Spot pools', costNote: 'Cloud infra: ~$5,000/mo' } },
            { id: 'mp', label: 'Internal Market', sublabel: '140 Data Products', shape: 'grid', tone: 'lavender', x: 475, y: 245, w: 158, h: 38, badge: 'CERTIFIED TAGS', badgeTone: 'lavender', details: { role: 'Searchable catalog of SLA-backed Gold products with owners & schemas.', specs: 'Unity Catalog Tags + Quality', costNote: 'DBU: ~$19,000/mo', learnRef: { lessonId: 'm08-l1', stepIndex: 4, label: 'Lineage & Sharing' } } },
            { id: 'lin', label: 'Column Lineage', sublabel: 'Impact analysis', shape: 'diamond', tone: 'amber', x: 475, y: 130, w: 144, h: 28, details: { role: 'Automatically traces producer-to-BI column dependencies across 20 domains.', specs: 'system.access.column_lineage', costNote: 'Included in UC' } },
            { id: 'bi', label: 'Consumer Apps', sublabel: 'Cross-domain BI/ML', shape: 'hexagon', tone: 'sage', x: 810, y: 245, w: 136, h: 36, details: { role: 'Reads certified Gold products directly with zero duplicated ETL.', specs: 'Serverless SQL + MLflow', costNote: 'Cloud + SQL: ~$8,000/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'w1', to: 'mp', color: 'green', packets: 2 },
            { id: 'e2', from: 'w2', to: 'mp', color: 'blue', packets: 2 },
            { id: 'e3', from: 'mp', to: 'lin', color: 'amber', dashed: true, packets: 1 },
            { id: 'e4', from: 'mp', to: 'bi', color: 'green', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 4,
        scaleLabel: '35 domains',
        shortLabel: 'Stage 4 · Delta Sharing',
        title: 'Cross-Cloud Delta Sharing + Automated FinOps Chargeback',
        summary:
          'At 35 domains—including subsidiaries on Azure, AWS, and Snowflake—copying data with SFTP breaks down. **Open Delta Sharing** serves live governed tables zero-copy across clouds, while **System Tables** attribute every DBU back to each domain owner.',
        kpis: [
          { label: 'DOMAINS', value: '35 domains', tone: 'good' },
          { label: 'PARTNER SHARES', value: '42 live', tone: 'good' },
          { label: 'COST ATTRIBUTED', value: '99.4%', tone: 'good', note: 'By domain tag' },
          { label: 'CLOUD + DBU', value: '$78,000', tone: 'default', note: '$42K DBU · $36K cloud' },
          { label: 'ZERO-COPY RATIO', value: '86%', tone: 'good' },
        ],
        invariants: ['Open Protocol Sharing', 'Tag-Based Chargeback', 'Cluster Policies'],
        newAtThisSize: [
          {
            title: 'Open Delta Sharing + UniForm',
            description: 'Shares live Delta tables directly with AWS, Azure, GCP, and Iceberg/BigQuery consumers.',
            learnRef: { lessonId: 'm03-l2', stepIndex: 6, label: 'Delta UniForm' },
          },
          {
            title: 'Automated FinOps Chargeback',
            description: 'Joins system.billing.usage with domain cost_center tags for monthly team invoices.',
            learnRef: { lessonId: 'm09-l3', stepIndex: 1, label: 'Billing Table' },
          },
        ],
        notYet: [
          'Avoid manually approving every table read—group policies handle 95% of requests automatically',
        ],
        diagram: {
          boundaries: [
            { id: 'b-hub', label: 'Enterprise Mesh Hub (35 Domains)', x: 205, y: 72, w: 485, h: 336, tone: 'sky' },
          ],
          nodes: [
            { id: 'dom', label: '35 Producer Cats', sublabel: 'Own storage + SLAs', shape: 'grid', tone: 'sky', x: 325, y: 245, w: 148, h: 38, details: { role: 'Independent domain lakehouses following shared schema & tag standards.', specs: 'Storage segregated per BU', costNote: 'DBU: ~$42,000/mo' } },
            { id: 'pol', label: 'FinOps Policies', sublabel: '99.4% attributed', shape: 'diamond', tone: 'amber', x: 545, y: 155, w: 142, h: 32, badge: 'CHARGEBACK', badgeTone: 'amber', details: { role: 'Enforces cost_center tags, auto-termination, and DBU budgets.', specs: 'system.billing.usage', costNote: 'Cloud compute: ~$36,000/mo', learnRef: { lessonId: 'm07-l2', stepIndex: 1, label: 'Job Compute' } } },
            { id: 'ds', label: 'Delta Sharing', sublabel: '42 live shares', shape: 'hexagon', tone: 'lavender', x: 545, y: 335, w: 142, h: 34, badge: 'ZERO COPY', badgeTone: 'sage', details: { role: 'Publishes live snapshots zero-copy using signed short-lived URLs.', specs: 'Token + D2D federation', costNote: 'Zero extra ETL cost', learnRef: { lessonId: 'm08-l1', stepIndex: 4, label: 'Lineage & Sharing' } } },
            { id: 'ext', label: 'Multi-Cloud BUs', sublabel: 'Azure · GCP · Partners', shape: 'stack', tone: 'sage', x: 815, y: 245, w: 138, h: 36, details: { role: 'External partners & acquired subsidiaries reading directly without SFTP.', specs: 'Spark / PowerBI / Iceberg', costNote: 'Cloud egress only' } },
          ],
          edges: [
            { id: 'e1', from: 'dom', to: 'pol', color: 'amber', dashed: true, packets: 2 },
            { id: 'e2', from: 'dom', to: 'ds', color: 'purple', packets: 3 },
            { id: 'e3', from: 'ds', to: 'ext', color: 'green', label: 'Live share', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 5,
        scaleLabel: '50 domains',
        shortLabel: 'Stage 5 · Global Mesh',
        title: '50-Domain Multi-Region Mesh + AI Discovery + Automated Governance',
        summary:
          'At 50 global domains, governance must be completely self-healing. Automated ABAC tags classify PII at landing time, Predictive Optimization maintains every managed table, and multi-region Delta Sharing connects hundreds of internal teams and external partners with zero manual tickets.',
        kpis: [
          { label: 'DOMAINS', value: '50 domains', tone: 'good' },
          { label: 'ACTIVE USERS', value: '1,800+', tone: 'good' },
          { label: 'TICKET SLA', value: 'Auto <1 hr', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$146,000', tone: 'default', note: '$79K DBU · $67K cloud' },
          { label: 'AUTO-OPTIMIZED', value: '100% tables', tone: 'good' },
        ],
        invariants: ['Zero Manual ACL Tickets', 'Predictive Optimization', 'Cross-Region Residency'],
        newAtThisSize: [
          {
            title: 'Tag-Based ABAC Policies',
            description: 'Applying a single tag like pii=high propagates row/column masking across 50 domains automatically.',
          },
          {
            title: 'Predictive Optimization Fleet-Wide',
            description: 'Eliminates manual OPTIMIZE and VACUUM schedules across thousands of managed tables.',
            learnRef: { lessonId: 'm06-l2', stepIndex: 4, label: 'Auto Clustering' },
          },
        ],
        notYet: [
          'Never spin up separate unlinked Unity Catalog metastores per team—keep one metastore per region',
        ],
        diagram: {
          boundaries: [
            { id: 'b-glob', label: '50-Domain Global Self-Service Mesh', x: 185, y: 72, w: 530, h: 336, tone: 'sage' },
          ],
          nodes: [
            { id: 'pr', label: '50 Domain Owners', sublabel: 'DABs + Contracts', shape: 'stack', tone: 'sky', x: 95, y: 245, w: 124, h: 38, details: { role: 'Autonomous business units shipping SLA-backed data products via Git.', specs: '100% CI/CD managed', costNote: 'DBU: ~$79,000/mo' } },
            { id: 'abac', label: 'ABAC Tag Engine', sublabel: 'Auto PII masking', shape: 'diamond', tone: 'lavender', x: 325, y: 165, w: 144, h: 34, badge: 'ZERO TICKETS', badgeTone: 'lavender', details: { role: 'Propagates security policies automatically from classification tags.', specs: 'Unity Catalog Governance', costNote: 'Included in UC', learnRef: { lessonId: 'm08-l1', stepIndex: 3, label: 'Row Filters & Masks' } } },
            { id: 'po', label: 'Predictive Opt', sublabel: 'Auto Liquid + Vacuum', shape: 'grid', tone: 'sage', x: 325, y: 325, w: 144, h: 34, details: { role: 'Automatically compacts, clusters, and vacuums thousands of tables.', specs: 'Serverless maintenance', costNote: 'Saves ~35% read DBUs' } },
            { id: 'hub', label: 'Data Market', sublabel: '500+ products', shape: 'cylinder', tone: 'sage', x: 565, y: 245, w: 146, h: 38, details: { role: 'Curated, quality-scored enterprise marketplace powering BI & AI.', specs: 'Monitored freshness & drift', costNote: 'Storage + Cloud: ~$67,000/mo' } },
            { id: 'all', label: '1,800 Consumers', sublabel: 'BI · ML · Partners', shape: 'hexagon', tone: 'lavender', x: 815, y: 245, w: 134, h: 36, badge: 'GLOBAL SHARE', badgeTone: 'sage', details: { role: 'Analysts, AI agents, and external partners reading governed live data.', specs: 'Serverless SQL + Delta Sharing' } },
          ],
          edges: [
            { id: 'e1', from: 'pr', to: 'abac', color: 'purple', packets: 2 },
            { id: 'e2', from: 'pr', to: 'po', color: 'blue', packets: 2 },
            { id: 'e3', from: 'abac', to: 'hub', color: 'purple', packets: 2 },
            { id: 'e4', from: 'po', to: 'hub', color: 'green', packets: 2 },
            { id: 'e5', from: 'hub', to: 'all', color: 'green', packets: 3 },
          ],
        },
      },
    ],
  },

  /* ===================== 5. REGULATED HEALTHCARE PII LAKEHOUSE ===================== */
  {
    id: 'bp-healthcare',
    title: 'Regulated Healthcare PII Lakehouse',
    subtitle: 'HIPAA & GDPR-compliant clinical ingestion with Unity Catalog Volumes, dynamic Row Filters, Column Masks, and immutable Audit System Tables.',
    volumeRange: '10 GB → 50 TB/day',
    stageCount: 5,
    domain: 'Healthcare & Compliance',
    examTag: 'Associate & Pro',
    isFull: true,
    stages: [
      {
        stageNumber: 1,
        scaleLabel: '10 GB / day',
        shortLabel: 'Stage 1 · Clinic Basics',
        title: 'Private VPC + Encrypted Volume + Isolated Bronze Landing',
        summary:
          'At single-hospital scale (10 GB/day of HL7/FHIR files), compliance starts with **private networking**, customer-managed KMS encryption keys, and locking raw patient exports inside a **Unity Catalog Volume** accessible only to the ETL Service Principal.',
        kpis: [
          { label: 'VOLUME / DAY', value: '10 GB', tone: 'good' },
          { label: 'ENCRYPTION', value: 'CMK / KMS', tone: 'good' },
          { label: 'RAW ACCESS', value: 'ETL SP Only', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$1,950', tone: 'good', note: '$650 DBU · $1.3K cloud' },
          { label: 'HIPAA AUDIT', value: 'Basic logs', tone: 'default' },
        ],
        invariants: ['Zero Public IPs', 'CMK Encryption', 'Least Privilege Bronze'],
        newAtThisSize: [
          {
            title: 'Unity Catalog Managed Volumes',
            description: 'Governs raw PDFs, HL7 messages, and CSVs with RBAC instead of raw bucket keys.',
            learnRef: { lessonId: 'm08-l1', stepIndex: 1, label: 'Central Metastore' },
          },
          {
            title: 'No Analyst Access to Bronze',
            description: 'Prevents accidental exposure of raw SSNs, MRNs, and patient names.',
          },
        ],
        notYet: [
          'No multi-country GDPR residency zoning yet',
          'No real-time HL7 streaming cluster needed for nightly clinic drops',
        ],
        diagram: {
          boundaries: [
            { id: 'b-vpc', label: 'Private HIPAA VPC (CMK Encrypted)', x: 245, y: 78, w: 465, h: 320, tone: 'lavender' },
          ],
          nodes: [
            { id: 'ehr', label: 'Hospital EHR', sublabel: 'HL7 / FHIR drops', shape: 'block', tone: 'amber', x: 115, y: 245, w: 126, h: 34, details: { role: 'Nightly clinical extracts pushed over PrivateLink tunnel.', specs: 'TLS 1.3 · 10 GB/day', costNote: 'PrivateLink: ~$350/mo' } },
            { id: 'vol', label: 'Bronze Volume', sublabel: 'ETL SP ONLY', shape: 'stack', tone: 'lavender', x: 365, y: 245, w: 140, h: 34, badge: 'CMK LOCKED', badgeTone: 'lavender', details: { role: 'Encrypted managed Volume blocking all direct BI/analyst reads.', specs: 'Customer-Managed Key (KMS)', costNote: 'Storage + KMS: ~$350/mo' } },
            { id: 'etl', label: 'Nightly Job', sublabel: 'De-identify PII', shape: 'hexagon', tone: 'sky', x: 585, y: 245, w: 132, h: 34, details: { role: 'Pseudonymizes patient MRNs and parses FHIR JSON into Silver Delta.', specs: 'Ephemeral Job Cluster', costNote: 'DBU: ~$650/mo' } },
            { id: 'gd', label: 'Gold Analytics', sublabel: 'Zero raw PII', shape: 'cylinder', tone: 'sage', x: 810, y: 245, w: 132, h: 36, details: { role: 'Aggregated clinical quality metrics safe for hospital staff.', specs: 'Serverless SQL small', costNote: 'SQL + Cloud: ~$600/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'ehr', to: 'vol', color: 'amber', packets: 2 },
            { id: 'e2', from: 'vol', to: 'etl', color: 'purple', packets: 2 },
            { id: 'e3', from: 'etl', to: 'gd', color: 'green', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 2,
        scaleLabel: '250 GB / day',
        shortLabel: 'Stage 2 · Dynamic Masks',
        title: 'Auto Loader + Silver De-ID + Dynamic Column Masks & Row Filters',
        summary:
          'At 250 GB/day across 12 clinics, maintaining separate copied tables for doctors, billing, and researchers explodes storage. You define **one governed Silver table** with **Unity Catalog Column Masks** (redact SSN/name) and **Row Filters** (clinic scoping).',
        kpis: [
          { label: 'VOLUME / DAY', value: '250 GB', tone: 'good' },
          { label: 'PII TABLES', value: '1 single copy', tone: 'good' },
          { label: 'ACCESS POLICY', value: 'Dynamic Mask', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$6,900', tone: 'good', note: '$3.1K DBU · $3.8K cloud' },
          { label: 'COPY SPRAWL', value: '-80%', tone: 'good' },
        ],
        invariants: ['Dynamic Column Masking', 'Clinic Row Filtering', 'Schema Rescue'],
        newAtThisSize: [
          {
            title: 'UC Column Masks (fn_mask_pii)',
            description: 'Returns hashed/redacted values for analysts while authorized clinicians see full context.',
            learnRef: { lessonId: 'm08-l1', stepIndex: 3, label: 'Row Filters & Masks' },
          },
          {
            title: 'Auto Loader Schema Rescue',
            description: 'Handles evolving HL7/FHIR vendor payloads safely inside _rescued_data.',
            learnRef: { lessonId: 'm04-l2', stepIndex: 2, label: '_rescued_data' },
          },
        ],
        notYet: [
          'No cross-region sovereign cloud split until EU/UK hospitals onboard',
        ],
        diagram: {
          boundaries: [
            { id: 'b-uc', label: 'HIPAA Dynamic Policy Plane', x: 265, y: 74, w: 415, h: 332, tone: 'lavender' },
          ],
          nodes: [
            { id: 'al', label: 'Auto Loader', sublabel: 'FHIR + _rescued', shape: 'hexagon', tone: 'sky', x: 120, y: 245, w: 128, h: 34, details: { role: 'Streams encrypted clinic files into Bronze Delta with schema safety.', specs: 'Notification queue mode', costNote: 'DBU: ~$950/mo', learnRef: { lessonId: 'm04-l2', stepIndex: 1, label: 'File Notifications' } } },
            { id: 'sv', label: 'Silver Patients', sublabel: '1 governed copy', shape: 'cylinder', tone: 'sage', x: 380, y: 245, w: 142, h: 38, details: { role: 'Single source of truth for encounters, labs, and demographics.', specs: 'Deletion Vectors + CMK', costNote: 'Storage + DBU: ~$2,200/mo' } },
            { id: 'pol', label: 'Mask + Filter', sublabel: 'SSN / clinic_id', shape: 'diamond', tone: 'lavender', x: 565, y: 155, w: 142, h: 32, badge: 'AUTO-REDACT', badgeTone: 'lavender', details: { role: 'SQL UDFs mask SSN/DOB and filter rows by user clinic membership.', specs: 'Enforced in SQL, Python & BI', costNote: 'Included in UC', learnRef: { lessonId: 'm08-l1', stepIndex: 3, label: 'Column Masks' } } },
            { id: 'doc', label: 'Clinicians', sublabel: 'Own clinic full', shape: 'hexagon', tone: 'sage', x: 805, y: 165, w: 130, h: 32, details: { role: 'Authorized physicians viewing only their assigned clinic rows.', specs: 'SSO + MFA via SCIM' } },
            { id: 'res', label: 'Researchers', sublabel: 'Masked / de-ID', shape: 'hexagon', tone: 'sky', x: 805, y: 325, w: 130, h: 32, details: { role: 'Runs cohort analytics on masked/pseudonymized fields only.', specs: 'Serverless SQL Warehouse', costNote: 'SQL + Cloud: ~$3,750/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'al', to: 'sv', color: 'blue', packets: 2 },
            { id: 'e2', from: 'pol', to: 'sv', color: 'purple', dashed: true, packets: 1 },
            { id: 'e3', from: 'sv', to: 'doc', color: 'green', label: 'Scoped', packets: 2 },
            { id: 'e4', from: 'sv', to: 'res', color: 'purple', label: 'Masked', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 3,
        scaleLabel: '2 TB / day',
        shortLabel: 'Stage 3 · Audit & GDPR',
        title: 'Audit System Tables + GDPR Right-to-Delete (MERGE + VACUUM)',
        summary:
          'At 2 TB/day, auditors demand **who queried Patient X and when**, plus proof of **GDPR Article 17 deletion within 30 days**. You enable system.access.audit retention, Deletion Vectors for fast patient purges, and automated VACUUM verification.',
        kpis: [
          { label: 'VOLUME / DAY', value: '2 TB', tone: 'good' },
          { label: 'AUDIT LOGS', value: '7-yr WORM', tone: 'good' },
          { label: 'GDPR PURGE SLA', value: '< 24 hrs', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$18,500', tone: 'default', note: '$9.1K DBU · $9.4K cloud' },
          { label: 'DV DELETE TIME', value: '4.8 s', tone: 'good' },
        ],
        invariants: ['Immutable Audit Log', 'Deletion Vectors Purge', 'Verified VACUUM'],
        newAtThisSize: [
          {
            title: 'Audit System Table Monitoring',
            description: 'Tracks every SELECT, GRANT, and Volume download in system.access.audit.',
            learnRef: { lessonId: 'm09-l3', stepIndex: 2, label: 'Audit Tables' },
          },
          {
            title: 'Fast GDPR Erasure with DVs',
            description: 'Deletion Vectors flag erased patient rows immediately, followed by scheduled VACUUM.',
            learnRef: { lessonId: 'm03-l2', stepIndex: 5, label: 'Deletion Vectors' },
          },
        ],
        notYet: [
          'Never lower global VACUUM retention below 168 hrs without pausing concurrent readers',
        ],
        diagram: {
          boundaries: [
            { id: 'b-comp', label: 'HIPAA + GDPR Compliance Plane', x: 245, y: 74, w: 465, h: 332, tone: 'sage' },
          ],
          nodes: [
            { id: 'req', label: 'GDPR Erasure', sublabel: 'Patient ID ticket', shape: 'block', tone: 'amber', x: 115, y: 175, w: 126, h: 32, details: { role: 'Automated workflow queue receiving verified patient deletion requests.', specs: 'Signed webhook + audit ID', costNote: 'Orchestration: ~$300/mo' } },
            { id: 'dv', label: 'DV Delete Job', sublabel: 'DELETE + VACUUM', shape: 'hexagon', tone: 'sky', x: 365, y: 175, w: 138, h: 32, badge: '4.8 s PURGE', badgeTone: 'sage', details: { role: 'Marks erased rows via Deletion Vectors; VACUUM sweeps old files after retention.', specs: 'Roaring bitmap sidecars', costNote: 'DBU: ~$2,100/mo', learnRef: { lessonId: 'm03-l2', stepIndex: 5, label: 'Deletion Vectors' } } },
            { id: 'tbl', label: 'Clinical Delta', sublabel: 'Liquid + CMK', shape: 'cylinder', tone: 'sage', x: 365, y: 315, w: 140, h: 34, details: { role: 'Core patient, lab, and imaging metadata tables.', specs: '2 TB/day · DVs ON', costNote: 'Storage + DBU: ~$10,800/mo' } },
            { id: 'aud', label: 'Audit Sys Table', sublabel: 'system.access.audit', shape: 'stack', tone: 'lavender', x: 605, y: 245, w: 148, h: 36, badge: '7-YR WORM', badgeTone: 'lavender', details: { role: 'Tamper-evident record of every query, mask evaluation, and export.', specs: 'Streamed to WORM S3 vault', costNote: 'Cloud WORM: ~$2,300/mo', learnRef: { lessonId: 'm09-l3', stepIndex: 2, label: 'Audit & Lineage' } } },
            { id: 'siem', label: 'SOC / SIEM', sublabel: 'Anomaly alerts', shape: 'hexagon', tone: 'amber', x: 815, y: 245, w: 126, h: 34, details: { role: 'Pages security team on bulk PII exports or failed mask grants.', specs: 'Real-time alert rules', costNote: 'SIEM ingest: ~$3,000/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'req', to: 'dv', color: 'amber', packets: 2 },
            { id: 'e2', from: 'dv', to: 'tbl', color: 'blue', packets: 2 },
            { id: 'e3', from: 'tbl', to: 'aud', color: 'purple', packets: 2 },
            { id: 'e4', from: 'aud', to: 'siem', color: 'green', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 4,
        scaleLabel: '12 TB / day',
        shortLabel: 'Stage 4 · Regional Residency',
        title: 'Sovereign US & EU Workspaces + Clean Rooms + DICOM Volumes',
        summary:
          'At 12 TB/day including radiology DICOM images and genomic VCFs, raw patient data **cannot leave its home country**. You deploy isolated US and EU regional metastores plus **Clean Rooms** so pharma researchers run approved queries without seeing individual records.',
        kpis: [
          { label: 'VOLUME / DAY', value: '12 TB', tone: 'good' },
          { label: 'DATA RESIDENCY', value: 'US + EU Split', tone: 'good' },
          { label: 'CLEAN ROOMS', value: 'Zero PII out', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$54,000', tone: 'default', note: '$26K DBU · $28K cloud' },
          { label: 'AUDIT COVERAGE', value: '100% queries', tone: 'good' },
        ],
        invariants: ['Sovereign Residency', 'K-Anonymity Clean Room', 'Zero Raw Egress'],
        newAtThisSize: [
          {
            title: 'Regional Metastores (US vs EU)',
            description: 'Enforces hard cloud residency guarantees while keeping identical DABs templates.',
          },
          {
            title: 'Databricks Clean Rooms',
            description: 'Lets external pharma partners compute aggregate cohort stats without raw row access.',
          },
        ],
        notYet: [
          'Avoid moving multi-TB DICOM images out of object storage—process metadata in Delta and binaries via Volumes',
        ],
        diagram: {
          boundaries: [
            { id: 'b-res', label: 'Regional Data Residency Zones', x: 185, y: 74, w: 530, h: 332, tone: 'lavender' },
          ],
          nodes: [
            { id: 'us', label: 'US HIPAA Zone', sublabel: 'Metastore US', shape: 'cylinder', tone: 'sky', x: 315, y: 170, w: 144, h: 34, details: { role: 'US clinical records, CMK keys, and imaging metadata.', specs: 'us-east PrivateLink', costNote: 'US Infra + DBU: ~$26,000/mo' } },
            { id: 'eu', label: 'EU GDPR Zone', sublabel: 'Metastore EU', shape: 'cylinder', tone: 'sage', x: 315, y: 320, w: 144, h: 34, details: { role: 'Strict EU-only storage & compute guaranteeing GDPR localization.', specs: 'eu-central PrivateLink', costNote: 'EU Infra + DBU: ~$22,000/mo' } },
            { id: 'dcm', label: 'DICOM Volumes', sublabel: 'Radiology binaries', shape: 'stack', tone: 'amber', x: 95, y: 245, w: 124, h: 36, details: { role: 'Governed raw medical imaging linked to Delta metadata tables.', specs: 'Object storage Volumes', costNote: 'Included in regional infra' } },
            { id: 'cr', label: 'Clean Room', sublabel: 'Aggregate only', shape: 'diamond', tone: 'lavender', x: 575, y: 245, w: 146, h: 38, badge: 'ZERO PII OUT', badgeTone: 'sage', details: { role: 'Privacy-safe sandbox allowing approved joins with k-anonymity thresholds.', specs: 'Zero raw record download', costNote: 'Serverless compute: ~$6,000/mo' } },
            { id: 'ph', label: 'Pharma Partners', sublabel: 'Cohort stats', shape: 'hexagon', tone: 'sage', x: 815, y: 245, w: 132, h: 34, details: { role: 'External clinical trial teams receiving aggregate efficacy results.', specs: 'Delta Sharing output' } },
          ],
          edges: [
            { id: 'e1', from: 'dcm', to: 'us', color: 'amber', packets: 2 },
            { id: 'e2', from: 'dcm', to: 'eu', color: 'amber', packets: 2 },
            { id: 'e3', from: 'us', to: 'cr', color: 'blue', packets: 2 },
            { id: 'e4', from: 'eu', to: 'cr', color: 'green', packets: 2 },
            { id: 'e5', from: 'cr', to: 'ph', color: 'purple', label: 'Aggregates', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 5,
        scaleLabel: '50 TB / day',
        shortLabel: 'Stage 5 · Global Clinical AI',
        title: 'Multi-Hospital Genomic Mesh + Real-Time Sepsis Alerts + Continuous Audit',
        summary:
          'At 50 TB/day across national health networks, clinical pipelines combine **real-time bedside vitals**, **governed multi-omics tables**, **automated continuous compliance scoring**, and **zero-copy Delta Sharing** for national public-health reporting.',
        kpis: [
          { label: 'VOLUME / DAY', value: '50 TB', tone: 'good' },
          { label: 'VITALS LATENCY', value: '2.5 s', tone: 'good' },
          { label: 'COMPLIANCE', value: 'Auto-attested', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$152,000', tone: 'default', note: '$74K DBU · $78K cloud' },
          { label: 'DR RPO / RTO', value: '< 5 min', tone: 'good' },
        ],
        invariants: ['Zero Unmasked Leaks', 'Multi-Region DR', 'Automated Attestation'],
        newAtThisSize: [
          {
            title: 'Real-Time Bedside Alerting',
            description: 'Watermarked streaming flags early sepsis vitals anomalies in under 3 seconds.',
            learnRef: { lessonId: 'm04-l2', stepIndex: 3, label: 'Watermarks' },
          },
          {
            title: 'Continuous Compliance Scorecards',
            description: 'Joins system.access.audit, lineage, and monitoring drift into live auditor dashboards.',
            learnRef: { lessonId: 'm09-l3', stepIndex: 2, label: 'Audit & Lineage' },
          },
        ],
        notYet: [
          'Never bypass Unity Catalog policies even for internal emergency sandbox notebooks',
        ],
        diagram: {
          boundaries: [
            { id: 'b-nat', label: 'National Healthcare Compliance Fabric', x: 185, y: 74, w: 530, h: 332, tone: 'sage' },
          ],
          nodes: [
            { id: 'icu', label: 'ICU + Genomics', sublabel: '50 TB/day', shape: 'stack', tone: 'amber', x: 95, y: 245, w: 124, h: 36, details: { role: 'Streaming bedside vitals merged with whole-genome sequencing drops.', specs: 'TLS + PrivateLink mesh', costNote: 'Cloud ingest: ~$22,000/mo' } },
            { id: 'st', label: 'Sepsis Stream', sublabel: '2.5 s alert SLA', shape: 'hexagon', tone: 'sky', x: 325, y: 165, w: 142, h: 32, badge: '2.5 s SLA', badgeTone: 'sage', details: { role: 'Continuous ML scoring alerting ICU nursing stations instantly.', specs: 'Photon Streaming + RocksDB', costNote: 'DBU: ~$28,000/mo' } },
            { id: 'om', label: 'Omics Lakehouse', sublabel: 'Liquid + CMK', shape: 'cylinder', tone: 'sage', x: 325, y: 325, w: 142, h: 34, details: { role: 'Petabyte cohort store for precision oncology and longitudinal studies.', specs: 'Predictive Optimization ON', costNote: 'Storage + DBU: ~$74,000/mo' } },
            { id: 'att', label: 'Auto-Audit Hub', sublabel: 'HIPAA + GDPR proof', shape: 'diamond', tone: 'lavender', x: 565, y: 245, w: 148, h: 38, badge: 'CONTINUOUS', badgeTone: 'lavender', details: { role: 'Automates regulator evidence packets from system tables & lineage.', specs: '7-yr immutable archive', costNote: 'SQL + WORM: ~$16,000/mo' } },
            { id: 'pub', label: 'Public Health', sublabel: 'Delta Sharing', shape: 'hexagon', tone: 'lavender', x: 815, y: 245, w: 132, h: 34, details: { role: 'Zero-copy de-identified surveillance feeds to national health agencies.', specs: 'Delta Sharing + k-anon', costNote: 'Cloud egress: ~$12,000/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'icu', to: 'st', color: 'amber', packets: 3 },
            { id: 'e2', from: 'icu', to: 'om', color: 'blue', packets: 3 },
            { id: 'e3', from: 'st', to: 'att', color: 'purple', packets: 2 },
            { id: 'e4', from: 'om', to: 'att', color: 'green', packets: 2 },
            { id: 'e5', from: 'att', to: 'pub', color: 'green', packets: 2 },
          ],
        },
      },
    ],
  },

  /* ===================== 6. LAKEHOUSE AI & PRODUCTION RAG PIPELINE ===================== */
  {
    id: 'bp-rag',
    title: 'Lakehouse AI & Production RAG',
    subtitle: 'Governed Unity Catalog Volumes chunked in PySpark into Delta tables with Change Data Feed synced to Vector Search and Model Serving.',
    volumeRange: '1K → 100M docs',
    stageCount: 5,
    domain: 'AI & Vector Search',
    examTag: 'Databricks Pro',
    isFull: true,
    stages: [
      {
        stageNumber: 1,
        scaleLabel: '1K docs',
        shortLabel: 'Stage 1 · Prototype',
        title: 'UC Volume → Python Chunker → Managed Vector Search Index',
        summary:
          'For 1,000 internal policy PDFs, skip complex orchestration. Upload PDFs to a **Unity Catalog Volume**, parse and chunk them with a simple PySpark notebook into a **Delta table with Change Data Feed**, and sync a managed **Delta Sync Vector Search** index.',
        kpis: [
          { label: 'CORPUS SIZE', value: '1K docs', tone: 'good' },
          { label: 'CHUNKS', value: '18K rows', tone: 'good' },
          { label: 'RETRIEVAL P95', value: '95 ms', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$780', tone: 'good', note: '$490 DBU · $290 cloud' },
          { label: 'SYNC LAG', value: 'Manual / hr', tone: 'default' },
        ],
        invariants: ['Single Delta Source', 'UC Volume Governance', 'Auto Embedding Sync'],
        newAtThisSize: [
          {
            title: 'Unity Catalog Volumes for PDFs',
            description: 'Stores unstructured docs alongside table governance and lineage.',
            learnRef: { lessonId: 'm08-l1', stepIndex: 1, label: 'Central Metastore' },
          },
          {
            title: 'Delta Change Data Feed (CDF)',
            description: 'Enables Vector Search to embed only newly added or edited chunks.',
          },
        ],
        notYet: [
          'No custom multi-stage reranker or hybrid BM25 tuning until eval scores show recall gaps',
          'No GPU cluster required—managed foundation embedding APIs handle 18K chunks in seconds',
        ],
        diagram: {
          nodes: [
            { id: 'vol', label: 'UC Volume', sublabel: '1K PDFs / MD', shape: 'stack', tone: 'amber', x: 130, y: 245, w: 128, h: 34, details: { role: 'Governed raw document store with RBAC & lineage.', specs: 'Managed Volume · ~4 GB', costNote: 'Storage: ~$10/mo' } },
            { id: 'chk', label: 'PySpark Chunk', sublabel: '512-tok overlap', shape: 'hexagon', tone: 'sky', x: 345, y: 245, w: 136, h: 34, details: { role: 'Parses PDFs and splits text with metadata (doc_id, page, updated_at).', specs: 'Ephemeral Job Cluster', costNote: 'DBU: ~$90/mo' } },
            { id: 'dl', label: 'Chunks Delta', sublabel: 'CDF enabled', shape: 'cylinder', tone: 'sage', x: 565, y: 245, w: 138, h: 34, details: { role: 'Source of truth Delta table triggering incremental embedding updates.', specs: '18K rows · CDF=true', costNote: 'Storage: ~$20/mo' } },
            { id: 'vs', label: 'Vector Search', sublabel: 'Delta Sync · 95ms', shape: 'grid', tone: 'lavender', x: 790, y: 245, w: 142, h: 36, badge: 'AUTO-SYNC', badgeTone: 'lavender', details: { role: 'Managed Vector Search index auto-embedding rows via foundation endpoint.', specs: '1 index unit · 95 ms P95', costNote: 'Serving + VS: ~$660/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'vol', to: 'chk', color: 'amber', packets: 2 },
            { id: 'e2', from: 'chk', to: 'dl', color: 'blue', packets: 2 },
            { id: 'e3', from: 'dl', to: 'vs', color: 'purple', label: 'CDF Sync', packets: 2 },
          ],
        },
      },
      {
        stageNumber: 2,
        scaleLabel: '100K docs',
        shortLabel: 'Stage 2 · Automated RAG',
        title: 'Auto Loader Ingestion + Lakeflow Pipeline + Model Serving RAG',
        summary:
          'At 100K support docs, tickets, and Confluence exports updated daily, manual notebooks go stale. You wire **Auto Loader** into a **Lakeflow Declarative Pipeline** with deduping expectations, syncing into **Vector Search** behind a **Model Serving** RAG chain logged in MLflow.',
        kpis: [
          { label: 'CORPUS SIZE', value: '100K docs', tone: 'good' },
          { label: 'CHUNKS', value: '2.1M rows', tone: 'good' },
          { label: 'RETRIEVAL P95', value: '78 ms', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$4,850', tone: 'good', note: '$2.8K DBU · $2.05K cloud' },
          { label: 'ANSWER GROUND', value: '91% cited', tone: 'good' },
        ],
        invariants: ['Idempotent Doc Updates', 'Citation Traceability', 'MLflow Eval Gate'],
        newAtThisSize: [
          {
            title: 'Auto Loader Unstructured Feed',
            description: 'Picks up only new/changed PDFs and DOCX files without re-parsing all 100K docs.',
            learnRef: { lessonId: 'm04-l2', stepIndex: 1, label: 'Auto Loader' },
          },
          {
            title: 'Quality Expectations on Chunks',
            description: 'Drops empty OCR artifacts and boilerplate headers before paying embedding tokens.',
            learnRef: { lessonId: 'm05-l3', stepIndex: 2, label: 'EXPECT DROP' },
          },
        ],
        notYet: [
          'No fine-tuning yet—clean chunking and metadata filters beat early LLM fine-tuning',
        ],
        diagram: {
          boundaries: [
            { id: 'b-rag', label: 'Incremental RAG Lakehouse', x: 255, y: 76, w: 440, h: 326, tone: 'sky' },
          ],
          nodes: [
            { id: 'al', label: 'Auto Loader', sublabel: '100K docs stream', shape: 'hexagon', tone: 'amber', x: 115, y: 245, w: 126, h: 34, details: { role: 'Detects new/modified files in UC Volume via queue notifications.', specs: 'availableNow hourly trigger', costNote: 'DBU: ~$450/mo', learnRef: { lessonId: 'm04-l2', stepIndex: 5, label: 'availableNow' } } },
            { id: 'dlt', label: 'Lakeflow Parse', sublabel: 'OCR + dedup rules', shape: 'diamond', tone: 'sky', x: 365, y: 175, w: 142, h: 32, badge: 'NO EMPTY CHUNKS', badgeTone: 'sage', details: { role: 'Distributed PySpark extraction with EXPECT rules pruning junk text.', specs: 'Saves ~22% embedding cost', costNote: 'DBU: ~$900/mo', learnRef: { lessonId: 'm05-l3', stepIndex: 1, label: 'ST vs MV' } } },
            { id: 'dl', label: 'Chunks Delta', sublabel: '2.1M rows + CDF', shape: 'cylinder', tone: 'sage', x: 365, y: 315, w: 142, h: 32, details: { role: 'Upserted via MERGE so edited docs replace stale chunks cleanly.', specs: '2.1M chunks · Liquid Clustered', costNote: 'Storage: ~$120/mo' } },
            { id: 'vs', label: 'Vector Search', sublabel: 'Hybrid + filters', shape: 'grid', tone: 'lavender', x: 595, y: 245, w: 140, h: 36, details: { role: 'Combines semantic vector similarity with doc_type/dept metadata filters.', specs: 'P95: 78 ms', costNote: 'VS + Embed: ~$1,650/mo' } },
            { id: 'ms', label: 'Model Serving', sublabel: 'LLM + Citations', shape: 'hexagon', tone: 'sage', x: 815, y: 245, w: 132, h: 36, badge: '91% CITED', badgeTone: 'sage', details: { role: 'Serves RAG chain with MLflow trace logging and user feedback capture.', specs: 'Pay-per-token endpoint', costNote: 'LLM + Cloud: ~$1,730/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'al', to: 'dlt', color: 'amber', packets: 2 },
            { id: 'e2', from: 'dlt', to: 'dl', color: 'blue', packets: 2 },
            { id: 'e3', from: 'dl', to: 'vs', color: 'purple', label: 'CDF', packets: 3 },
            { id: 'e4', from: 'vs', to: 'ms', color: 'green', label: 'Top-K', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 3,
        scaleLabel: '2M docs',
        shortLabel: 'Stage 3 · ACL & Eval',
        title: 'Document-Level ACLs + Hybrid Reranking + Automated Hallucination Eval',
        summary:
          'At 2M internal docs spanning HR, Legal, and Engineering, **unrestricted RAG is a security leak**. You propagate source **ACL lists** into Vector Search pre-filters, add **cross-encoder reranking**, and gate every prompt change on **AI Judge eval metrics**.',
        kpis: [
          { label: 'CORPUS SIZE', value: '2M docs', tone: 'good' },
          { label: 'CHUNKS', value: '38M rows', tone: 'good' },
          { label: 'RETRIEVAL P95', value: '62 ms', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$18,900', tone: 'default', note: '$10.4K DBU · $8.5K cloud' },
          { label: 'ACL LEAKS', value: '0 verified', tone: 'good' },
        ],
        invariants: ['Query-Time ACL Filter', 'Citation Required', 'Offline Eval Gate'],
        newAtThisSize: [
          {
            title: 'Metadata ACL Pre-Filtering',
            description: 'Passes user group IDs into Vector Search so restricted Legal/HR chunks never enter LLM context.',
            learnRef: { lessonId: 'm08-l1', stepIndex: 3, label: 'Row Filters & Masks' },
          },
          {
            title: 'Automated Trace + Judge Eval',
            description: 'Logs every live prompt, retrieved chunk, and hallucination score into Delta inference tables.',
          },
        ],
        notYet: [
          'Avoid caching raw LLM answers across different users with unequal document ACL permissions',
        ],
        diagram: {
          boundaries: [
            { id: 'b-gov', label: 'ACL-Governed RAG & Evaluation Plane', x: 245, y: 74, w: 465, h: 332, tone: 'lavender' },
          ],
          nodes: [
            { id: 'usr', label: 'User + Groups', sublabel: 'SSO JWT claims', shape: 'hexagon', tone: 'amber', x: 115, y: 245, w: 126, h: 34, details: { role: 'Supplies verified user identity and department ACL group list per query.', specs: 'OAuth 2.0 + SCIM', costNote: 'IAM infra: ~$400/mo' } },
            { id: 'vs', label: 'Vector Search', sublabel: '38M + ACL filter', shape: 'grid', tone: 'lavender', x: 365, y: 175, w: 146, h: 34, badge: 'ZERO ACL LEAK', badgeTone: 'sage', details: { role: 'Pre-filters chunks by user allowed_groups BEFORE nearest-neighbor search.', specs: 'Hybrid dense + sparse BM25', costNote: 'VS sharded: ~$6,800/mo' } },
            { id: 'rr', label: 'Reranker Model', sublabel: 'Top 50 → Top 6', shape: 'diamond', tone: 'sky', x: 365, y: 315, w: 146, h: 32, details: { role: 'Boosts precision by scoring retrieved pairs with a fast cross-encoder.', specs: 'Serverless GPU small', costNote: 'DBU: ~$2,200/mo' } },
            { id: 'ev', label: 'Eval & Traces', sublabel: 'Inference Table', shape: 'cylinder', tone: 'amber', x: 595, y: 175, w: 140, h: 32, details: { role: 'Scores faithfulness, groundedness, and latency drift on live traffic.', specs: 'MLflow + Lakehouse Mon.', costNote: 'DBU: ~$1,900/mo', learnRef: { lessonId: 'm09-l3', stepIndex: 4, label: 'Drift Monitoring' } } },
            { id: 'ms', label: 'Model Serving', sublabel: 'AI Gateway guard', shape: 'hexagon', tone: 'sage', x: 595, y: 315, w: 140, h: 34, badge: 'RATE + PII GUARD', badgeTone: 'sage', details: { role: 'Enforces rate limits, prompt-injection checks, and PII redaction.', specs: 'Provisioned throughput', costNote: 'Serving + Cloud: ~$7,600/mo' } },
            { id: 'ans', label: 'Cited Answer', sublabel: '62 ms retrieve', shape: 'block', tone: 'sage', x: 815, y: 245, w: 126, h: 34, details: { role: 'Returns grounded answers with clickable source document links.', specs: 'P95 TTFT: 480 ms' } },
          ],
          edges: [
            { id: 'e1', from: 'usr', to: 'vs', color: 'amber', label: 'ACL filter', packets: 2 },
            { id: 'e2', from: 'vs', to: 'rr', color: 'purple', label: 'Top 50', packets: 2 },
            { id: 'e3', from: 'rr', to: 'ms', color: 'blue', label: 'Top 6', packets: 2 },
            { id: 'e4', from: 'ms', to: 'ev', color: 'amber', dashed: true, packets: 1 },
            { id: 'e5', from: 'ms', to: 'ans', color: 'green', packets: 3 },
          ],
        },
      },
      {
        stageNumber: 4,
        scaleLabel: '20M docs',
        shortLabel: 'Stage 4 · GPU Batch + Shards',
        title: 'Distributed GPU Chunking + Sharded Vector Indexes + Prompt Cache',
        summary:
          'At 20M documents (~350M chunks), sequential embedding calls stall for days. You shift to **distributed PySpark GPU embedding batches**, partition **Vector Search across domain-sharded indexes**, and monitor token spend per business unit using **AI Gateway + System Tables**.',
        kpis: [
          { label: 'CORPUS SIZE', value: '20M docs', tone: 'good' },
          { label: 'CHUNKS', value: '350M rows', tone: 'good' },
          { label: 'RETRIEVAL P95', value: '49 ms', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$64,000', tone: 'default', note: '$36K DBU · $28K cloud' },
          { label: 'COST / 1K QRY', value: '$0.82', tone: 'good', note: '-48% cached' },
        ],
        invariants: ['Domain-Sharded Indexes', 'Token Chargeback', 'Zero Re-Embed Waste'],
        newAtThisSize: [
          {
            title: 'Content-Hash Dedup Before Embed',
            description: 'Skips re-embedding unchanged paragraphs across duplicate contracts and emails.',
          },
          {
            title: 'AI Gateway Token FinOps',
            description: 'Attributes LLM token usage per team in system.billing.usage.',
            learnRef: { lessonId: 'm09-l3', stepIndex: 1, label: 'Billing Table' },
          },
        ],
        notYet: [
          'Avoid storing raw 3,072-float arrays in uncompressed JSON—use Delta + binary float32 vectors',
        ],
        diagram: {
          boundaries: [
            { id: 'b-sc', label: 'High-Scale Sharded AI Plane', x: 245, y: 74, w: 465, h: 332, tone: 'sky' },
          ],
          nodes: [
            { id: 'gpu', label: 'PySpark GPU', sublabel: 'Hash dedup + embed', shape: 'stack', tone: 'sky', x: 115, y: 245, w: 132, h: 36, badge: '-40% TOKENS', badgeTone: 'sage', details: { role: 'Deduplicates chunks by SHA-256 hash and computes embeddings in GPU batches.', specs: 'Auto-scaling GPU Job Pool', costNote: 'GPU DBU: ~$14,000/mo' } },
            { id: 'dl', label: 'Liquid Chunks', sublabel: '350M float32 rows', shape: 'cylinder', tone: 'sage', x: 355, y: 245, w: 142, h: 38, details: { role: 'Liquid-clustered Delta source powering incremental domain syncs.', specs: 'CLUSTER BY (domain, hash)', costNote: 'Storage + DBU: ~$9,000/mo', learnRef: { lessonId: 'm06-l2', stepIndex: 3, label: 'Liquid Clustering' } } },
            { id: 'sh', label: 'Sharded Indexes', sublabel: '8 domain VS shards', shape: 'grid', tone: 'lavender', x: 585, y: 165, w: 146, h: 34, badge: '49 MS P95', badgeTone: 'sage', details: { role: 'Routes queries only to relevant domain index shards for fast recall.', specs: '8 managed Vector Search units', costNote: 'VS compute: ~$20,000/mo' } },
            { id: 'gw', label: 'AI Gateway', sublabel: 'Cache + FinOps', shape: 'diamond', tone: 'amber', x: 585, y: 325, w: 142, h: 32, details: { role: 'Exact-prefix prompt caching, fallback routing, and token chargeback.', specs: 'Multi-model fallback', costNote: 'System tables tracked' } },
            { id: 'ms', label: 'Serving Cluster', sublabel: 'Provisioned TPM', shape: 'hexagon', tone: 'sage', x: 815, y: 245, w: 134, h: 36, details: { role: 'Reserved throughput LLM endpoints avoiding rate-limit spikes.', specs: 'P95 TTFT: 340 ms', costNote: 'LLM + Cloud: ~$21,000/mo' } },
          ],
          edges: [
            { id: 'e1', from: 'gpu', to: 'dl', color: 'blue', packets: 3 },
            { id: 'e2', from: 'dl', to: 'sh', color: 'purple', label: 'Domain CDF', packets: 3 },
            { id: 'e3', from: 'sh', to: 'ms', color: 'green', packets: 3 },
            { id: 'e4', from: 'gw', to: 'ms', color: 'amber', dashed: true, packets: 2 },
          ],
        },
      },
      {
        stageNumber: 5,
        scaleLabel: '100M docs',
        shortLabel: 'Stage 5 · Global Multi-Agent',
        title: '100M-Doc Global RAG + Specialized Agents + Continuous Flywheel',
        summary:
          'At 100M enterprise documents (~1.8B chunks), a single retriever cannot serve every task. You run **governed multi-agent routing** across Vector Search, Genie SQL analytics, and external Federated tools—with **human feedback loops** continuously improving retrieval quality and cost.',
        kpis: [
          { label: 'CORPUS SIZE', value: '100M docs', tone: 'good' },
          { label: 'CHUNKS', value: '1.8B rows', tone: 'good' },
          { label: 'RETRIEVAL P95', value: '41 ms', tone: 'good' },
          { label: 'CLOUD + DBU', value: '$178,000', tone: 'default', note: '$96K DBU · $82K cloud' },
          { label: 'HALLUCINATION', value: '< 1.2%', tone: 'good' },
        ],
        invariants: ['Agent Tool RBAC', 'Feedback Flywheel', 'Zero Cross-Tenant Leak'],
        newAtThisSize: [
          {
            title: 'Multi-Agent Tool Orchestration',
            description: 'Routes unstructured questions to Vector Search and numeric KPIs to governed SQL warehouses.',
          },
          {
            title: 'Human-in-the-Loop Flywheel',
            description: 'Turns thumbs-down citations into golden eval datasets automatically inside Delta.',
          },
        ],
        notYet: [
          'Never grant autonomous AI agents raw write credentials outside scoped Unity Catalog functions',
        ],
        diagram: {
          boundaries: [
            { id: 'b-ai', label: 'Enterprise Multi-Agent Lakehouse AI', x: 185, y: 74, w: 530, h: 332, tone: 'lavender' },
          ],
          nodes: [
            { id: 'rt', label: 'Agent Router', sublabel: 'UC scoped tools', shape: 'diamond', tone: 'lavender', x: 95, y: 245, w: 124, h: 36, details: { role: 'Classifies user intent and dispatches across RAG, SQL, and API tools.', specs: 'Zero cross-tenant leakage', costNote: 'Router Serving: ~$12,000/mo' } },
            { id: 'vs', label: 'Global VS Fleet', sublabel: '1.8B chunks · 41ms', shape: 'grid', tone: 'lavender', x: 335, y: 165, w: 148, h: 34, badge: '1.8B CHUNKS', badgeTone: 'sage', details: { role: 'Geo-replicated Vector Search indexes synced continuously via Delta CDF.', specs: 'Quantized int8 embeddings', costNote: 'VS + Storage: ~$64,000/mo' } },
            { id: 'sql', label: 'SQL Tool (Genie)', sublabel: 'Trusted Gold KPIs', shape: 'cylinder', tone: 'sage', x: 335, y: 325, w: 148, h: 34, details: { role: 'Executes read-only governed SQL against certified Gold metrics.', specs: 'Serverless SQL Warehouse', costNote: 'SQL DBU: ~$26,000/mo' } },
            { id: 'llm', label: 'Model Serving', sublabel: 'Small/Large tiering', shape: 'hexagon', tone: 'sky', x: 565, y: 245, w: 146, h: 38, badge: '<1.2% HALLUC', badgeTone: 'sage', details: { role: 'Routes easy queries to fast 8B models, complex synthesis to frontier LLMs.', specs: 'Multi-region auto-scale', costNote: 'LLM + Cloud: ~$64,000/mo' } },
            { id: 'fb', label: 'Eval Flywheel', sublabel: 'Golden Delta set', shape: 'stack', tone: 'amber', x: 815, y: 245, w: 132, h: 36, details: { role: 'Logs traces & user ratings back into automated nightly CI eval suites.', specs: 'MLflow + System Tables', costNote: 'Eval jobs: ~$12,000/mo', learnRef: { lessonId: 'm09-l3', stepIndex: 4, label: 'Drift Monitoring' } } },
          ],
          edges: [
            { id: 'e1', from: 'rt', to: 'vs', color: 'purple', packets: 3 },
            { id: 'e2', from: 'rt', to: 'sql', color: 'green', packets: 2 },
            { id: 'e3', from: 'vs', to: 'llm', color: 'purple', packets: 3 },
            { id: 'e4', from: 'sql', to: 'llm', color: 'green', packets: 2 },
            { id: 'e5', from: 'llm', to: 'fb', color: 'amber', dashed: true, packets: 2 },
          ],
        },
      },
    ],
  },
];
