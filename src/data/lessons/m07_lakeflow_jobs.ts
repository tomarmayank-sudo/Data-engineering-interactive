import { FullLesson } from '../../types/schema';

export const m07LakeflowJobs: FullLesson = {
  id: 'm07-l1',
  moduleNumber: '07',
  moduleTitle: 'Orchestration & DataOps',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'Lakeflow Jobs (Workflows) & Task DAGs',
  subtitle: 'Orchestrate multi-task pipelines with shared job clusters, conditional branching, For-Each loops, retries, and Repair-and-Rerun.',
  duration: '10 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'Why chaining separate independent cron jobs wastes cluster startup time and breaks ordering',
    'How multi-task DAGs pass metadata using `dbutils.jobs.taskValues`',
    'How If/Else condition tasks and For-Each loops replace duplicate notebooks',
    'How retries, timeouts, and notifications protect morning SLAs',
    'How Repair-and-Rerun retries ONLY failed downstream tasks instead of the entire job',
  ],
  steps: [
    {
      id: 'isolated-crons',
      shortTitle: 'Fragile cron chain',
      headline: 'Independent time-based crons race, fail silently, and waste cluster boots',
      paragraphs: [
        'A common starter setup schedules 4 separate jobs by clock time: `Ingest` at 02:00, `Silver` at 02:15, `Gold` at 02:30, `BI Refresh` at 02:45.',
        'If `Ingest` takes 18 minutes on Black Friday, `Silver` starts early on **stale yesterday data**—and you pay 4 separate 4-minute cluster startup waits every single night.',
      ],
      kpis: [
        { label: 'CLUSTER BOOTS', value: '4× / night', tone: 'bad', note: '16 min wasted' },
        { label: 'ORDER SAFETY', value: 'Clock-guessed', tone: 'bad', note: 'Race condition!' },
        { label: 'COST WASTE', value: '+34%', tone: 'warn' },
        { label: 'FAILURE ALERT', value: 'Fragmented', tone: 'bad' },
      ],
      diagram: {
        nodes: [
          { id: 'j1', label: 'Ingest (02:00)', sublabel: 'Ran 18 min!', shape: 'block', tone: 'amber', x: 165, y: 170, w: 145, h: 30, badge: 'OVERRUN +3m', badgeTone: 'coral', pulse: true },
          { id: 'j2', label: 'Silver (02:15)', sublabel: 'Started too early!', shape: 'block', tone: 'coral', x: 455, y: 170, w: 145, h: 30, badge: 'STALE READ', badgeTone: 'coral' },
          { id: 'j3', label: 'Gold (02:30)', sublabel: 'Separate boot', shape: 'block', tone: 'amber', x: 455, y: 315, w: 145, h: 30 },
          { id: 'j4', label: 'BI (02:45)', sublabel: 'Wrong KPIs', shape: 'hexagon', tone: 'coral', x: 755, y: 245, w: 132, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'j1', to: 'j2', color: 'red', dashed: true, label: 'No dependency!', packets: 2 },
          { id: 'e2', from: 'j2', to: 'j3', color: 'amber', dashed: true, packets: 1 },
          { id: 'e3', from: 'j3', to: 'j4', color: 'red', dashed: true, packets: 2 },
        ],
        legend: [
          { color: 'red', label: 'Missed race-condition dependency' },
          { color: 'amber', label: 'Separate cluster boot delay' },
        ],
      },
    },
    {
      id: 'multi-task-dag',
      shortTitle: 'Multi-task DAG',
      headline: 'Combine tasks into one DAG sharing a single ephemeral job cluster',
      paragraphs: [
        'A **Lakeflow Job (Workflow)** links tasks with explicit `depends_on` edges: `Ingest` runs first; only when it succeeds do `Silver_Orders` and `Silver_Clicks` run **in parallel**; then `Gold_KPIs` executes and triggers the dashboard refresh.',
        'All tasks share **one job cluster**, paying startup time once—and passing small values (like `rows_loaded`) via `dbutils.jobs.taskValues`.',
      ],
      keyInsight: 'Sharing one job cluster across sequential tasks cuts boot overhead by 70%+ and guarantees exact execution order.',
      whatChanged: [
        'Replaced 4 disconnected crons with a single dependency-linked DAG',
        'Shared 1 ephemeral job cluster across Python, SQL, and DLT tasks',
        'Parallelized independent Silver tasks to halve wall-clock runtime',
      ],
      kpis: [
        { label: 'CLUSTER BOOTS', value: '1× shared', tone: 'good', note: '-12 min saved' },
        { label: 'ORDER SAFETY', value: 'Guaranteed', tone: 'good' },
        { label: 'WALL TIME', value: '14 min', tone: 'good', note: 'Parallel branches' },
        { label: 'MIXED TASKS', value: 'Py+SQL+DLT', tone: 'good' },
      ],
      code: {
        language: 'python',
        title: 'Pass metadata between DAG tasks via taskValues',
        snippet: `# Inside task: ingest_orders
dbutils.jobs.taskValues.set(key="rows_loaded", value=row_count)

# Inside downstream task: condition_check
count = dbutils.jobs.taskValues.get(
    taskKey="ingest_orders", key="rows_loaded", default=0
)`,
      },
      diagram: {
        boundaries: [
          { id: 'b-dag', label: 'Single Shared Job Cluster DAG', x: 55, y: 74, w: 790, h: 325, tone: 'sage' },
        ],
        nodes: [
          { id: 'ing', label: '1. Ingest', sublabel: 'Auto Loader', shape: 'hexagon', tone: 'amber', x: 160, y: 245, w: 128, h: 34, badge: 'sets rows_loaded', badgeTone: 'amber' },
          { id: 's1', label: '2a. Silver Orders', sublabel: 'Parallel branch', shape: 'block', tone: 'sky', x: 425, y: 160, w: 145, h: 30 },
          { id: 's2', label: '2b. Silver Clicks', sublabel: 'Parallel branch', shape: 'block', tone: 'sky', x: 425, y: 330, w: 145, h: 30 },
          { id: 'gd', label: '3. Gold Marts', sublabel: 'SQL task', shape: 'cylinder', tone: 'sage', x: 650, y: 245, w: 132, h: 34 },
          { id: 'bi', label: '4. Refresh BI', sublabel: 'Dashboard', shape: 'hexagon', tone: 'sage', x: 790, y: 245, w: 108, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 'ing', to: 's1', color: 'blue', packets: 2 },
          { id: 'e2', from: 'ing', to: 's2', color: 'blue', packets: 2 },
          { id: 'e3', from: 's1', to: 'gd', color: 'green', packets: 2 },
          { id: 'e4', from: 's2', to: 'gd', color: 'green', packets: 2 },
          { id: 'e5', from: 'gd', to: 'bi', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Parallel fan-out dependency' },
          { color: 'green', label: 'Join barrier → Gold refresh' },
        ],
      },
    },
    {
      id: 'conditional-branching',
      shortTitle: 'If / Else branching',
      headline: 'Skip expensive Gold rebuilds when zero new rows arrived',
      paragraphs: [
        'Use an **If/Else condition task** right after ingestion: check `{{tasks.ingest_orders.values.rows_loaded}} > 0`.',
        'On quiet Sunday nights with zero new files, the True branch skips cleanly—saving hours of idle Spark compute while sending a friendly status ping instead of failing.',
      ],
      whatChanged: [
        'Inserted native `If/Else` condition gate evaluating `rows_loaded > 0`',
        'Skipped unnecessary downstream Gold compute on empty batches',
      ],
      kpis: [
        { label: 'EMPTY RUN COST', value: '$0.12', tone: 'good', note: 'Was $14.80' },
        { label: 'BRANCHING', value: 'Native UI/YAML', tone: 'good' },
        { label: 'EVAL EXPR', value: 'rows_loaded > 0', tone: 'default' },
        { label: 'FALSE ALERTS', value: '0', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'ing', label: 'Ingest Task', sublabel: 'rows_loaded = 0', shape: 'block', tone: 'sky', x: 155, y: 245, w: 138, h: 32 },
          { id: 'cond', label: 'If / Else', sublabel: 'rows_loaded > 0 ?', shape: 'diamond', tone: 'lavender', x: 435, y: 245, w: 148, h: 36, badge: 'NATIVE CONDITION', badgeTone: 'lavender' },
          { id: 'yes', label: 'Run Silver + Gold', sublabel: 'True branch', shape: 'cylinder', tone: 'sage', x: 745, y: 165, w: 150, h: 30, dimmed: true },
          { id: 'no', label: 'Skip & Stop', sublabel: 'False · $0.12 saved', shape: 'block', tone: 'sage', x: 745, y: 320, w: 150, h: 30, badge: 'SAVED 99% $', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'ing', to: 'cond', color: 'purple', label: 'taskValue', packets: 2 },
          { id: 'e2', from: 'cond', to: 'yes', color: 'blue', dashed: true, label: 'True', packets: 1 },
          { id: 'e3', from: 'cond', to: 'no', color: 'green', label: 'False (skip)', packets: 2 },
        ],
        legend: [
          { color: 'purple', label: 'Passed taskValues metadata' },
          { color: 'green', label: 'Active short-circuit path' },
        ],
      },
    },
    {
      id: 'for-each-task',
      shortTitle: 'For-Each loop tasks',
      headline: 'Process 50 regions or tables in parallel with a single parameterized task',
      paragraphs: [
        'Instead of cloning the same notebook 50 times in your DAG (`ingest_us`, `ingest_eu`, `ingest_jp`…), wrap a single task inside a **For-Each task** looping over an array like `["us", "eu", "jp", "apac"]` with configurable `concurrency`.',
      ],
      whatChanged: [
        'Replaced 50 copy-pasted DAG nodes with 1 parameterized `For-Each` task',
        'Ran up to 8 regions concurrently inside controlled limits',
      ],
      kpis: [
        { label: 'DAG NODES', value: '1 loop', tone: 'good', note: 'Was 50 copies' },
        { label: 'CONCURRENCY', value: '8 parallel', tone: 'good' },
        { label: 'MAINTAINABILITY', value: '1 notebook', tone: 'good' },
        { label: 'PARAMETER', value: '{{input}}', tone: 'default' },
      ],
      diagram: {
        nodes: [
          { id: 'lst', label: 'List Task', sublabel: '["us","eu","jp"...]', shape: 'block', tone: 'lavender', x: 155, y: 245, w: 145, h: 32 },
          { id: 'fe', label: 'For-Each Loop', sublabel: 'concurrency = 8', shape: 'hexagon', tone: 'sky', x: 430, y: 245, w: 145, h: 36, badge: 'PARAMETERIZED', badgeTone: 'sky' },
          { id: 'r1', label: 'region = us', shape: 'block', tone: 'sage', x: 745, y: 150, w: 132, h: 24 },
          { id: 'r2', label: 'region = eu', shape: 'block', tone: 'sage', x: 745, y: 245, w: 132, h: 24 },
          { id: 'r3', label: 'region = jp', shape: 'block', tone: 'sage', x: 745, y: 340, w: 132, h: 24 },
        ],
        edges: [
          { id: 'e1', from: 'lst', to: 'fe', color: 'purple', packets: 2 },
          { id: 'e2', from: 'fe', to: 'r1', color: 'green', packets: 2 },
          { id: 'e3', from: 'fe', to: 'r2', color: 'green', packets: 2 },
          { id: 'e4', from: 'fe', to: 'r3', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'purple', label: 'Dynamic array input' },
          { color: 'green', label: 'Parallel parameterized execution' },
        ],
      },
    },
    {
      id: 'retries-and-repair',
      shortTitle: 'Repair & Rerun',
      headline: 'When step 3 fails at 3 AM, re-run ONLY steps 3 & 4—never re-pay for steps 1 & 2',
      paragraphs: [
        'Transient network blips happen. Configure automatic **task retries** (e.g., `max_retries: 2` with exponential backoff) for flaky APIs.',
        'If a hard code bug crashes `Gold_Marts` after `Ingest` and `Silver` already ran for 40 minutes, push the fix and click **Repair Run**: Lakeflow skips green tasks 1 & 2 completely and resumes right at task 3.',
      ],
      keyInsight: 'Repair Run only works safely when your tasks are **idempotent** (writing to Delta with MERGE or overwrite).',
      whatChanged: [
        'Fixed SQL bug in `Gold_Marts` and triggered **Repair Run**',
        'Skipped already-succeeded `Ingest` and `Silver` (saved 40 min & DBUs)',
      ],
      kpis: [
        { label: 'TASKS RE-RUN', value: '2 / 4 only', tone: 'good', note: 'Skipped green!' },
        { label: 'TIME SAVED', value: '40 min', tone: 'good' },
        { label: 'AUTO RETRIES', value: '2× backoff', tone: 'default' },
        { label: 'RECOVERY', value: '1 click', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 't1', label: '1. Ingest ✓', sublabel: 'Skipped on repair', shape: 'block', tone: 'neutral', x: 145, y: 245, w: 128, h: 30, dimmed: true, badge: 'CACHED OK', badgeTone: 'sage' },
          { id: 't2', label: '2. Silver ✓', sublabel: 'Skipped on repair', shape: 'block', tone: 'neutral', x: 350, y: 245, w: 128, h: 30, dimmed: true, badge: 'CACHED OK', badgeTone: 'sage' },
          { id: 't3', label: '3. Gold Marts', sublabel: 'Fixed & re-run!', shape: 'cylinder', tone: 'amber', x: 565, y: 245, w: 138, h: 36, badge: 'REPAIR START', badgeTone: 'amber', pulse: true },
          { id: 't4', label: '4. Refresh BI', sublabel: 'Runs next', shape: 'hexagon', tone: 'sage', x: 775, y: 245, w: 128, h: 32 },
        ],
        edges: [
          { id: 'e1', from: 't1', to: 't2', color: 'blue', dashed: true, packets: 1 },
          { id: 'e2', from: 't2', to: 't3', color: 'amber', dashed: true, packets: 1 },
          { id: 'e3', from: 't3', to: 't4', color: 'green', label: 'Resume', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Targeted Repair Run entry point' },
          { color: 'green', label: 'Downstream recovery flow' },
        ],
      },
    },
    {
      id: 'triggers-and-alerts',
      shortTitle: 'File-arrival triggers',
      headline: 'Trigger jobs the instant files land—and alert on SLA duration breaches',
      paragraphs: [
        'Instead of polling S3 every 5 minutes on a cron schedule, use a **File Arrival Trigger** (or **Table Update Trigger**): your DAG stays asleep at **$0** until a partner drops files into your Unity Catalog Volume.',
        'Attach health rules (e.g., warn if duration > 25 min) routing directly to Slack or PagerDuty.',
      ],
      examTip: 'Databricks exam favorite: use `File Arrival` triggers when upstream drop times are unpredictable, `Table Update` triggers for cross-job lineage, and always attach `on_failure` notifications to a team webhook (not one engineer’s email).',
      kpis: [
        { label: 'IDLE POLLING', value: '0 DBUs', tone: 'good', note: 'Event-driven' },
        { label: 'TRIGGER LATENCY', value: '< 1 min', tone: 'good' },
        { label: 'TRIGGER TYPES', value: 'Cron / File / Table', tone: 'default' },
        { label: 'HEALTH RULE', value: 'SLA > 25 min', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'vol', label: 'UC Volume Drop', sublabel: 'partner_sales.csv', shape: 'stack', tone: 'amber', x: 165, y: 245, w: 145, h: 32 },
          { id: 'trg', label: 'File Arrival', sublabel: 'Zero polling $0', shape: 'diamond', tone: 'lavender', x: 445, y: 245, w: 145, h: 34, badge: 'EVENT-DRIVEN', badgeTone: 'sage' },
          { id: 'job', label: 'Lakeflow Job', sublabel: 'Runs DAG', shape: 'hexagon', tone: 'sage', x: 745, y: 175, w: 138, h: 32 },
          { id: 'slk', label: 'Slack / PagerDuty', sublabel: 'SLA health rules', shape: 'block', tone: 'sky', x: 745, y: 315, w: 145, h: 28 },
        ],
        edges: [
          { id: 'e1', from: 'vol', to: 'trg', color: 'amber', packets: 2 },
          { id: 'e2', from: 'trg', to: 'job', color: 'green', packets: 3 },
          { id: 'e3', from: 'job', to: 'slk', color: 'blue', dashed: true, label: 'Health check', packets: 1 },
        ],
        legend: [
          { color: 'amber', label: 'File landing event' },
          { color: 'green', label: 'Triggered pipeline execution' },
          { color: 'blue', label: 'SLA alert webhook' },
        ],
      },
    },
  ],
};
