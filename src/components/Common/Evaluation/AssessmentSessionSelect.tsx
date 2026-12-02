import {Select} from 'antd';
import {useRemoteResource} from '../../../hooks/useRemoteResource';
import {sessionService} from '../../../services/sessionService';
import {displayDate} from '../../../utils/display';

async function load({classId}:{classId:number},signal?:AbortSignal) {
  return sessionService.all({classId,classAgenda:true},signal);
}

export default function AssessmentSessionSelect({classId,value,onChange}:{
  classId:number; value?:number; onChange?:(value:number)=>void;
}) {
  const sessions=useRemoteResource(load,{classId});
  const options=(sessions.data??[])
    .filter(s=>s.status!=='CANCELLED'||s.id===value)
    .sort((a,b)=>a.sessionDate.localeCompare(b.sessionDate)||(a.startTime??'').localeCompare(b.startTime??''))
    .map(s=>({value:s.id,disabled:s.status==='CANCELLED',label:[
      displayDate(s.sessionDate,false),[s.startTime?.slice(0,5),s.endTime?.slice(0,5)].filter(Boolean).join('–'),
      s.roomName,s.kind==='MAKEUP'?'Học bù':null,s.status==='CANCELLED'?'Đã hủy':null,
    ].filter(Boolean).join(' · ')}));
  return <Select value={value} onChange={onChange} showSearch optionFilterProp="label"
    loading={sessions.loading} status={sessions.error?'error':undefined} options={options}
    placeholder="Chọn buổi theo ngày, giờ và phòng"
    notFoundContent={sessions.error??(sessions.loading?'Đang tải buổi học…':'Lớp chưa có buổi học hợp lệ')}/>;
}
