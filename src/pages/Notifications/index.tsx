import {adaptivePolling} from '../../utils/adaptivePolling';
import {Alert,Button,Card,Empty,Select,Space,Table,Tag,Typography} from 'antd';
import {useEffect} from 'react';
import {useSearchParams} from 'react-router-dom';
import {ManagementLayout} from '../../components/Layout/ManagementLayout';
import {LoadError} from '../../components/Common/Academic';
import {useAuth} from '../../hooks/useAuth';
import {useBranches} from '../../hooks/useBranches';
import {useRemoteResource} from '../../hooks/useRemoteResource';
import {useNotificationActions} from '../../hooks/useNotificationActions';
import {managementNotifications,type ManagementNotification} from '../../services/managementNotifications';
import {notificationKinds} from '../../utils/notificationNavigation';
import {displayDate} from '../../utils/display';
export default function Notifications(){const {user}=useAuth();return <NotificationList key={JSON.stringify([user?.accountId,user?.role,user?.branchId,user?.branchIds])}/>;}
function NotificationList(){
 const {user}=useAuth(),branches=useBranches();const [p,set]=useSearchParams();const raw=p.get('branchId');const branchId=raw===null?(user?.branchId??undefined):Number(raw);const allAssigned=p.get('allAssigned')==='true';
 const scope=allAssigned?{allAssigned:true}:{branchId:user?.role==='SUPER_ADMIN'&&raw===null?undefined:branchId};
 const page=Math.max(0,Number(p.get('page'))||0),view=p.get('view')??'all';
 const list=useRemoteResource(managementNotifications.list,{...scope,page,size:20,unreadOnly:view==='unread',actionableOnly:view==='actionable'});const actions=useNotificationActions(scope,list.reload);
 const reloadNotifications=list.reload;
 useEffect(()=>adaptivePolling(async()=>{reloadNotifications();},'lc:notifications-changed',false),[reloadNotifications]);

 const update=(values:Record<string,string|undefined>)=>set(old=>{const next=new URLSearchParams(old);next.delete('page');for(const [k,v]of Object.entries(values)){if(v===undefined)next.delete(k);else next.set(k,v);}return next;});
 const options=[{value:'working',label:user?.role==='SUPER_ADMIN'?'Toàn hệ thống':'Chi nhánh đang làm việc'},...(user?.role==='ADMIN'?[{value:'assigned',label:'Tất cả chi nhánh được phân công'}]:[]),...(branches.data??[]).filter(b=>user?.role==='SUPER_ADMIN'||user?.branchIds?.includes(b.id)).map(b=>({value:String(b.id),label:b.code+' · '+b.name}))];
 return <ManagementLayout title="Thông báo" description="Theo dõi thay đổi và công việc liên quan đến tài khoản của bạn." scopeLabel={allAssigned?'Tất cả chi nhánh được phân công':raw!==null?'Chi nhánh #'+raw:user?.role==='SUPER_ADMIN'?'Toàn hệ thống':undefined}>
  <Card><Space wrap style={{marginBottom:16}}><Select aria-label="Phạm vi thông báo" style={{minWidth:250}} value={allAssigned?'assigned':raw??'working'} options={options} onChange={v=>update({branchId:['working','assigned'].includes(v)?undefined:v,allAssigned:v==='assigned'?'true':undefined})}/><Select aria-label="Lọc thông báo" style={{width:190}} value={view} options={[{value:'all',label:'Tất cả'},{value:'unread',label:'Chưa đọc'},{value:'actionable',label:'Cần xử lý'}]} onChange={v=>update({view:v})}/><Button onClick={list.reload}>Tải lại</Button><Button disabled={!list.data?.unread||actions.busy||!!list.error} onClick={()=>list.data&&void actions.readAll(list.data.observedAt)}>Đánh dấu đã đọc tất cả</Button>{list.data&&<Tag>{list.data.unread} chưa đọc</Tag>}</Space>
   <Alert type="info" showIcon title="Đọc thông báo không hoàn tất công việc" description="Số công việc trên sidebar chỉ giảm khi nghiệp vụ tương ứng đã được xử lý." style={{marginBottom:16}}/>
   <LoadError error={list.error} reload={list.reload}/>
   {!list.error&&<Table<ManagementNotification> rowKey="id" loading={list.loading} dataSource={list.data?.content??[]} scroll={{x:760}} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có thông báo trong phạm vi đã chọn"/>}} pagination={{current:page+1,pageSize:20,total:list.data?.totalElements,showSizeChanger:false,onChange:n=>set(old=>{const next=new URLSearchParams(old);next.set('page',String(n-1));return next;})}} columns={[
    {title:'Thông báo',render:(_,n)=><Space orientation="vertical" size={4}><Typography.Text strong={!n.readAt}>{n.title}</Typography.Text><Space wrap><Tag>{notificationKinds[n.kind]??'Thông báo'}</Tag>{!n.readAt&&<Tag color="blue">Chưa đọc</Tag>}{n.actionable?<Tag color="orange">Cần xử lý</Tag>:<Tag>Thông tin / đã xử lý</Tag>}</Space></Space>},
    {title:'Chi nhánh',dataIndex:'branchId',render:id=>id?'CN #'+id:'Hệ thống'},{title:'Thời gian',dataIndex:'createdAt',render:v=>displayDate(v)},
    {title:'Thao tác',render:(_,n)=><Space wrap><Button size="small" disabled={actions.busy} onClick={()=>void actions.open(n)}>Mở</Button>{!n.readAt&&<Button size="small" disabled={actions.busy} onClick={()=>void actions.read(n)}>Đánh dấu đã đọc</Button>}</Space>},
   ]}/>}
  </Card>
 </ManagementLayout>;
}
