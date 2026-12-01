import {enrollmentService} from './admissionsService';
import {tuitionService} from './financeService';
import type {BillingSnapshot,EnrollmentDto} from '../types/admissions';
import type {TuitionDto} from '../types/finance';
export interface EnrollmentBill {
  enrollment:EnrollmentDto; billing:BillingSnapshot; tuition:TuitionDto|null;
  state:'READY'|'PENDING'|'REVIEW';
}
export async function enrollmentBill({id}:{id:number|null},signal?:AbortSignal):Promise<EnrollmentBill|null>{
  if(id===null)return null;
  const [enrollment,billing]=await Promise.all([enrollmentService.detail({id},signal),enrollmentService.billing({id},signal)]);
  if(!enrollment||!billing)throw Error('Chưa xác định được đăng ký. Hãy mở lại từ hồ sơ học viên.');
  const root=enrollment.billingEnrollmentId??enrollment.id;
  if(billing.enrollmentId!==root||billing.studentId!==enrollment.studentId||billing.branchId!==enrollment.branchId)
    throw Error('Thông tin đăng ký và học phí chưa khớp. Liên hệ quản lý để kiểm tra.');
  let match:TuitionDto|undefined;
  for(let page=0;page<100;page++){
    const list=await tuitionService.list({studentId:billing.studentId,classId:billing.classId,branchId:billing.branchId,page,size:100},signal);
    for(const item of list.content){
      if(item.enrollmentId!==root)continue;
      if(match&&match.id!==item.id)throw Error('Có nhiều khoản cùng tham chiếu đăng ký. Cần quản lý kiểm tra trước khi thu.');
      match=item;
    }
    if(page+1>=list.totalPages){
      if(!match)return {enrollment,billing,tuition:null,state:enrollment.tuitionDelivery==='CREATED'?'REVIEW':'PENDING'};
      const tuition=await tuitionService.detail({id:match.id},signal);
      if(!tuition||tuition.enrollmentId!==root||tuition.studentId!==billing.studentId||tuition.classId!==billing.classId||tuition.branchId!==billing.branchId)
        throw Error('Khoản học phí không khớp đăng ký đang xem. Vui lòng kiểm tra lại.');
      return {enrollment,billing,tuition,state:'READY'};
    }
  }
  throw Error('Chưa xác minh được khoản học phí trong danh sách. Vui lòng liên hệ quản lý.');
}
