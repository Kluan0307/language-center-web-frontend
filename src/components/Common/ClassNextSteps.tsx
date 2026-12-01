import {Alert,Card,Space,Typography} from 'antd';
import {useAuth} from '../../hooks/useAuth';
import {useRemoteResource} from '../../hooks/useRemoteResource';
import {sessionService} from '../../services/sessionService';
import type {ClassDetail} from '../../types/academic';
import {classHref} from '../../utils/teachingJourney';
import {businessDate} from '../../utils/academic';
import {ContextLink} from './ContextLink';
import {LoadError} from './Academic';
export function ClassNextSteps({detail}:{detail:ClassDetail}){
  const {user}=useAuth(),c=detail.schoolClass;
  const sessions=useRemoteResource(sessionService.list,{classId:c.id,branchId:c.branchId,page:0,size:1});
  const teacher=user?.role==='TEACHER',manager=user?.role==='ADMIN'||user?.role==='SUPER_ADMIN';
  const today=businessDate(),end=c.effectiveEndDate??c.endDate;
  const date=c.startDate>today?c.startDate:end<today?end:today;
  const schedule=classHref(teacher?'/my-schedule':'/schedule',c,date);
  return <Card size="small" title="Bước tiếp theo của lớp" style={{marginBottom:16}}>
    <LoadError error={sessions.error} reload={sessions.reload}/>
    {c.closed?<Alert type="info" showIcon title="Lớp đã đóng" description="Có thể tra cứu lịch sử. Thay đổi hoặc mở lại lớp cần quản lý xem xét."/>:sessions.loading?<Typography.Text>Đang kiểm tra lịch buổi học…</Typography.Text>:sessions.data?.totalElements===0?<Alert type="warning" showIcon title="Chưa có buổi học thực tế" description={manager?'Mở lịch lớp để kiểm tra lịch tuần và tạo các buổi học trước khi điểm danh.':'Liên hệ quản lý xếp buổi học. Danh sách lớp không thay thế lịch buổi thực tế.'}/>:sessions.error?null:<Typography.Paragraph>Lịch buổi thực tế đã có. Chọn buổi trong lịch để điểm danh đúng ngày, kể cả học bù và dạy thay.</Typography.Paragraph>}
    {!detail.schedules.length&&<Typography.Paragraph type="secondary" style={{marginTop:8}}>Chưa có lịch tuần mẫu. Vẫn có thể có buổi được xếp riêng; tra cứu theo lịch buổi thực tế.</Typography.Paragraph>}
    <Space wrap style={{marginTop:12}}>{manager&&<ContextLink to={classHref('/schedule',c)+'&view=weekly'}>Thiết lập lịch tuần</ContextLink>}<ContextLink to={schedule}>{manager&&sessions.data?.totalElements===0?'Chuẩn bị lịch cho lớp':'Mở lịch và chọn buổi'}</ContextLink>{user?.role!=='STAFF'&&<ContextLink to={classHref('/grades',c)}>Mở bảng điểm của lớp</ContextLink>}{!teacher&&<ContextLink to={classHref('/enrollment',c)}>Xem đăng ký học viên</ContextLink>}</Space>
  </Card>;
}
