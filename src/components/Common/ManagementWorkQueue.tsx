import {taskInstruction} from '../../utils/managementPriorities';
import {useEffect,useState} from 'react';
import {Alert,Button,Card,Space,Table,Tag,Typography} from 'antd';
import {useSearchParams} from 'react-router-dom';
import {useRemoteResource} from '../../hooks/useRemoteResource';
import {managementWorkService} from '../../services/managementWorkService';
import {taskHref,workPaths,type WorkTask} from '../../utils/managementWork';
import {positiveId} from '../../utils/admissions';
import {useAuth} from '../../hooks/useAuth';
import {ContextLink} from './ContextLink';
import {LoadError} from './Academic';
const labels:Record<string,string>={leads:'Khách hàng mới',support:'Hỗ trợ chờ phản hồi',enrollment:'Đăng ký cần xử lý',online:'Giao dịch cần kiểm tra',tuition:'Học phí quá hạn',documents:'Tài liệu chờ duyệt',grades:'Bảng điểm cần xử lý',attendance:'Buổi chưa điểm danh','internal-support':'Hỗ trợ nội bộ'};
export default function ManagementWorkQueue(){
 const {user}=useAuth();const [params,setParams]=useSearchParams();const key=params.get('workQueue')??'';const [page,setPage]=useState(0);
 const allAssigned=params.get('allAssigned')==='true';const branchId=allAssigned?undefined:positiveId(params.get('branchId'));
 useEffect(()=>setPage(0),[key,branchId,allAssigned]);
 const data=useRemoteResource(managementWorkService.items,{key,page,size:20,branchId,allAssigned:allAssigned||undefined});
 return <Card title={labels[key]??'Hàng đợi công việc'} extra={<Space wrap><Button onClick={data.reload}>Tải lại hàng đợi</Button><Button onClick={()=>setParams(old=>{const p=new URLSearchParams(old);p.delete('workQueue');return p;})}>Về danh sách đầy đủ</Button></Space>}>
  <Alert type="info" showIcon title="Số công việc cần xử lý, không phải số thông báo chưa đọc" description="Đọc thông báo không hoàn tất công việc. Số lượng được tính lại khi trạng thái nghiệp vụ thay đổi." style={{marginBottom:16}}/>
  {user?.role==='STAFF'&&key==='online'&&<Typography.Paragraph>Nhân viên theo dõi và báo quản lý; đối soát giao dịch do quản lý thực hiện.</Typography.Paragraph>}
  <LoadError error={data.error} reload={data.reload}/>
  {!data.error&&<Table<WorkTask> rowKey={r=>r.type+':'+r.resourceId} loading={data.loading} dataSource={data.data?.content??[]} scroll={{x:650}} locale={{emptyText:'Không có công việc cần xử lý trong phạm vi này'}} pagination={{current:page+1,pageSize:20,total:data.data?.totalElements,showSizeChanger:false,onChange:p=>setPage(p-1)}} columns={[
   {title:'Công việc',render:(_,r)=><><Typography.Text strong>{r.label}</Typography.Text><div><Typography.Text type="secondary">{taskInstruction(r.type,r.state,user?.role)}</Typography.Text></div></>},{title:'Mã',dataIndex:'resourceId'},{title:'Chi nhánh',dataIndex:'branchId',render:id=>id?'CN #'+id:'Hệ thống'},
   {title:'Nhóm',dataIndex:'type',render:t=><Tag>{({LEAD:'Tư vấn',SUPPORT:'Hỗ trợ',PLACEMENT:'Duyệt ngoại lệ',BILLING:'Đồng bộ học phí',ORDER:'Giao dịch',TUITION:'Công nợ',DOCUMENT:'Duyệt tài liệu',GRADE:'Bảng điểm',SESSION:'Điểm danh',INTERNAL:'Hỗ trợ nội bộ'} as Record<string,string>)[t]??'Công việc'}</Tag>},
   {title:'Thao tác',render:(_,r)=>{const to=taskHref(r);return to?<ContextLink to={to}>Mở xử lý</ContextLink>:null;}},
  ]}/>}
 </Card>;
}
export function isWorkQueue(key:string|null){return key!==null&&Object.hasOwn(workPaths,key);}
