import {Typography} from 'antd';
import {api} from '../../api/axiosInstance';
import {useRemoteResource} from '../../hooks/useRemoteResource';
import {displayDate} from '../../utils/display';
import type {LeadPreferences} from '../../services/leadIntakeService';
type Choice=LeadPreferences['websiteChoices'][number];
async function names({choices}:{choices:Choice[]},signal?:AbortSignal){
  const pending=new Map<string,Promise<string>>();
  function name(kind:string,slug:string|null,label:string){
    if(!slug)return Promise.resolve('');const key=kind+'/'+slug;
    if(!pending.has(key))pending.set(key,api.get<{name:string}>('/academic/public/catalog/'+kind+'/'+encodeURIComponent(slug),{signal}).then(r=>r.data.name).catch(()=>'Chưa tải được tên '+label.toLocaleLowerCase('vi')));
    return pending.get(key)!;
  }
  return Promise.all(choices.map(async c=>({submittedAt:c.submittedAt,text:(await Promise.all([name('PROGRAM',c.programSlug,'Chương trình'),name('COURSE',c.courseSlug,'Khóa học'),name('CLASS',c.classSlug,'Lớp học')])).filter(Boolean).join(' · ')||'Tư vấn chung'})));
}
export function WebsiteChoices({choices,limit=5}:{choices:Choice[];limit?:number}){
  const result=useRemoteResource(names,{choices:choices.slice(0,limit)});
  if(!choices.length)return null;
  return <div><Typography.Text strong>Nhu cầu từ website</Typography.Text>{result.loading?<Typography.Paragraph type="secondary">Đang tải tên khóa học và lớp mong muốn…</Typography.Paragraph>:result.data?.map((c,i)=><Typography.Paragraph key={i} type="secondary" style={{marginTop:8,marginBottom:0}}>{c.text} · {displayDate(c.submittedAt)}</Typography.Paragraph>)}</div>;
}
