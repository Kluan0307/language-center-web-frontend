import {useEffect,useState} from 'react';
import {Alert,Form,Input,Modal,Table,Typography} from 'antd';
import {useAuth} from '../../hooks/useAuth';import {useBranches} from '../../hooks/useBranches';
import {useRemoteResource} from '../../hooks/useRemoteResource';import {BranchField,LoadError} from '../../components/Common/Academic';
import {tuitionService} from '../../services/financeService';import {canCollect} from '../../utils/finance';import {money} from '../../utils/academic';
import type {TuitionDto} from '../../types/finance';
async function loadCollectible(params:{branchId?:number;keyword:string;page:number},signal?:AbortSignal){return params.branchId?tuitionService.list({...params,size:10,collectible:true},signal):null;}
export default function TuitionPicker({defaultBranchId,onClose,onSelected}:{defaultBranchId?:number;onClose:()=>void;onSelected:(id:number)=>void}){
 const {user}=useAuth(),branches=useBranches();const [form]=Form.useForm<{branchId?:number}>();const watched=Form.useWatch('branchId',form);
 const branchId=(user?.role==='SUPER_ADMIN'?watched:user?.branchId)??undefined;
 const [search,setSearch]=useState(''),[keyword,setKeyword]=useState(''),[page,setPage]=useState(0),[selected,setSelected]=useState<number>();
 useEffect(()=>{const next=search.trim();if(next===keyword)return;const timer=setTimeout(()=>{setKeyword(next);setPage(0);setSelected(undefined);},300);return()=>clearTimeout(timer);},[search,keyword]);
 const list=useRemoteResource(loadCollectible,{branchId,keyword,page});
 const chosen=list.data?.content.find(t=>t.id===selected&&canCollect(t));
 return <Modal open title="Chọn học phí cần thu" width={780} okText="Tiếp tục thu học phí" cancelText="Hủy" onCancel={onClose} onOk={()=>{if(chosen&&!list.loading&&!list.error)onSelected(chosen.id);}} okButtonProps={{disabled:!chosen||list.loading||!!list.error||search.trim()!==keyword}}>
  <Typography.Paragraph type="secondary">Tìm học viên hoặc lớp, chọn đúng khoản còn phải đóng. Chỉ ghi nhận tiền sau bước kiểm tra phiếu thu.</Typography.Paragraph>
  <Form form={form} layout="vertical" initialValues={{branchId:defaultBranchId}} onValuesChange={()=>{setPage(0);setSelected(undefined);}}><BranchField branches={branches.data} loading={branches.loading}/></Form>
  <Input.Search aria-label="Tìm khoản học phí cần thu" placeholder="Tên học viên, tên lớp hoặc khóa học" value={search} allowClear disabled={!branchId} onChange={e=>{setSearch(e.target.value);setSelected(undefined);}} style={{marginBottom:16}}/>
  <LoadError error={branches.error} reload={branches.reload}/><LoadError error={list.error} reload={list.reload}/>
  {!branchId?<Alert type="info" showIcon title="Chọn chi nhánh để tìm khoản học phí"/>:<Table<TuitionDto> size="small" rowKey="id" loading={list.loading} dataSource={list.error?[]:list.data?.content??[]} scroll={{x:560}} locale={{emptyText:list.error?'Chưa tải được học phí':'Không có khoản còn phải thu phù hợp'}} rowSelection={{type:'radio',selectedRowKeys:chosen?[chosen.id]:[],onChange:keys=>setSelected(Number(keys[0]))}} onRow={t=>({onClick:()=>{if(canCollect(t))setSelected(t.id);}})} columns={[{title:'Học viên / lớp',render:(_,t)=><><strong>{t.studentName??'Học viên #'+t.studentId}</strong><div>{t.className??'Lớp #'+t.classId}</div></>},{title:'Khoản học phí',render:(_,t)=>'#'+t.id},{title:'Còn phải đóng',align:'right',render:(_,t)=>money(t.balance)}]} pagination={{current:page+1,pageSize:10,total:list.data?.totalElements??0,showSizeChanger:false,onChange:n=>{setPage(n-1);setSelected(undefined);}}}/>}
  {chosen&&<Typography.Paragraph style={{marginTop:12}}>Đã chọn: <strong>{chosen.studentName}</strong> · {chosen.className} · {money(chosen.balance)}</Typography.Paragraph>}
 </Modal>;
}
