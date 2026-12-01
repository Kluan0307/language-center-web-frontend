import {managementPriorities} from '../../utils/managementPriorities';
import {useEffect} from 'react';
import {Alert,Button,Card,Skeleton,Statistic,Typography} from 'antd';
import {QueueGroups,QueueRow} from './Dashboard.styles';
import {ContextLink} from '../../components/Common/ContextLink';
import {useManagementWork} from '../../context/ManagementWorkProvider';
import {useAuth} from '../../hooks/useAuth';
import {useRemoteResource} from '../../hooks/useRemoteResource';
import {managementWorkService} from '../../services/managementWorkService';
import type {DashboardScope} from '../../services/dashboardService';
import {workHref} from '../../utils/managementWork';
import {displayDate} from '../../utils/display';
async function load(p:DashboardScope&{shared:boolean;revision:number},signal?:AbortSignal){return p.shared?null:managementWorkService.summary({branchId:p.branchId,allAssigned:p.allAssigned},signal);}
export default function WorkQueue({scope,revision}:{scope:DashboardScope;revision:number}){
 const {user}=useAuth(),shared=useManagementWork();
 const sameScope=!scope.allAssigned&&(user?.role==='SUPER_ADMIN'?!scope.branchId:(scope.branchId??user?.branchId)===shared.scope.branchId);
 const other=useRemoteResource(load,{...scope,shared:sameScope,revision});
 useEffect(()=>{if(revision>0&&sameScope)window.dispatchEvent(new Event('lc:work-changed'));},[revision,sameScope]);
 const data=sameScope?shared.data:other.data,loading=sameScope?!shared.data&&!shared.error:other.loading;
 const error=sameScope?(shared.error?'Chưa tải được số công việc.':undefined):other.error;
 const reload=()=>sameScope?window.dispatchEvent(new Event('lc:work-changed')):other.reload();
 const count=(key:string)=>data?.queues.find(q=>q.key===key)?.count;

 return <Card title="Cần xử lý" extra={data&&<Typography.Text type="secondary" style={{fontSize:12}}>{displayDate(data.observedAt)}</Typography.Text>}>
  {error&&<Alert type="error" showIcon title={error} action={<Button onClick={reload}>Thử lại</Button>} style={{marginBottom:16}}/>}
  <Typography.Paragraph type="secondary" style={{fontSize:12}}>Mở đúng hàng đợi trong phạm vi đang xem. Số lượng không phải số thông báo chưa đọc.</Typography.Paragraph><QueueGroups>
  {managementPriorities(user?.role).map(group=><section key={group.title}><Typography.Title level={5} style={{margin:'0 0 6px'}}>{group.title}</Typography.Title>{group.items.map(item=><QueueRow key={item.key}><div className="queue-copy"><div className="queue-label">{item.label}</div><div className="queue-action"><ContextLink to={workHref(item.key,scope)!}>{item.action}</ContextLink></div></div><div className={'queue-count '+(!error&&(count(item.key)??0)>0?'has-work':'')}>{loading?<Skeleton.Input active size="small" style={{width:38}}/>:<Statistic value={error?'—':count(item.key)??'—'} groupSeparator="."/>}</div></QueueRow>)}</section>)}
  </QueueGroups></Card>;
}
