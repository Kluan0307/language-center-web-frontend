import {api} from '../api/axiosInstance';
import type {WorkScope,WorkTask} from '../utils/managementWork';
export interface WorkSummary {queues:{key:string;count:number}[];businessDate:string;observedAt:string}
export interface WorkItems {key:string;content:WorkTask[];totalElements:number;page:number;size:number}
const base='/academic/management';
export const managementWorkService={
 async summary(params:WorkScope,signal?:AbortSignal){return(await api.get<WorkSummary>(base+'/work-summary',{params,signal})).data;},
 async items(params:WorkScope&{key:string;page:number;size:number},signal?:AbortSignal){return(await api.get<WorkItems>(base+'/work-items',{params,signal})).data;},
};
