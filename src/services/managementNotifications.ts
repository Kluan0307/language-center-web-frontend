import {api} from '../api/axiosInstance';
import type {WorkScope} from '../utils/managementWork';
export interface ManagementNotification {id:string;kind:string;resourceId:string;branchId:number|null;title:string;createdAt:string;readAt:string|null;actionable:boolean}
export interface ManagementInbox {content:ManagementNotification[];totalElements:number;unread:number;page:number;size:number;observedAt:string}
export const managementNotifications={
 async list(params:WorkScope&{page?:number;size?:number;unreadOnly?:boolean;actionableOnly?:boolean},signal?:AbortSignal){return(await api.get<ManagementInbox>('/academic/management/notifications',{params,signal})).data;},
 async read(id:string,scope:WorkScope){await api.put('/academic/management/notifications/'+encodeURIComponent(id)+'/read',undefined,{params:scope});},
 async readAll(scope:WorkScope,observedAt:string){await api.put('/academic/management/notifications/read-all',{observedAt},{params:scope});},
};
