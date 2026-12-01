import {Badge,Tooltip} from 'antd';
import {Link} from 'react-router-dom';
import {useManagementWork} from '../../context/ManagementWorkProvider';
import {useAuth} from '../../hooks/useAuth';
import {workHref} from '../../utils/managementWork';
function permitted(key:string,role?:string){return role==='TEACHER'?['attendance','grades','documents'].includes(key):role==='STAFF'?['leads','support','enrollment','online','tuition'].includes(key):['SUPER_ADMIN','ADMIN'].includes(role??'')&&['leads','support','enrollment','online','tuition','documents','grades','attendance','internal-support'].includes(key);}
export default function WorkBadge({queue,label}:{queue:string;label:string}){
 const work=useManagementWork(),{user}=useAuth();if(!permitted(queue,user?.role))return null;
 const item=work.data?.queues.find(q=>q.key===queue),to=workHref(queue,work.scope);if(!to||!work.error&&(!item||item.count===0))return null;
 return <Tooltip title={work.error?'Chưa cập nhật được số công việc':`${item!.count} công việc cần xử lý · ${user?.role==='SUPER_ADMIN'?'toàn hệ thống':'chi nhánh đang làm việc'}`}><Link className="work-badge" to={to} aria-label={work.error?`${label}: chưa cập nhật số công việc`:`${label}: ${item!.count} công việc cần xử lý`}><Badge count={work.error?'—':item!.count} overflowCount={99} color={work.error?'#64748b':undefined}/></Link></Tooltip>;
}
