import {positiveId} from './admissions';
import {safeReturn} from './contextNavigation';
export function registrationHref(studentId:number,classId?:number|null,branchId?:number|null){
  const params=new URLSearchParams({studentId:String(studentId),start:'1'});
  if(classId)params.set('classId',String(classId));if(branchId)params.set('branchId',String(branchId));
  return '/enrollment?'+params;
}
export function assessmentHref(studentId:number,classId?:number|null,branchId?:number|null){
  const params=new URLSearchParams({studentId:String(studentId),studentTab:'assessment',returnTo:registrationHref(studentId,classId,branchId)});
  if(branchId)params.set('branchId',String(branchId));return '/students?'+params;
}
export function registrationReturn(value:string|null,studentId:number){
  const safe=safeReturn(value);if(!safe)return null;
  const url=new URL(safe,'https://local.invalid');
  if(url.origin!=='https://local.invalid'||url.pathname!=='/enrollment'||positiveId(url.searchParams.get('studentId'))!==studentId)return null;
  return registrationHref(studentId,positiveId(url.searchParams.get('classId')),positiveId(url.searchParams.get('branchId')));
}
