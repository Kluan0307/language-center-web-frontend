import {adaptivePolling} from '../utils/adaptivePolling';
import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {useAuth} from '../hooks/useAuth';
import {managementWorkService,type WorkSummary} from '../services/managementWorkService';
import type {WorkScope} from '../utils/managementWork';
type Value={data?:WorkSummary;error:boolean;scope:WorkScope};
const Context=createContext<Value>({error:false,scope:{}});
// Context hooks intentionally share the provider module.
// eslint-disable-next-line react-refresh/only-export-components
export const useManagementWork=()=>useContext(Context);
export function ManagementWorkProvider({children}:{children:ReactNode}){
 const {user}=useAuth();const scope=useMemo(()=>user?.role==='SUPER_ADMIN'?{}:{branchId:user?.branchId??undefined},[user?.role,user?.branchId]);
 const identity=JSON.stringify([user?.accountId,user?.role,user?.branchId,user?.branchIds,user?.mustChangePassword]);
 const [result,setResult]=useState<{identity:string;data?:WorkSummary;error:boolean}>();
 useEffect(()=>{
  if(!user||user.mustChangePassword)return;
  let alive=true;
  const stop=adaptivePolling(async signal=>{try{const data=await managementWorkService.summary(scope,signal);if(alive&&!signal.aborted)setResult({identity,data,error:false});}catch{if(alive&&!signal.aborted)setResult({identity,error:true});}},'lc:work-changed');
  return()=>{alive=false;stop();};
 // identity includes account, role and branch assignments; old responses cannot leak scopes.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[identity,scope]);
 const current=result?.identity===identity?result:undefined;
 return <Context.Provider value={{data:current?.data,error:current?.error??false,scope}}>{children}</Context.Provider>;
}
