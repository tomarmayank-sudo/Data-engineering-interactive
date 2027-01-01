import { FullLesson } from '../../types/schema';

export const m07DabsCicd: FullLesson = {
  id: 'm07-l3',
  moduleNumber: '07',
  moduleTitle: 'Orchestration & DataOps',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'Databricks Asset Bundles (DABs) & CI/CD Promotion',
  subtitle: 'Version-control jobs, DLT pipelines, and Unity Catalog assets in databricks.yml and promote cleanly from Dev → Staging → Prod.',
  duration: '10 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'Why clicking “Edit Job” directly in the Prod UI causes drift and mystery outages',
    'How `databricks.yml` declares Jobs, DLT pipelines, clusters, and targets as code',
    'How isolated target modes (`development` vs `production`) prevent devs from clobbering Prod',
    'How GitHub Actions validates, unit-tests, and deploys bundles via Service Principal',
    'How to promote releases safely across Dev → Staging → Prod catalogs',
  ],
  steps: [
    {
      id: 'clickops-drift',
      shortTitle: 'ClickOps drift',
      headline: 'Manually editing jobs in the production UI breaks reproducibility',
      paragraphs: [
        'When engineers tweak a schedule in Prod UI, hotfix a notebook cell directly in a shared folder, and copy SQL into Staging by hand, no two environments match anymore.',
        'There’s no code review, no automated rollback, and no way to recreate the workspace after an accidental delete.',
      ],
      kpis: [
        { label: 'CONFIG DRIFT', value: 'High', tone: 'bad', note: 'Dev ≠ Prod' },
        { label: 'CODE REVIEW', value: 'None', tone: 'bad', note: 'Direct UI edits' },
        { label: 'ROLLBACK', value: 'Manual', tone: 'bad' },
        { label: 'AUDITABILITY', value: 'Poor', tone: 'warn' },
      ],
      diagram: {
        nodes: [
          { id: 'u1', label: 'Dev UI Clicks', sublabel: 'Ad-hoc notebook', shape: 'block', tone: 'amber', x: 175, y: 170, w: 142, h: 30 },
          { id: 'u2', label: 'Prod Hotfix', sublabel: 'No PR review!', shape: 'block', tone: 'coral', x: 175, y: 315, w: 142, h: 30, badge: 'NO GIT HISTORY', badgeTone: 'coral', pulse: true },
          { id: 'pr', label: 'Out-of-Sync Prod', sublabel: 'Breaks on redeploy', shape: 'cylinder', tone: 'coral', x: 615, y: 245, w: 162, h: 38, badge: 'DRIFTED', badgeTone: 'coral' },
        ],
        edges: [
          { id: 'e1', from: 'u1', to: 'pr', color: 'amber', dashed: true, packets: 1 },
          { id: 'e2', from: 'u2', to: 'pr', color: 'red', label: 'Unreviewed edit', packets: 3 },
        ],
        legend: [
          { color: 'red', label: 'Unreviewed ClickOps mutation' },
        ],
      },
    },
    {
      id: 'databricks-yml',
      shortTitle: 'databricks.yml',
      headline: 'Define your entire pipeline—jobs, DLT, schemas, and code—in one bundle',
      paragraphs: [
        '**Databricks Asset Bundles (DABs)** package your Python/SQL source code together with declarative YAML definitions of your Jobs, Lakeflow DLT pipelines, and Unity Catalog target variables.',
        'Everything lives in Git right next to your code—one pull request updates both the transformation logic AND the job config atomically.',
      ],
      keyInsight: 'Think of DABs as Terraform tailored natively for Databricks Data Engineering assets, driven by `databricks bundle validate` & `deploy`.',
      whatChanged: [
        'Captured Jobs, DLT pipelines, and variables inside `databricks.yml`',
        'Co-located infrastructure config alongside transformation code in Git',
      ],
      kpis: [
        { label: 'CONFIG FORMAT', value: 'YAML + Git', tone: 'good' },
        { label: 'ASSETS BUNDLED', value: 'Jobs + DLT + UC', tone: 'good' },
        { label: 'CLI COMMAND', value: 'bundle deploy', tone: 'default' },
        { label: 'DRIFT', value: '0%', tone: 'good', note: 'Single source' },
      ],
      code: {
        language: 'yaml',
        title: 'databricks.yml bundle definition',
        snippet: `bundle:
  name: commerce_lakehouse

variables:
  catalog:
    description: Target Unity Catalog name

resources:
  jobs:
    daily_orders:
      name: "orders_pipeline_\${bundle.target}"
      tasks:
        - task_key: build_silver
          notebook_task:
            notebook_path: ./src/silver_orders.py
            base_parameters: { catalog: "\${var.catalog}" }

targets:
  dev:
    mode: development
    variables: { catalog: commerce_dev }
  prod:
    mode: production
    variables: { catalog: commerce_prod }`,
      },
      diagram: {
        nodes: [
          { id: 'git', label: 'Git Repo', sublabel: 'src/ + databricks.yml', shape: 'stack', tone: 'lavender', x: 165, y: 245, w: 152, h: 36, badge: 'VERSIONED ✓', badgeTone: 'sage' },
          { id: 'cli', label: 'Databricks CLI', sublabel: 'validate + deploy', shape: 'hexagon', tone: 'sky', x: 455, y: 245, w: 148, h: 34 },
          { id: 'job', label: 'Jobs + DLT', sublabel: 'Created from YAML', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 145, h: 36, badge: 'REPRODUCIBLE', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'git', to: 'cli', color: 'purple', packets: 2 },
          { id: 'e2', from: 'cli', to: 'job', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'purple', label: 'Git-tracked YAML definition' },
          { color: 'green', label: 'Automated asset deployment' },
        ],
      },
    },
    {
      id: 'dev-target-isolation',
      shortTitle: 'Dev mode isolation',
      headline: 'mode: development auto-prefixes resources and pauses schedules safely',
      paragraphs: [
        'When Alice and Bob both run `databricks bundle deploy -t dev` from their laptops, DABs automatically prefixes their jobs with `[dev alice]` / `[dev bob]`, pauses cron schedules, points at `commerce_dev`, and tags resources for easy cleanup.',
        'Nobody ever accidentally triggers a production email or overwrites a colleague’s table.',
      ],
      whatChanged: [
        'Added `mode: development` isolating each engineer’s workspace path',
        'Auto-paused production cron triggers in Dev targets',
      ],
      kpis: [
        { label: 'COLLISIONS', value: '0', tone: 'good', note: 'User-prefixed' },
        { label: 'CRON SCHEDULES', value: 'Auto-paused', tone: 'good' },
        { label: 'DATA CATALOG', value: 'commerce_dev', tone: 'good' },
        { label: 'CLEANUP', value: 'bundle destroy', tone: 'default' },
      ],
      diagram: {
        nodes: [
          { id: 'a', label: 'Alice Laptop', sublabel: 'bundle deploy -t dev', shape: 'block', tone: 'sky', x: 155, y: 170, w: 145, h: 30 },
          { id: 'b', label: 'Bob Laptop', sublabel: 'bundle deploy -t dev', shape: 'block', tone: 'sky', x: 155, y: 315, w: 145, h: 30 },
          { id: 'da', label: '[dev alice] job', sublabel: 'catalog: dev · paused', shape: 'cylinder', tone: 'sage', x: 545, y: 170, w: 162, h: 30, badge: 'ISOLATED', badgeTone: 'sage' },
          { id: 'db', label: '[dev bob] job', sublabel: 'catalog: dev · paused', shape: 'cylinder', tone: 'sage', x: 545, y: 315, w: 162, h: 30, badge: 'ISOLATED', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'a', to: 'da', color: 'green', packets: 2 },
          { id: 'e2', from: 'b', to: 'db', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Isolated sandbox deployment' },
        ],
      },
    },
    {
      id: 'ci-checks-pr',
      shortTitle: 'CI PR pipeline',
      headline: 'Every Pull Request runs unit tests, linting, and bundle validate automatically',
      paragraphs: [
        'Before merging to `main`, GitHub Actions (or Azure DevOps / GitLab CI) runs `pytest` using Databricks Connect or local PySpark, checks SQL formatting, and executes **`databricks bundle validate -t staging`** to catch broken YAML references immediately.',
      ],
      whatChanged: [
        'Wired automated `pytest` + `bundle validate` checks on every PR',
        'Blocked merges containing syntax errors or missing catalog parameters',
      ],
      kpis: [
        { label: 'PR CHECKS', value: 'Automated ✓', tone: 'good' },
        { label: 'UNIT TESTS', value: 'pytest pass', tone: 'good' },
        { label: 'YAML CHECK', value: 'bundle validate', tone: 'good' },
        { label: 'BAD MERGES', value: 'Blocked', tone: 'good' },
      ],
      code: {
        language: 'yaml',
        title: '.github/workflows/ci.yml snippet',
        snippet: `- name: Run PySpark unit tests
  run: pytest tests/
- name: Validate Databricks Asset Bundle
  run: databricks bundle validate -t prod`,
      },
      diagram: {
        nodes: [
          { id: 'pr', label: 'Pull Request', sublabel: 'feature/vat-fix', shape: 'block', tone: 'lavender', x: 145, y: 245, w: 138, h: 32 },
          { id: 't1', label: 'pytest', sublabel: 'Transform logic', shape: 'hexagon', tone: 'sky', x: 425, y: 170, w: 140, h: 30, badge: 'PASS ✓', badgeTone: 'sage' },
          { id: 't2', label: 'bundle validate', sublabel: 'Schema & YAML', shape: 'hexagon', tone: 'sky', x: 425, y: 320, w: 140, h: 30, badge: 'PASS ✓', badgeTone: 'sage' },
          { id: 'mg', label: 'Merge to main', sublabel: 'Ready for Staging', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 142, h: 34 },
        ],
        edges: [
          { id: 'e1', from: 'pr', to: 't1', color: 'blue', packets: 2 },
          { id: 'e2', from: 'pr', to: 't2', color: 'blue', packets: 2 },
          { id: 'e3', from: 't1', to: 'mg', color: 'green', packets: 2 },
          { id: 'e4', from: 't2', to: 'mg', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'CI test & validation fan-out' },
          { color: 'green', label: 'Approved merge gate' },
        ],
      },
    },
    {
      id: 'dev-staging-prod-promotion',
      shortTitle: 'Dev → Staging → Prod',
      headline: 'Promote identically via Service Principal into isolated Unity Catalogs',
      paragraphs: [
        'When a PR merges to `main`, CI deploys to **Staging** (`commerce_staging`) and runs an integration smoke test. Once green, tagging a release deploys the **exact same immutable artifact** to **Prod** (`commerce_prod`) owned by a non-human **Service Principal** (`sp_prod_deploy`).',
      ],
      keyInsight: 'Production jobs should ALWAYS run as a Service Principal—never under an individual employee’s user account (which breaks the day they leave!).',
      whatChanged: [
        'Promoted identical Git commit through Dev → Staging → Prod targets',
        'Executed Prod jobs exclusively via Service Principal identity',
      ],
      kpis: [
        { label: 'DEV CATALOG', value: 'commerce_dev', tone: 'default' },
        { label: 'STAGING TEST', value: 'Smoke passed', tone: 'good' },
        { label: 'PROD OWNER', value: 'Service Prin.', tone: 'good', note: 'Never a human!' },
        { label: 'ROLLBACK', value: 'git revert', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'dev', label: 'Dev Workspace', sublabel: 'commerce_dev', shape: 'cylinder', tone: 'sky', x: 145, y: 245, w: 138, h: 34 },
          { id: 'stg', label: 'Staging', sublabel: 'Integration tests', shape: 'cylinder', tone: 'amber', x: 425, y: 245, w: 142, h: 34, badge: 'SMOKE TEST ✓', badgeTone: 'sage' },
          { id: 'prd', label: 'Prod Workspace', sublabel: 'sp_prod_deploy', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 152, h: 38, badge: 'MODE: PROD', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'dev', to: 'stg', color: 'blue', label: 'PR merge', packets: 2 },
          { id: 'e2', from: 'stg', to: 'prd', color: 'green', label: 'Release tag', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Automated staging deploy' },
          { color: 'green', label: 'Promoted production release' },
        ],
      },
    },
    {
      id: 'dabs-exam-checklist',
      shortTitle: 'DataOps checklist',
      headline: 'Zero-secret auth, presets, and lockable production deployments',
      paragraphs: [
        'Use **GitHub OIDC federation** (short-lived tokens, zero hardcoded PAT tokens in secrets), set `mode: production` so DABs blocks unapproved UI edits and verifies permissions, and version your Python wheel libraries inside the bundle’s `artifacts:` block.',
      ],
      examTip: 'Classic Databricks Pro exam topic: always store auth tokens via OIDC / Secrets scopes, run production jobs with a **Service Principal**, and promote across separate Unity Catalogs (`dev`/`staging`/`prod`) rather than duplicating hardcoded paths in notebooks.',
      kpis: [
        { label: 'AUTH METHOD', value: 'OIDC / SP', tone: 'good', note: 'No static PATs' },
        { label: 'PROD LOCK', value: 'Read-only UI', tone: 'good', note: 'No ClickOps' },
        { label: 'ARTIFACTS', value: 'Python Wheels', tone: 'default' },
        { label: 'AUDIT TRAIL', value: '100% Git', tone: 'good' },
      ],
      diagram: {
        nodes: [
          { id: 'oidc', label: 'OIDC Token', sublabel: 'Zero static PAT', shape: 'diamond', tone: 'lavender', x: 165, y: 245, w: 138, h: 32 },
          { id: 'whl', label: 'Python .whl', sublabel: 'Versioned lib', shape: 'block', tone: 'sky', x: 455, y: 170, w: 138, h: 28 },
          { id: 'yml', label: 'databricks.yml', sublabel: 'mode: production', shape: 'block', tone: 'sage', x: 455, y: 315, w: 145, h: 28 },
          { id: 'ok', label: 'Governed Prod', sublabel: 'Locked & audited', shape: 'cylinder', tone: 'sage', x: 755, y: 245, w: 145, h: 36, badge: 'ZERO DRIFT', badgeTone: 'sage' },
        ],
        edges: [
          { id: 'e1', from: 'oidc', to: 'whl', color: 'purple', packets: 1 },
          { id: 'e2', from: 'oidc', to: 'yml', color: 'purple', packets: 1 },
          { id: 'e3', from: 'whl', to: 'ok', color: 'green', packets: 2 },
          { id: 'e4', from: 'yml', to: 'ok', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'purple', label: 'Short-lived OIDC identity' },
          { color: 'green', label: 'Audited production deployment' },
        ],
      },
    },
  ],
};
