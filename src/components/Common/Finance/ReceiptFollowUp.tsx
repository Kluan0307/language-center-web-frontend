import {Alert,Descriptions,Space} from 'antd';
import {ContextLink} from '../ContextLink';import {LoadError} from '../Academic';import {useRemoteResource} from '../../../hooks/useRemoteResource';
import {tuitionService} from '../../../services/financeService';import {money} from '../../../utils/academic';import type {PaymentDto} from '../../../types/finance';
export default function ReceiptFollowUp({receipt}:{receipt:PaymentDto}){
 const bill=useRemoteResource(tuitionService.detail,{id:receipt.tuitionId});const t=bill.data;const verified=t?.id===receipt.tuitionId&&t.branchId===receipt.branchId;
 return <Space orientation="vertical" size={12} style={{width:'100%',marginTop:16}}><LoadError error={bill.error} reload={bill.reload}/>
  {bill.loading?<span>Đang cập nhật số dư học phí…</span>:verified&&t?<><Alert type="success" showIcon title="Phiếu thu đã được ghi nhận" description="Số dư bên dưới là số liệu hiện tại của khoản học phí; có thể bao gồm các lần thu hoặc điều chỉnh khác."/><Descriptions size="small" column={1} items={[{key:'learner',label:'Học viên / lớp',children:(t.studentName??'#'+t.studentId)+' · '+(t.className??'#'+t.classId)},{key:'balance',label:'Còn phải đóng hiện tại',children:money(Math.max(0,t.balance))},{key:'credit',label:'Tiền đóng vượt',children:money(t.credit)}]}/><Space wrap><ContextLink to={'/tuition?tuitionId='+t.id+'&studentId='+t.studentId+'&branchId='+t.branchId}>Xem học phí và số dư</ContextLink><ContextLink to={'/students?studentId='+t.studentId+'&branchId='+t.branchId}>Về hồ sơ học viên</ContextLink></Space></>:!bill.error?<Alert type="warning" showIcon title="Chưa xác minh được số dư của khoản học phí"/>:null}
 </Space>;
}
