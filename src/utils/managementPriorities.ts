import type {Role} from '../types/auth';
import {workHref,type WorkScope} from './managementWork';
export function managementPriorities(role?:Role){
 const manager=role==='SUPER_ADMIN'||role==='ADMIN';if(!manager&&role!=='STAFF')return [];
 return [
 ...(manager?[{title:'Duyệt và xác nhận',items:[{key:'grades',label:'Bảng điểm chờ duyệt',action:'Kiểm tra bảng điểm'},{key:'documents',label:'Tài liệu cần xử lý',action:'Kiểm tra tài liệu'}]}]:[]),
 {title:'Vận hành và hỗ trợ',items:[{key:'enrollment',label:manager?'Ngoại lệ đầu vào / đồng bộ học phí':'Đăng ký chờ đồng bộ học phí',action:'Mở đăng ký cần xử lý'},{key:'leads',label:'Khách hàng cần tiếp nhận',action:'Tiếp nhận khách hàng'},{key:'support',label:'Hỗ trợ chờ trung tâm phản hồi',action:'Mở yêu cầu chờ phản hồi'},...(manager?[{key:'attendance',label:'Buổi cần điểm danh',action:'Kiểm tra buổi học'},{key:'internal-support',label:'Hỗ trợ nội bộ chờ xử lý',action:'Mở hỗ trợ nội bộ'}]:[])]},
 {title:'Tài chính cần theo dõi',items:[{key:'tuition',label:'Khoản học phí quá hạn',action:'Xem khoản quá hạn'},{key:'online',label:'Giao dịch cần kiểm tra',action:manager?'Đối soát giao dịch':'Xem giao dịch cần kiểm tra'}]}
 ];
}
export function taskInstruction(type:string,state:string,role?:Role){
 if(type==='GRADE')return state==='SUBMITTED'?'Kiểm tra bảng điểm đã gửi trước khi quyết định duyệt.':'Bổ sung theo yêu cầu và gửi lại quản lý.';
 if(type==='DOCUMENT')return state==='REJECTED'?'Xem lý do trả lại và bổ sung tài liệu.':'Kiểm tra nội dung trước khi duyệt hoặc trả lại.';
 if(type==='PLACEMENT')return 'Đối chiếu đầu vào, lý do và lớp đề nghị trước khi quyết định.';
 if(type==='BILLING')return 'Kiểm tra đồng bộ khoản học phí; không ghi danh lại.';
 if(type==='ORDER')return role==='STAFF'?'Kiểm tra và báo quản lý; nhân viên không tự đối soát giao dịch.':'Đối chiếu bằng chứng thanh toán; không tự đánh dấu đã thu tiền.';
 if(type==='SESSION')return 'Mở đúng buổi thực tế để kiểm tra hoặc ghi nhận điểm danh.';
 if(type==='TUITION')return 'Kiểm tra số dư mới nhất trước khi liên hệ hoặc thu tiền.';
 return 'Mở hồ sơ liên quan, kiểm tra thông tin mới nhất rồi xử lý.';
}
// Only use destination lists supporting the requested scope. Others use an exact work queue.
export function reportDestination(key:string,scope:WorkScope){
 if(key==='overdue')return workHref('tuition',scope);if(key==='review')return workHref('online',scope);
 const paths:Record<string,string>={students:'/students',classes:'/classes',leads:'/leads',payments:'/payments',tuition:'/tuition'};if(!paths[key]||scope.allAssigned&&!['leads','tuition'].includes(key))return undefined;
 const p=new URLSearchParams();if(scope.allAssigned)p.set('allAssigned','true');else if(scope.branchId)p.set('branchId',String(scope.branchId));return paths[key]+(p.size?'?'+p:'');
}
