import {adaptivePolling} from '../utils/adaptivePolling';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {useAuth} from '../hooks/useAuth';
import {useManagementWork} from './ManagementWorkProvider';
import {managementNotifications,type ManagementInbox} from '../services/managementNotifications';
import type {WorkScope} from '../utils/managementWork';
type Value={data?:ManagementInbox;error:boolean;scope:WorkScope;refresh:()=>void};
const refresh=()=>window.dispatchEvent(new Event('lc:notifications-changed'));
const Context=createContext<Value>({error:false,scope:{},refresh});
// Context hooks intentionally share the provider module.
// eslint-disable-next-line react-refresh/only-export-components
export const useManagementNotifications=()=>useContext(Context);
export function ManagementNotificationProvider({children}:{children:ReactNode}){
 const {user}=useAuth(),{scope}=useManagementWork();const identity=JSON.stringify([user?.accountId,user?.role,user?.branchId,user?.branchIds,user?.mustChangePassword]);
 const [result,setResult]=useState<{identity:string;data?:ManagementInbox;error:boolean}>();
 useEffect(()=>{
  if(!user||user.mustChangePassword)return;let alive=true;
  const stop=adaptivePolling(async signal=>{try{const data=await managementNotifications.list({...scope,page:0,size:5},signal);if(alive&&!signal.aborted)setResult({identity,data,error:false});}catch{if(alive&&!signal.aborted)setResult({identity,error:true});}},'lc:notifications-changed');
  return()=>{alive=false;stop();};
 // Same identity/scope cancellation rules as the sidebar provider.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[identity,scope]);
 const current=result?.identity===identity?result:undefined;
 return <Context.Provider value={{data:current?.data,error:current?.error??false,scope,refresh}}>{children}</Context.Provider>;
}
