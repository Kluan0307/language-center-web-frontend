import {useState} from 'react';
import {App} from 'antd';
import {useNavigate} from 'react-router-dom';
import {useAuth} from './useAuth';
import {getSessionToken} from '../utils/authStorage';
import {getActiveBranch} from '../utils/branchScope';
import {getErrorMessage} from '../utils/apiErrors';
import {contextualHref} from '../utils/contextNavigation';
import {notificationHref} from '../utils/notificationNavigation';
import {managementNotifications,type ManagementNotification} from '../services/managementNotifications';
import type {WorkScope} from '../utils/managementWork';
export function useNotificationActions(scope:WorkScope,reload:()=>void){
 const {user}=useAuth(),navigate=useNavigate(),{message}=App.useApp();const [busy,setBusy]=useState(false);
 async function execute(action:()=>Promise<void>,after?:()=>void){if(busy)return;const token=getSessionToken(),branch=getActiveBranch(),location=window.location.pathname+window.location.search;const current=()=>getSessionToken()===token&&getActiveBranch()===branch&&location===window.location.pathname+window.location.search;setBusy(true);try{await action();if(!current())return;window.dispatchEvent(new Event('lc:notifications-changed'));reload();after?.();}catch(e){if(current()){message.info(getErrorMessage(e));reload();window.dispatchEvent(new Event('lc:notifications-changed'));}}finally{setBusy(false);}}
 return {busy,read:(n:ManagementNotification)=>execute(()=>managementNotifications.read(n.id,scope)),open:(n:ManagementNotification)=>{const href=notificationHref(n,user?.role);if(!href){message.info('Thông báo này không có đường dẫn phù hợp với quyền hiện tại.');return;}return execute(()=>managementNotifications.read(n.id,scope),()=>navigate(contextualHref(href,window.location.pathname+window.location.search)));},readAll:(observedAt:string)=>execute(()=>managementNotifications.readAll(scope,observedAt))};
}
