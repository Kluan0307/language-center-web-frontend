import type {ClassSession} from '../types/session';
export type GradeView='schemes'|'grades'|'final'|'evaluation';
export function gradeView(requested:string|null,examId:number|null,hasBinding:boolean):GradeView{
  if(hasBinding){
    if(requested==='final')return 'final';
    if(examId&&(requested===null||requested==='grades'))return 'grades';
    return 'schemes';
  }
  if(requested&&['schemes','grades','final','evaluation'].includes(requested))return requested as GradeView;
  return examId?'grades':'schemes';
}
export function classHref(page:string,c:{id:number;branchId:number},date?:string){
  const params=new URLSearchParams({classId:String(c.id),branchId:String(c.branchId)});
  if(date)params.set('date',date);return page+'?'+params;
}
export function attendanceAction(session:Pick<ClassSession,'status'|'sessionDate'|'canAttend'>,today:string){
  if(session.status==='CANCELLED')return {enabled:false,label:'Buổi đã hủy',reason:'Buổi đã hủy không nhận điểm danh.'};
  if(session.sessionDate>today)return {enabled:false,label:'Chưa đến ngày học',reason:'Điểm danh mở từ ngày học; có thể xem chi tiết buổi.'};
  return {enabled:true,label:session.canAttend?(session.status==='COMPLETED'?'Sửa điểm danh':'Điểm danh'):'Xem điểm danh',reason:''};
}
