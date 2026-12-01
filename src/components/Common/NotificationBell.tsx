import {useState} from 'react';
import {Alert,Badge,Button,Empty,Popover,Space,Spin,Tag,Typography} from 'antd';
import {Bell} from 'lucide-react';
import {useNavigate} from 'react-router-dom';
import styled,{createGlobalStyle} from 'styled-components';
import {useManagementNotifications} from '../../context/ManagementNotificationProvider';
import {useNotificationActions} from '../../hooks/useNotificationActions';
import {displayDate} from '../../utils/display';
import {notificationKinds} from '../../utils/notificationNavigation';
const PopupViewport=createGlobalStyle`@media(max-width:575px){.management-inbox-popover{left:12px!important;right:12px!important;width:calc(100vw - 24px)!important;max-width:calc(100vw - 24px)}.management-inbox-popover .ant-popover-arrow{display:none}}`;
const Content=styled.div`width:min(370px,calc(100vw - 72px));.inbox-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.inbox-list{max-height:390px;overflow:auto}.inbox-row{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #eef2f6;background:#fff;padding:12px 8px;cursor:pointer;font:inherit}.inbox-row.unread{background:#eff6ff}.inbox-row:hover{background:#f1f5f9}.inbox-row:focus-visible{outline:2px solid #2563eb;outline-offset:-2px}.inbox-row p{margin:0 0 6px;line-height:1.5;overflow-wrap:anywhere}.inbox-footer{display:flex;justify-content:space-between;gap:8px;padding-top:12px}`;
export default function NotificationBell(){
 const [open,setOpen]=useState(false);const inbox=useManagementNotifications(),navigate=useNavigate();const actions=useNotificationActions(inbox.scope,inbox.refresh);
 const content=<Content><div className="inbox-heading"><Typography.Text strong>Thông báo mới</Typography.Text><Button size="small" onClick={inbox.refresh}>Tải lại</Button></div>
  <Typography.Paragraph type="secondary">Trong phạm vi đang làm việc</Typography.Paragraph>
  {inbox.error?<Alert type="warning" showIcon title="Chưa tải được thông báo" action={<Button onClick={inbox.refresh}>Thử lại</Button>}/>:!inbox.data?<Spin/>:!inbox.data.content.length?<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có thông báo"/>:<div className="inbox-list">{inbox.data.content.map(n=><button key={n.id} type="button" className={'inbox-row'+(!n.readAt?' unread':'')} disabled={actions.busy} aria-label={'Mở thông báo: '+n.title} onClick={()=>{void actions.open(n);setOpen(false);}}><p><Typography.Text strong={!n.readAt}>{n.title}</Typography.Text></p><Space size={4} wrap><Tag>{notificationKinds[n.kind]??'Thông báo'}</Tag><Typography.Text type="secondary">{n.branchId?'CN #'+n.branchId:'Hệ thống'} · {displayDate(n.createdAt)}</Typography.Text>{n.actionable&&<Tag color="orange">Cần xử lý</Tag>}</Space></button>)}</div>}
  <div className="inbox-footer"><Button disabled={!inbox.data?.unread||actions.busy||inbox.error} onClick={()=>inbox.data&&void actions.readAll(inbox.data.observedAt)}>Đánh dấu đã đọc tất cả</Button><Button type="link" onClick={()=>{setOpen(false);navigate('/notifications');}}>Xem tất cả</Button></div>
 </Content>;
 return <><PopupViewport/><Popover classNames={{root:'management-inbox-popover'}} content={content} trigger="click" placement="bottomRight" open={open} onOpenChange={v=>{setOpen(v);if(v)inbox.refresh();}}><Badge count={inbox.error?'—':inbox.data?.unread} overflowCount={99} color={inbox.error?'#64748b':undefined}><Button className="header-bell" aria-label={inbox.error?'Thông báo: chưa cập nhật':`Thông báo: ${inbox.data?.unread??0} chưa đọc`} icon={<Bell size={21}/>} /></Badge></Popover></>;
}
