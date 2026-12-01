import {Alert,Button,Descriptions,Space,Typography} from 'antd';
import {ContextLink} from '../../components/Common/ContextLink';
import {LoadError} from '../../components/Common/Academic';
import {useRemoteResource} from '../../hooks/useRemoteResource';
import {tuitionService} from '../../services/financeService';
import {registrationHref} from '../../utils/admissionJourney';
import {money} from '../../utils/academic';
import {displayDate} from '../../utils/display';
import type {StudentDto,StudentRegistration} from '../../types/admissions';
export default function StudentOverview({student:s,enrollments,onStatus,onFinance}:{student:StudentDto;enrollments:StudentRegistration[];onStatus:()=>void;onFinance:()=>void}){
 const active=enrollments.filter(e=>e.studyStatus==='STUDYING'),reserved=enrollments.filter(e=>e.studyStatus==='RESERVED');
 const finance=useRemoteResource(tuitionService.studentSummary,{studentId:s.id,branchId:s.branchId});
 const registration=(id?:number)=>'/enrollment?'+new URLSearchParams({studentId:String(s.id),branchId:String(s.branchId),...(id?{enrollmentId:String(id)}:{})});
 const title=s.status!=='STUDYING'?'Kiểm tra tình trạng hồ sơ':active.length?'Theo dõi lớp đang học':reserved.length?'Có đăng ký đang bảo lưu':'Học viên chưa có lớp đang học';
 return <Space orientation="vertical" size={16} style={{width:'100%'}}>
  <div><Alert type="info" showIcon title={title} description={s.status!=='STUDYING'?'Muốn đăng ký hoặc tiếp tục học, cần đưa hồ sơ về trạng thái Đang học. Việc này không tự đổi các đăng ký lớp.':active.length?'Mở đăng ký để theo dõi lớp, bảo lưu, chuyển lớp hoặc kiểm tra học phí.':reserved.length?'Mở đăng ký bảo lưu để chọn tiếp tục học hoặc đổi ngày dự kiến trở lại.':'Có thể bổ sung đánh giá đầu vào và đăng ký lớp phù hợp.'}/><Space wrap style={{marginTop:12}}>{s.status!=='STUDYING'?<Button onClick={onStatus}>Cập nhật tình trạng hồ sơ</Button>:active.length||reserved.length?<ContextLink to={registration((active[0]??reserved[0]).id)}><Button type="primary">{active.length?'Xem đăng ký đang học':'Quản lý bảo lưu'}</Button></ContextLink>:<ContextLink to={registrationHref(s.id,undefined,s.branchId)}><Button type="primary">Đăng ký lớp</Button></ContextLink>}</Space></div>
  <Descriptions bordered column={{xs:1,sm:2}} items={[
   {key:'contact',label:'Liên hệ',children:s.phone+(s.email?' · '+s.email:'')},
   {key:'classes',label:'Lớp đang học',children:active.length?active.map(e=><div key={e.id}><ContextLink to={registration(e.id)}>{e.classCode+' · '+e.className}</ContextLink></div>):'Chưa có lớp đang học'},
   {key:'reserved',label:'Đăng ký bảo lưu',children:reserved.length?reserved.map(e=><div key={e.id}><ContextLink to={registration(e.id)}>{e.classCode+' · '+e.className}</ContextLink></div>):'Không có'},
   {key:'debt',label:'Còn phải đóng',children:finance.loading?'Đang tải…':finance.error||!finance.data?.complete||finance.data.outstanding===null?'Chưa xác định':money(finance.data.outstanding)},
   {key:'overdue',label:'Khoản quá hạn',children:finance.loading?'Đang tải…':finance.error?'Chưa xác định':finance.data?.overdueBills??'Chưa xác định'},
   {key:'credit',label:'Tiền đóng vượt',children:finance.loading?'Đang tải…':finance.error||!finance.data?.complete||finance.data.credit===null?'Chưa xác định':money(finance.data.credit)}
  ]}/>
  <LoadError error={finance.error} reload={finance.reload}/>{finance.data&&!finance.data.complete&&<Alert type="warning" showIcon title="Cần kiểm tra đơn vị tiền của học phí" description="Chưa cộng tổng công nợ khi có khoản không cùng đơn vị VND."/>}
  {finance.data&&<Typography.Text type="secondary">Tổng của {finance.data.activeBills} khoản học phí chưa hủy trong chi nhánh · cập nhật {displayDate(finance.data.observedAt)}.</Typography.Text>}
  <Space wrap><Button onClick={onFinance}>Xem học phí và phiếu thu</Button>{s.status==='STUDYING'&&(active.length>0||reserved.length>0)&&<ContextLink to={registrationHref(s.id,undefined,s.branchId)}><Button>Đăng ký thêm lớp</Button></ContextLink>}<ContextLink to={'/students?'+new URLSearchParams({studentId:String(s.id),branchId:String(s.branchId),studentTab:'assessment'})}>Đánh giá đầu vào</ContextLink></Space>
 </Space>;
}
