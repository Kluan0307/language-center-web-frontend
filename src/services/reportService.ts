import {api} from '../api/axiosInstance';
import type {AcademicReport,RevenueReport,RevenueQuery} from '../types/reports';
export const reportService={
 async academic(params:{branchId?:number;groupByBranch?:boolean;allAssigned?:boolean},signal?:AbortSignal){return(await api.get<AcademicReport>('/academic/stats/overview',{params,signal})).data;},
 async revenue(params:RevenueQuery,signal?:AbortSignal){return(await api.get<RevenueReport>('/finance/stats/overview',{params,signal})).data;},
};

export async function loadOperationalReport(p:{enabled:boolean;revision:number;branchId?:number;groupByBranch?:boolean;allAssigned?:boolean},signal?:AbortSignal){if(!p.enabled)return undefined;return reportService.academic({branchId:p.branchId,groupByBranch:p.groupByBranch,allAssigned:p.allAssigned},signal);}
