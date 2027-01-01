import { FullLesson } from '../../types/schema';

export const m07ComputeSelection: FullLesson = {
  id: 'm07-l2',
  moduleNumber: '07',
  moduleTitle: 'Orchestration & DataOps',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Compute Selection: Job vs All-Purpose vs Serverless',
  subtitle: 'Compare startup latency, DBU billing rates, and auto-scaling behavior so you stop burning budget on idle clusters.',
  duration: '9 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'Why running scheduled ETL on All-Purpose clusters can cost 3× more',
    'How ephemeral Job Clusters terminate cleanly at $0 idle cost',
    'How Serverless SQL & Serverless Jobs eliminate 4-minute startup waits',
    'How Photon + Enhanced Autoscaling optimize bursty streaming workloads',
    'A simple decision rule matching every workload to its cheapest fast compute tier',
  ],
  steps: [
    {
      id: 'all-purpose-trap',
      shortTitle: 'All-Purpose trap',
      headline: 'Scheduling production jobs on an All-Purpose cluster is the #1 cost mistake',
      paragraphs: [
        'An **All-Purpose cluster** is designed for interactive notebook exploration—engineers typing ad-hoc queries, sharing one warm VM pool, and debugging code.',
        'Its DBU rate is **roughly 2×–3× higher** than Jobs Compute—and if someone disables auto-termination or triggers hourly jobs, it sits awake burning cloud VM + DBU spend 24/7.',
      ],
      kpis: [
        { label: 'DBU RATE', value: 'Highest ($$$)', tone: 'bad', note: 'Interactive rate' },
        { label: 'IDLE TIME', value: '78% wasted', tone: 'bad', note: 'Stays running' },
        { label: 'STARTUP', value: 'Warm (0 s)', tone: 'good', note: 'If kept alive' },
        { label: 'PROD READY?', value: 'NO ✗', tone: 'bad' },
      ],
      diagram: {
        nodes: [
          { id: 'job', label: 'Nightly ETL', sublabel: 'Runs 20 min / hr', shape: 'block', tone: 'sky', x: 165, y: 245, w: 138, h: 32 },
          { id: 'ap', label: 'All-Purpose 16×', sublabel: '24/7 billed $$$', shape: 'stack', tone: 'coral', x: 515, y: 245, w: 165, h: 42, badge: 'IDLE 78% · $$$', badgeTone: 'coral', pulse: true },
          { id: 'bill', label: '$18,400 / mo', sublabel: 'Overbilled!', shape: 'block', tone: 'coral', x: 785, y: 245, w: 132, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'job', to: 'ap', color: 'amber', packets: 2 },
          { id: 'e2', from: 'ap', to: 'bill', color: 'red', label: 'High DBU rate', packets: 4, speed: 'fast' },
        ],
        legend: [
          { color: 'red', label: 'Wasted interactive DBU billing' },
        ],
      },
    },
    {
      id: 'ephemeral-job-cluster',
      shortTitle: 'Ephemeral Job Cluster',
      headline: 'Job Clusters spin up for the run, bill low DBUs, and terminate at $0',
      paragraphs: [
        'For scheduled production ETL, always select a **Job Cluster**. It spins up a fresh isolated environment for your DAG, executes at the much lower **Jobs Compute DBU rate**, and shuts itself down the second the last task completes.',
        'The only trade-off is a **2–4 minute cold-start** while cloud VMs boot—totally invisible for nightly or hourly batch jobs.',
      ],
      whatChanged: [
        'Switched production workflow from All-Purpose to an ephemeral Job Cluster',
        'Monthly spend plunged from $18,400 down to $4,100 (-78%)',
        'Isolated runs eliminate cross-team library conflicts',
      ],
      kpis: [
        { label: 'DBU RATE', value: 'Low ($)', tone: 'good', note: '~65% cheaper' },
        { label: 'IDLE COST', value: '$0.00', tone: 'good', note: 'Auto-terminates' },
        { label: 'COLD START', value: '2–4 min', tone: 'warn', note: 'VM spin-up' },
        { label: 'MONTHLY COST', value: '$4,100', tone: 'good', note: '-78% savings!' },
      ],
      code: {
        language: 'yaml',
        title: 'Ephemeral autoscaling Job Cluster definition',
        snippet: `job_clusters:
  - job_cluster_key: prod_etl
    new_cluster:
      spark_version: 15.4.x-scala2.12
      node_type_id: i3.xlarge
      autoscale:
        min_workers: 2
        max_workers: 10`,
      },
      diagram: {
        nodes: [
          { id: 'trg', label: '02:00 Trigger', sublabel: 'Job starts', shape: 'block', tone: 'sky', x: 145, y: 245, w: 130, h: 30 },
          { id: 'boot', label: 'VM Boot', sublabel: '3 min cold start', shape: 'block', tone: 'amber', x: 350, y: 245, w: 128, h: 30 },
          { id: 'jc', label: 'Job Cluster', sublabel: 'Low DBU · isolated', shape: 'hexagon', tone: 'sage', x: 565, y: 245, w: 142, h: 36, badge: '-78% BILL', badgeTone: 'sage' },
          { id: 'off', label: 'Terminated', sublabel: '$0 idle', shape: 'block', tone: 'sage', x: 775, y: 245, w: 128, h: 30, badge: 'CLEAN EXIT', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'trg', to: 'boot', color: 'blue', packets: 1 },
          { id: 'e2', from: 'boot', to: 'jc', color: 'amber', packets: 2 },
          { id: 'e3', from: 'jc', to: 'off', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'VM startup wait' },
          { color: 'green', label: 'Low-rate execution → $0 stop' },
        ],
      },
    },
    {
      id: 'serverless-instant-compute',
      shortTitle: 'Serverless Compute',
      headline: 'Serverless boots in ~5 seconds with zero cluster sizing or idle VMs',
      paragraphs: [
        'For short frequent jobs (every 5 minutes) or interactive BI dashboards, paying a 3-minute VM boot every time wastes more time than the query itself.',
        '**Serverless Compute** (SQL Warehouses, Serverless Jobs, Serverless DLT) pulls pre-warmed Photon capacity from Databricks’ managed pool in **~3–8 seconds**, scales automatically per query, and drops to **$0 immediately** when quiet.',
      ],
      keyInsight: 'On short bursty jobs (< 15 minutes), Serverless often costs **less** than classic Job Clusters because you pay zero dollars waiting for VMs to boot and drain!',
      whatChanged: [
        'Migrated bursty 5-minute pipeline & BI dashboards to Serverless Compute',
        'Startup latency plunged from 3.5 minutes down to 5 seconds',
        'Eliminated manual instance-type picking and Spark driver sizing',
      ],
      kpis: [
        { label: 'STARTUP TIME', value: '~5 s', tone: 'good', note: '40× faster boot' },
        { label: 'IDLE BILLING', value: '$0 / instant', tone: 'good', note: 'Auto-suspend' },
        { label: 'OPS TUNING', value: 'Zero VM ops', tone: 'good' },
        { label: 'ENGINE', value: 'Photon built-in', tone: 'good' },
      ],
      diagram: {
        boundaries: [
          { id: 'b-srv', label: 'Databricks Managed Serverless Pool', x: 300, y: 76, w: 360, h: 320, tone: 'sage' },
        ],
        nodes: [
          { id: 'q', label: 'BI / 5-min Job', sublabel: 'Bursty demand', shape: 'block', tone: 'sky', x: 145, y: 245, w: 138, h: 32 },
          { id: 'pool', label: 'Warm Pool', sublabel: 'Photon instant', shape: 'hexagon', tone: 'sage', x: 480, y: 245, w: 162, h: 40, badge: '5 s START ✓', badgeTone: 'sage' },
          { id: 'out', label: 'Instant Scale', sublabel: 'Pay-per-second', shape: 'cylinder', tone: 'sage', x: 785, y: 245, w: 132, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 'q', to: 'pool', color: 'green', label: '5 s attach', packets: 3, speed: 'fast' },
          { id: 'e2', from: 'pool', to: 'out', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'green', label: 'Instant pre-warmed Photon capacity' },
        ],
      },
    },
    {
      id: 'autoscaling-behavior',
      shortTitle: 'Autoscaling physics',
      headline: 'Classic autoscaling scales up slowly—Enhanced Autoscaling tracks spikes fast',
      paragraphs: [
        'Setting `min: 2, max: 32` helps handle peak traffic, but classic autoscaling waits minutes for new VMs during sudden traffic bursts—and leaves executors idle during shuffle wait states.',
        '**Enhanced Autoscaling** (available on DLT & Serverless) proactively predicts backlog growth and scales *down* gracefully without aborting running Spark tasks.',
      ],
      kpis: [
        { label: 'SCALE-UP', value: 'Fast (Serverless)', tone: 'good' },
        { label: 'SCALE-DOWN', value: 'Task-safe', tone: 'good', note: 'Graceful drain' },
        { label: 'OVER-PROVISION', value: 'Minimal', tone: 'good' },
        { label: 'SPOT MIX', value: 'Workers only', tone: 'warn', note: 'Never on Driver!' },
      ],
      diagram: {
        nodes: [
          { id: 'sp', label: 'Traffic Spike', sublabel: '5× event surge', shape: 'stack', tone: 'amber', x: 165, y: 245, w: 140, h: 32 },
          { id: 'as', label: 'Enhanced Scale', sublabel: '2 → 24 workers', shape: 'diamond', tone: 'sky', x: 455, y: 245, w: 148, h: 36, badge: 'AUTO-RIGHTSIZED', badgeTone: 'sage' },
          { id: 'ok', label: 'Steady SLA', sublabel: 'Drops back to 2', shape: 'hexagon', tone: 'sage', x: 755, y: 245, w: 140, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 'sp', to: 'as', color: 'amber', packets: 3 },
          { id: 'e2', from: 'as', to: 'ok', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Queue backlog surge' },
          { color: 'green', label: 'Elastic SLA-safe scaling' },
        ],
      },
    },
    {
      id: 'spot-instances-rule',
      shortTitle: 'Spot & Photon rule',
      headline: 'Use Spot VMs on workers for 60% cheaper cloud bills—keep Driver on On-Demand',
      paragraphs: [
        'Cloud Spot/Preemptible VMs are dramatically cheaper but can be reclaimed with 2 minutes’ notice. Put **workers** on Spot (with fallback to On-Demand) so Spark simply retries lost tasks—and **always keep the Driver on On-Demand**, because losing the Driver kills the entire job!',
      ],
      examTip: 'Databricks exam staple: Spot instances save money on worker nodes for fault-tolerant batch jobs. NEVER run the Spark Driver node on Spot!',
      kpis: [
        { label: 'DRIVER NODE', value: 'On-Demand ✓', tone: 'good', note: 'Never Spot!' },
        { label: 'WORKER NODES', value: 'Spot + fallback', tone: 'good', note: '-60% cloud VM' },
        { label: 'PHOTON', value: 'Best for SQL/ETL', tone: 'good' },
        { label: 'POLICIES', value: 'Enforce limits', tone: 'default' },
      ],
      diagram: {
        nodes: [
          { id: 'drv', label: 'Driver Node', sublabel: 'On-Demand VM', shape: 'hexagon', tone: 'sage', x: 245, y: 245, w: 148, h: 36, badge: 'PROTECTED ✓', badgeTone: 'sage' },
          { id: 'w1', label: 'Spot Workers', sublabel: '-60% EC2/VM cost', shape: 'stack', tone: 'sky', x: 605, y: 175, w: 155, h: 32, badge: 'RETRY-SAFE', badgeTone: 'sky' },
          { id: 'w2', label: 'On-Demand Fallback', sublabel: 'If reclaimed', shape: 'block', tone: 'amber', x: 605, y: 315, w: 155, h: 30 },
        ],
        edges: [
          { id: 'e1', from: 'drv', to: 'w1', color: 'blue', label: 'Schedules', packets: 2 },
          { id: 'e2', from: 'drv', to: 'w2', color: 'amber', dashed: true, label: 'Fallback', packets: 1 },
        ],
        legend: [
          { color: 'blue', label: 'Primary Spot worker execution' },
          { color: 'amber', label: 'Automatic On-Demand fallback' },
        ],
      },
    },
    {
      id: 'compute-decision-tree',
      shortTitle: 'Decision matrix',
      headline: 'Quick cheat rule: pick the exact right compute tier in 5 seconds',
      paragraphs: [
        'Use **Serverless SQL Warehouse** for all BI dashboards & ad-hoc SQL. Use **Serverless Jobs / Job Clusters** for scheduled production ETL. Reserve **All-Purpose clusters** (with strict 15–30 min auto-termination!) strictly for interactive R&D and debugging.',
      ],
      kpis: [
        { label: 'BI / SQL', value: 'Serverless WH', tone: 'good' },
        { label: 'SHORT ETL', value: 'Serverless Job', tone: 'good' },
        { label: 'HEAVY BATCH', value: 'Job Cluster', tone: 'good' },
        { label: 'DEV / DEBUG', value: 'All-Purpose', tone: 'warn', note: 'Auto-term 20m' },
      ],
      diagram: {
        nodes: [
          { id: 'q', label: 'Workload?', sublabel: 'Select compute', shape: 'diamond', tone: 'lavender', x: 155, y: 245, w: 132, h: 34 },
          { id: 'bi', label: 'Serverless SQL', sublabel: 'BI & Analyst SQL', shape: 'hexagon', tone: 'sage', x: 525, y: 140, w: 162, h: 28, badge: 'INSTANT', badgeTone: 'sage' },
          { id: 'jb', label: 'Job / Serverless', sublabel: 'Prod Pipelines', shape: 'hexagon', tone: 'sky', x: 525, y: 245, w: 162, h: 28, badge: 'CHEAPEST DBU', badgeTone: 'sage' },
          { id: 'ap', label: 'All-Purpose', sublabel: 'Interactive Dev', shape: 'block', tone: 'amber', x: 525, y: 350, w: 162, h: 28, badge: 'AUTO-TERM 20m', badgeTone: 'amber' },
        ],
        edges: [
          { id: 'e1', from: 'q', to: 'bi', color: 'green', label: 'SQL/BI', packets: 2 },
          { id: 'e2', from: 'q', to: 'jb', color: 'blue', label: 'Scheduled', packets: 2 },
          { id: 'e3', from: 'q', to: 'ap', color: 'amber', label: 'Dev only', packets: 1 },
        ],
        legend: [
          { color: 'green', label: 'Elastic BI serving' },
          { color: 'blue', label: 'Production ETL' },
          { color: 'amber', label: 'Interactive dev only' },
        ],
      },
    },
  ],
};
