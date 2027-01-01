import { FullLesson } from '../../types/schema';
import { m01OltpVsOlap } from './m01_oltp_vs_olap';
import { m01RowVsColumnar } from './m01_row_vs_columnar';
import { m01StarSchemaScd } from './m01_star_schema_scd';
import { m01WarehouseLakeLakehouse } from './m01_warehouse_lake_lakehouse';
import { m02ShuffleSkewAqe } from './m02_shuffle_skew_aqe';
import { m03DeltaLogAcid } from './m03_delta_log_acid';
import { m04AutoLoaderStreaming } from './m04_autoloader_streaming';
import { m05IncrementalMerge } from './m05_incremental_merge';
import { m05LakeflowDlt } from './m05_lakeflow_dlt';
import { m05MedallionArchitecture } from './m05_medallion_architecture';
import { m06ClusteringStrategies } from './m06_clustering_strategies';
import { m07ComputeSelection } from './m07_compute_selection';
import { m07DabsCicd } from './m07_dabs_cicd';
import { m07LakeflowJobs } from './m07_lakeflow_jobs';
import { m08UnityCatalog } from './m08_unity_catalog';
import { m09SparkUiPlans } from './m09_spark_ui_plans';
import { m09SystemTablesFinops } from './m09_system_tables_finops';

export const FULL_LESSONS_MAP: Record<string, FullLesson> = {
  'm01-l1': m01OltpVsOlap,
  'm01-l2': m01StarSchemaScd,
  'm01-l3': m01RowVsColumnar,
  'm01-l4': m01WarehouseLakeLakehouse,
  'm02-l3': m02ShuffleSkewAqe,
  'm03-l2': m03DeltaLogAcid,
  'm04-l2': m04AutoLoaderStreaming,
  'm05-l1': m05MedallionArchitecture,
  'm05-l2': m05IncrementalMerge,
  'm05-l3': m05LakeflowDlt,
  'm06-l2': m06ClusteringStrategies,
  'm07-l1': m07LakeflowJobs,
  'm07-l2': m07ComputeSelection,
  'm07-l3': m07DabsCicd,
  'm08-l1': m08UnityCatalog,
  'm09-l1': m09SparkUiPlans,
  'm09-l3': m09SystemTablesFinops,
};

export const FULL_LESSONS_LIST: FullLesson[] = Object.values(FULL_LESSONS_MAP);
