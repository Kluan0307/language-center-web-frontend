import type {LeadState,StudyState} from '../types/admissions';
export type EnrollmentIntent='reserve'|'resume'|'reschedule'|'drop'|'transfer';
export const enrollmentIntents:Record<EnrollmentIntent,{label:string;status?:'RESERVED'|'STUDYING'|'DROPPED';impact:string}>={
 reserve:{label:'Bảo lưu',status:'RESERVED',impact:'Tạm dừng đăng ký tại lớp này và ghi ngày dự kiến trở lại. Học phí và phiếu thu được giữ nguyên.'},
 resume:{label:'Tiếp tục học',status:'STUDYING',impact:'Tiếp tục đăng ký tại lớp hiện tại sau khi kiểm tra đầu vào, sĩ số và lịch học. Không tạo khoản học phí mới.'},
 reschedule:{label:'Đổi ngày dự kiến trở lại',status:'RESERVED',impact:'Chỉ cập nhật ngày dự kiến trở lại. Đăng ký vẫn bảo lưu; học phí không thay đổi.'},
 drop:{label:'Ngừng học lớp này',status:'DROPPED',impact:'Kết thúc việc theo học tại lớp này. Không tự ngừng các lớp khác, hoàn tiền hoặc hủy học phí.'},
 transfer:{label:'Chuyển lớp',impact:'Chuyển sang lớp cùng khóa và cùng chi nhánh. Giữ đăng ký tính phí gốc, không tạo học phí lần hai.'}
};
export function allowedEnrollmentIntents(state:StudyState):EnrollmentIntent[]{return state==='STUDYING'?['reserve','transfer','drop']:state==='RESERVED'?['resume','reschedule','transfer','drop']:[];}
export function leadNextStep(state:LeadState,pending:boolean,hasStudent:boolean){
 if(pending)return {key:'recover',title:'Kiểm tra lần tiếp nhận đang chờ',description:'Xác minh kết quả trước khi tiếp nhận lại để tránh tạo trùng hồ sơ hoặc đăng ký.'};
 if(state==='CONVERTED')return {key:hasStudent?'profile':'none',title:'Đã tiếp nhận',description:'Theo dõi đăng ký lớp và học phí từ hồ sơ học viên; không tiếp nhận lại khách hàng này.'};
 if(state==='NEW')return {key:'care',title:'Bắt đầu tư vấn',description:'Ghi nhận lần liên hệ và nhu cầu học. Khi khách hàng sẵn sàng, tiếp tục kiểm tra hồ sơ và đăng ký lớp.'};
 if(state==='CONTACTED'||state==='CONSULTING')return {key:'intake',title:'Kiểm tra hồ sơ và đăng ký lớp',description:'Lớp mong muốn được giữ sẵn. Hệ thống kiểm tra đầu vào, sĩ số và lịch trước khi xác nhận; chưa thu tiền ở bước này.'};
 return {key:'care',title:'Theo dõi lại khi có nhu cầu',description:'Cập nhật kết quả tư vấn trước khi tiếp nhận. Lịch sử chăm sóc trước đó vẫn được giữ.'};
}
