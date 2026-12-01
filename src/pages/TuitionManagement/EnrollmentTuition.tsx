import ReceiptFollowUp from '../../components/Common/Finance/ReceiptFollowUp';
import {useState} from 'react';
import {Alert,App,Button,Card,Descriptions,Drawer,Result,Space,Typography} from 'antd';
import {ManagementLayout} from '../../components/Layout/ManagementLayout';
import {ContextLink} from '../../components/Common/ContextLink';
import {LoadError} from '../../components/Common/Academic';
import {PendingPaymentBanner,ReceiptDetails,TuitionTag} from '../../components/Common/Finance';
import FinanceOperationFlow,{PendingFinanceBanner} from '../../components/Common/Finance/FinanceOperationFlow';
import {usePendingPayment} from '../../hooks/usePendingPayment';
import {usePendingFinance} from '../../hooks/usePendingFinance';
import {useRemoteResource} from '../../hooks/useRemoteResource';
import {enrollmentBill} from '../../services/enrollmentBillingService';
import {enrollmentService} from '../../services/admissionsService';
import {useBranches} from '../../hooks/useBranches';
import {branchLabel,money} from '../../utils/academic';
import {displayDate} from '../../utils/display';
import {canCollect} from '../../utils/finance';
import {getErrorMessage} from '../../utils/apiErrors';
import PaymentFlow from '../PaymentManagement/PaymentFlow';
import type {PaymentDto} from '../../types/finance';

export default function EnrollmentTuition({id}:{id:number}){
  const bill=useRemoteResource(enrollmentBill,{id}),branches=useBranches(),{message}=App.useApp();
  const [collect,setCollect]=useState(false),[receipt,setReceipt]=useState<PaymentDto|null>(null),[syncing,setSyncing]=useState(false),[error,setError]=useState<string>();
  const data=bill.data,t=data?.tuition,e=data?.enrollment;
  const pending=usePendingPayment(),financial=usePendingFinance();const [resumeFinance,setResumeFinance]=useState(false);
  async function sync(){if(syncing)return;setSyncing(true);setError(undefined);try{await enrollmentService.retry(id);bill.reload();}catch(cause){setError(getErrorMessage(cause));}finally{setSyncing(false);}}
  function paid(saved:PaymentDto){setCollect(false);setReceipt(saved);bill.reload();message.success('Đã ghi nhận phiếu thu. Đang cập nhật công nợ.');}
  return <ManagementLayout title="Học phí của đăng ký" description="Kiểm tra đúng học viên, lớp và khoản phải thu trước khi ghi nhận thanh toán." scopeLabel={e?branchLabel(branches.data,e.branchId):undefined} actions={<Button onClick={bill.reload} loading={bill.loading}>Kiểm tra lại học phí</Button>}>
    <PendingPaymentBanner onResume={()=>setCollect(true)}/><PendingFinanceBanner onResume={()=>setResumeFinance(true)}/>
    <LoadError error={bill.error} reload={bill.reload}/>{error&&<Alert type="error" showIcon title={error} style={{marginBottom:16}}/>}
    {bill.loading&&<Card loading/>}
    {data&&<Space orientation="vertical" size={16} style={{width:'100%'}}>
      <Card title={data.enrollment.studentName}><Descriptions size="small" column={{xs:1,sm:2}} items={[
        {key:'class',label:'Lớp đăng ký',children:data.enrollment.classCode+' · '+data.enrollment.className},
        {key:'course',label:'Khóa học',children:data.billing.courseName},
        {key:'branch',label:'Chi nhánh',children:branchLabel(branches.data,data.enrollment.branchId)},
        {key:'due',label:'Hạn đóng',children:displayDate(t?.dueDate??data.billing.dueDate,false)},
      ]}/>{data.billing.enrollmentId!==data.enrollment.id&&<Alert type="info" showIcon title="Đăng ký chuyển lớp dùng chung khoản học phí gốc" description={'Khoản thu được đối chiếu với lớp '+data.billing.className+'. Không tạo thêm học phí chỉ vì chuyển lớp.'}/>}</Card>
      {data.state==='READY'&&t?<Card title="Khoản học phí cần xử lý"><Space orientation="vertical" size={16} style={{width:'100%'}}><TuitionTag tuition={t}/><Descriptions bordered column={{xs:1,sm:3}} items={[
        {key:'amount',label:'Phải thu',children:money(t.amount)}, {key:'paid',label:'Đã đóng còn hiệu lực',children:money(t.paidAmount)}, {key:'balance',label:'Còn phải đóng',children:<Typography.Text strong>{money(t.balance)}</Typography.Text>},
      ]}/>{canCollect(t)?<Button type="primary" size="large" disabled={!!pending.draft||!!pending.error||!!financial.draft||!!financial.error} onClick={()=>setCollect(true)}>Thu học phí</Button>:<Alert showIcon type={t.status==='CANCELLED'?'warning':'info'} title={t.status==='CANCELLED'?'Khoản học phí đã hủy':t.balance<=0?'Khoản học phí không còn số tiền phải thu':'Khoản này chưa đủ điều kiện thu trực tiếp'} description="Bạn có thể tra cứu phiếu thu và lịch sử xử lý bên dưới."/>}
      <Space wrap><ContextLink to={'/payments?tuitionId='+t.id+'&studentId='+t.studentId+'&branchId='+t.branchId}>Xem phiếu thu</ContextLink><ContextLink to={'/tuition?tuitionId='+t.id+'&studentId='+t.studentId+'&branchId='+t.branchId}>Chi tiết và lịch sử học phí</ContextLink></Space></Space></Card>
      :<Card><Result status="info" title={data.state==='PENDING'?'Đã ghi danh, đang chờ đồng bộ học phí':'Chưa xác minh được khoản học phí của đăng ký'} subTitle="Không cần ghi danh lại và không tự chọn khoản thu khác của học viên." extra={<Space wrap><Button type="primary" onClick={bill.reload}>Kiểm tra lại</Button>{data.enrollment.tuitionDelivery!=='CREATED'&&<Button loading={syncing} onClick={()=>void sync()}>Đồng bộ học phí</Button>}</Space>}/></Card>}
      <Space wrap><ContextLink to={'/enrollment?enrollmentId='+id+'&studentId='+data.enrollment.studentId+'&branchId='+data.enrollment.branchId}>Xem đăng ký</ContextLink><ContextLink to={'/students?studentId='+data.enrollment.studentId+'&branchId='+data.enrollment.branchId}>Hồ sơ học viên</ContextLink><ContextLink to={'/tuition?studentId='+data.enrollment.studentId+'&branchId='+data.enrollment.branchId}>Toàn bộ học phí của học viên</ContextLink></Space>
    </Space>}
    {collect&&<PaymentFlow tuitionId={t?.id??null} onClose={()=>{setCollect(false);bill.reload();}} onSaved={paid}/>}
    {resumeFinance&&<FinanceOperationFlow onClose={()=>setResumeFinance(false)} onSaved={()=>{setResumeFinance(false);bill.reload();}}/>}
    <Drawer open={!!receipt} title="Phiếu thu đã ghi nhận" size={680} onClose={()=>setReceipt(null)}>{receipt&&<><ReceiptDetails receipt={receipt}/><ReceiptFollowUp receipt={receipt}/><Space wrap style={{marginTop:16}}><Button type="primary" onClick={()=>setReceipt(null)}>Xem số dư đã cập nhật</Button><ContextLink to={'/payments?paymentId='+receipt.id+'&branchId='+receipt.branchId}>Mở chi tiết phiếu thu</ContextLink></Space></>}</Drawer>
  </ManagementLayout>;
}
