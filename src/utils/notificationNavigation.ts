import {taskHref} from './managementWork';
import type {ManagementNotification} from '../services/managementNotifications';
export const notificationKinds:Record<string,string>={LEAD_NEW:'Tư vấn',SUPPORT_WAITING:'Hỗ trợ học viên',PLACEMENT_REQUESTED:'Ngoại lệ đầu vào',PLACEMENT_DECIDED:'Kết quả ngoại lệ',BILLING_FAILED:'Đồng bộ học phí',PAYMENT_REVIEW:'Kiểm tra giao dịch',TUITION_OVERDUE:'Học phí quá hạn',DOCUMENT_PENDING:'Duyệt tài liệu',DOCUMENT_REVIEWED:'Kết quả duyệt tài liệu',GRADE_SUBMITTED:'Duyệt bảng điểm',GRADE_RETURNED:'Bảng điểm trả lại',SESSION_CHANGED:'Thay đổi lịch',ATTENDANCE_DUE:'Điểm danh',INTERNAL_WAITING:'Hỗ trợ nội bộ',INTERNAL_REPLY:'Phản hồi hỗ trợ'};
export function notificationHref(n:ManagementNotification,role?:string){
 const manager=role==='SUPER_ADMIN'||role==='ADMIN',ops=manager||role==='STAFF';
 const map:Record<string,string>={LEAD_NEW:'LEAD',SUPPORT_WAITING:'SUPPORT',PLACEMENT_REQUESTED:'PLACEMENT',PLACEMENT_DECIDED:'PLACEMENT',BILLING_FAILED:'BILLING',PAYMENT_REVIEW:'ORDER',TUITION_OVERDUE:'TUITION',DOCUMENT_PENDING:'DOCUMENT',DOCUMENT_REVIEWED:'DOCUMENT',GRADE_SUBMITTED:'GRADE',GRADE_RETURNED:'GRADE',ATTENDANCE_DUE:'SESSION',INTERNAL_WAITING:'INTERNAL',INTERNAL_REPLY:'INTERNAL'};
 if(['LEAD_NEW','SUPPORT_WAITING','PLACEMENT_DECIDED','BILLING_FAILED','PAYMENT_REVIEW','TUITION_OVERDUE'].includes(n.kind)&&!ops)return undefined;
 if(['PLACEMENT_REQUESTED','DOCUMENT_PENDING','GRADE_SUBMITTED','INTERNAL_WAITING'].includes(n.kind)&&!manager)return undefined;
 if(['GRADE_RETURNED'].includes(n.kind)&&role!=='TEACHER')return undefined;
 if(['DOCUMENT_REVIEWED','SESSION_CHANGED','ATTENDANCE_DUE'].includes(n.kind)&&!manager&&role!=='TEACHER')return undefined;
 if(n.kind==='SESSION_CHANGED'){
  if(!/^[1-9]\d*$/.test(n.resourceId))return undefined;
  return (role==='TEACHER'?'/my-schedule':'/schedule')+'?'+new URLSearchParams({sessionId:n.resourceId,...(n.branchId?{branchId:String(n.branchId)}:{})});
 }
 if(!map[n.kind]||!['SUPER_ADMIN','ADMIN','STAFF','TEACHER'].includes(role??''))return undefined;
 const to=taskHref({type:map[n.kind],resourceId:n.resourceId,branchId:n.branchId,classId:null,label:n.title,state:n.kind==='GRADE_SUBMITTED'?'SUBMITTED':''});
 return n.kind==='GRADE_SUBMITTED'&&to?to+'&gradingTab=results':to;
}
