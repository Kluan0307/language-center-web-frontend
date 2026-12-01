import {reportScopeError} from '../../utils/reportNavigation';
import {effectiveBranch} from '../../utils/managementScope';
import {displayDate} from '../../utils/display';
import {useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {Button,Card,Collapse,Result,Switch,Tabs,Typography} from 'antd';
import {ManagementLayout,Filters} from '../../components/Layout/ManagementLayout';
import {BranchFilter,LoadError} from '../../components/Common/Academic';
import {useAuth} from '../../hooks/useAuth';
import {useBranches} from '../../hooks/useBranches';
import {useRemoteResource} from '../../hooks/useRemoteResource';
import {loadOperationalReport} from '../../services/reportService';
import {branchLabel,businessDate} from '../../utils/academic';
import {dateOr} from '../../utils/scheduleView';
import {positiveId} from '../../utils/admissions';
import {monthStart} from '../../utils/reports';
import AcademicPanel from './AcademicPanel';
import RevenuePanel from './RevenuePanel';
import EvaluationPanel from './EvaluationPanel';
import DebtPanel from './DebtPanel';
import BranchPanel from './BranchPanel';
import PeriodPanel from './PeriodPanel';
export default function Reports(){const {user}=useAuth();const [params,setParams]=useSearchParams();const issue=reportScopeError(user,params);return issue?<ManagementLayout title="Báo cáo" description="Kiểm tra phạm vi trước khi tải dữ liệu."><Result status="warning" title="Chưa thể mở phạm vi báo cáo" subTitle={issue} extra={<Button type="primary" onClick={()=>setParams(old=>{const n=new URLSearchParams(old);n.delete('branchId');n.delete('allAssigned');return n;})}>Về phạm vi đang làm việc</Button>}/></ManagementLayout>:<ReportWorkspace/>;}
function ReportWorkspace(){
 const {user}=useAuth();const branches=useBranches();const [params,setParams]=useSearchParams();
 const activeTab=['academic','finance','debt','admissions','training','branches','evaluation'].includes(params.get('tab')??'')?params.get('tab')!:'academic';
 const allAssigned=user?.role==='ADMIN'&&params.get('allAssigned')==='true';
 const patch=(values:Record<string,string|undefined>)=>setParams(p=>{const n=new URLSearchParams(p);for(const[k,v]of Object.entries(values)){if(v===undefined)n.delete(k);else n.set(k,v);}return n;});
 const setAllAssigned=(value:boolean)=>patch({allAssigned:value?'true':undefined,branchId:undefined});
 const branchId=effectiveBranch(user,positiveId(params.get('branchId')))??(user?.role==='SUPER_ADMIN'?undefined:user?.branchId??undefined);
 const scope=allAssigned?'Tất cả chi nhánh được phân công':branchId?branchLabel(branches.data,branchId):'Toàn hệ thống';
 const from=params.get('from')===''?undefined:dateOr(params.get('from'),monthStart(businessDate()));const to=params.get('to')===''?undefined:dateOr(params.get('to'),businessDate());
 const [revision,setRevision]=useState(0);
 const report=useRemoteResource(loadOperationalReport,{enabled:activeTab==='academic',revision,branchId:allAssigned?undefined:branchId,groupByBranch:user?.role==='SUPER_ADMIN'||allAssigned,allAssigned});
 return <ManagementLayout title="Báo cáo" description="Đối chiếu hoạt động, tiền thu và công nợ theo đúng phạm vi được phân quyền."
 scopeLabel={scope} actions={<Button onClick={()=>{report.reload();setRevision(v=>v+1);}}>Tải lại báo cáo</Button>}>
  <Collapse ghost size="small" style={{marginBottom:16}} items={[{key:'guide',label:'Cách đọc báo cáo',children:<Typography.Paragraph style={{margin:0}}>Vận hành và công nợ là hiện trạng. Thu tiền, tuyển sinh và đào tạo có kỳ và so sánh riêng. Đánh giá lớp dùng để xem chi tiết từng lớp.</Typography.Paragraph>}]}/>
  <Card><Filters><BranchFilter branches={branches.data} loading={branches.loading} value={branchId} onChange={id=>patch({branchId:id?String(id):undefined,allAssigned:undefined})}/>
   {user?.role==='ADMIN'&&<Switch checked={allAssigned} onChange={setAllAssigned} checkedChildren="Tất cả chi nhánh được giao" unCheckedChildren="Chi nhánh đang làm việc"/>}
   <Typography.Text strong>{scope}</Typography.Text></Filters>
   <LoadError error={branches.error} reload={branches.reload}/>{activeTab==='academic'&&report.loadedAt&&<Typography.Text type="secondary">Tải dữ liệu vận hành lúc {displayDate(report.loadedAt)}</Typography.Text>}
   <Tabs destroyOnHidden activeKey={activeTab} onChange={tab=>patch({tab})} items={[
    {key:'academic',label:'Vận hành hiện tại',children:<><LoadError error={report.error} reload={report.reload}/>{report.loading?<Typography.Text>Đang tải số liệu vận hành…</Typography.Text>:report.data&&<AcademicPanel report={report.data} scope={scope} workScope={{branchId:allAssigned?undefined:branchId,allAssigned}}/>}</>},
    {key:'finance',label:'Thu tiền & tài chính',children:<RevenuePanel allAssigned={allAssigned} branchId={allAssigned?undefined:branchId} branches={branches.data} scope={scope} from={from} to={to} onRange={(a,b)=>patch({from:a??'',to:b??''})} revision={revision}/>},
    {key:'debt',label:'Công nợ',children:<DebtPanel branches={branches.data} branchId={allAssigned?undefined:branchId} allAssigned={allAssigned} scope={scope} revision={revision}/>},
    {key:'admissions',label:'Tuyển sinh',children:<PeriodPanel key={'admissions'+scope} kind="admissions" branchId={allAssigned?undefined:branchId} allAssigned={allAssigned} scope={scope} revision={revision}/>},
    {key:'training',label:'Đào tạo',children:<PeriodPanel key={'training'+scope} kind="training" branchId={allAssigned?undefined:branchId} allAssigned={allAssigned} scope={scope} revision={revision}/>},
    {key:'branches',label:'So sánh chi nhánh',children:<BranchPanel key={scope} branchId={allAssigned?undefined:branchId} allAssigned={allAssigned} scope={scope} revision={revision}/>},
    {key:'evaluation',label:'Đánh giá lớp',children:<><Typography.Paragraph type="secondary">Đánh giá lớp theo chi nhánh được chọn; khi xem tổng hợp dùng chi nhánh đang làm việc.</Typography.Paragraph><EvaluationPanel key={String(branchId)} branchId={branchId}/></>},
   ]}/>
  </Card>
 </ManagementLayout>;
}
