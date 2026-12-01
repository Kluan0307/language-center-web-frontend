export const workPaths:Record<string,string>={leads:'/leads',support:'/support-requests',enrollment:'/enrollment',online:'/online-payments',tuition:'/tuition',documents:'/documents',grades:'/grades',attendance:'/attendance','internal-support':'/help'};
export type WorkScope={branchId?:number;allAssigned?:boolean};
export function workHref(key:string,scope:WorkScope){const path=workPaths[key];if(!path)return undefined;const p=new URLSearchParams({workQueue:key});if(scope.allAssigned)p.set('allAssigned','true');else if(scope.branchId)p.set('branchId',String(scope.branchId));return path+'?'+p;}
export interface WorkTask {type:string;resourceId:string;branchId:number|null;classId:number|null;label:string;state:string}
export function taskHref(t:WorkTask){
 if(!/^[1-9]\d*$/.test(t.resourceId)&&!(t.type==='ORDER'&&/^[0-9a-f-]{36}$/i.test(t.resourceId)))return undefined;
 const p=new URLSearchParams();if(t.branchId)p.set('branchId',String(t.branchId));
 let path:string;
 switch(t.type){
 case 'LEAD':path='/leads';p.set('leadId',t.resourceId);break;
 case 'SUPPORT':path='/support-requests';p.set('requestId',t.resourceId);break;
 case 'PLACEMENT':path='/enrollment';if(t.classId)p.set('classId',String(t.classId));p.set('exceptionId',t.resourceId);break;
 case 'BILLING':path='/tuition';p.set('enrollmentId',t.resourceId);break;
 case 'ORDER':path='/online-payments';p.set('orderId',t.resourceId);break;
 case 'TUITION':path='/tuition';p.set('tuitionId',t.resourceId);break;
 case 'DOCUMENT':path='/documents';p.set('documentId',t.resourceId);break;
 case 'GRADE':path='/grades';p.set('classId',t.resourceId);p.set('view','schemes');if(t.state==='SUBMITTED')p.set('gradingTab','results');break;
 case 'SESSION':path='/attendance';p.set('sessionId',t.resourceId);break;
 case 'INTERNAL':path='/help';p.set('ticketId',t.resourceId);break;
 default:return undefined;
 }return path+'?'+p;
}
