import {Button, Space, Table} from 'antd';
import {ContextLink} from '../../components/Common/ContextLink';
import {LoadError} from '../../components/Common/Academic';
import {useRemoteResource} from '../../hooks/useRemoteResource';
import {examService} from '../../services/teachingService';
import {collectPages} from '../../services/academicService';
import {gradingService} from '../../services/gradingService';
import {sessionService} from '../../services/sessionService';
import {displayDate} from '../../utils/display';
import {classHref} from '../../utils/teachingJourney';

async function loadExams({classId}:{classId:number}, signal?:AbortSignal) {
  return collectPages(page=>examService.list({classId,page,size:100},signal),signal);
}

function loadAgenda({classId}:{classId:number},signal?:AbortSignal) {
  return sessionService.all({classId,classAgenda:true},signal);
}

export default function ClassAssessments({id,branchId,teacher}:{
  id:number;branchId:number;teacher:boolean;
}) {
  const exams=useRemoteResource(loadExams,{classId:id});
  const activities=useRemoteResource(gradingService.activities,{classId:id});
  const binding=useRemoteResource(gradingService.binding,{classId:id});
  const agenda=useRemoteResource(loadAgenda,{classId:id});
  const sessions=new Map((agenda.data??[]).map(session=>[session.id,session]));
  const rows=[
    ...(exams.data??[]).map(e=>({...e,key:'exam-'+e.id,date:e.examDate,
      kind:activities.data?.length?'Bài gốc để đối chiếu':e.examType})),
    ...(activities.data??[]).map(a=>({...a,key:'activity-'+a.id,kind:a.retakeOf?'Thi lại':'Theo quy chế lớp'})),
  ].sort((a,b)=>b.date.localeCompare(a.date));
  const classRef={id,branchId};
  const schedule=teacher?'/my-schedule':'/schedule';
  return <>
    <Space wrap style={{marginBottom:12}}>
      <ContextLink to={classHref('/grades',classRef)}><Button type="primary">Mở bảng điểm</Button></ContextLink>
      {!binding.loading&&!binding.error&&!binding.data&&
        <ContextLink to={classHref('/exams',classRef)}><Button>Bài kiểm tra của lớp</Button></ContextLink>}
    </Space>
    <LoadError error={exams.error} reload={exams.reload}/>
    <LoadError error={activities.error} reload={activities.reload}/>
    <LoadError error={agenda.error} reload={agenda.reload}/>
    <Table rowKey="key" size="small" loading={exams.loading||activities.loading} dataSource={rows}
      pagination={{pageSize:8,showSizeChanger:false}} locale={{emptyText:'Lớp chưa có bài kiểm tra hoặc bài đánh giá'}}
      columns={[
        {title:'Bài kiểm tra / đánh giá',render:(_,row)=>row.key.startsWith('exam-')&&binding.data
          ? <ContextLink to={classHref('/grades',classRef)+'&view=grades&examId='+row.id}>{row.name}</ContextLink>
          : row.name},
        {title:'Loại',dataIndex:'kind'},
        {title:'Buổi học',render:(_,row)=>{
          if(!row.classSessionId)return displayDate(row.date,false);
          const session=sessions.get(row.classSessionId);
          const date=session?.sessionDate??row.date;
          const time=[session?.startTime?.slice(0,5),session?.endTime?.slice(0,5)].filter(Boolean).join('–');
          return <ContextLink to={classHref(schedule,classRef,date)+'&sessionId='+row.classSessionId}>
            {[displayDate(date,false),time,session?.roomName,session?.status==='CANCELLED'?'Đã hủy':null].filter(Boolean).join(' · ')}
          </ContextLink>;
        }},
      ]}/>
  </>;
}
