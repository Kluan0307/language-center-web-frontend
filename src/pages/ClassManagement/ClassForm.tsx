import {useFormLeaveGuard} from '../../hooks/useFormLeaveGuard';
import { useRef, useState } from 'react';
import { Alert, Descriptions, Steps, Button, Col, DatePicker, Divider, Form, Input, InputNumber, Modal, Row, Select, Space, TimePicker, Typography } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { MinusCircle, Plus } from 'lucide-react';
import { BranchField, ConflictResult, LoadError } from '../../components/Common/Academic';
import { useBranches } from '../../hooks/useBranches';
import { useAuth } from '../../hooks/useAuth';
import { useRemoteResource } from '../../hooks/useRemoteResource';
import { authService } from '../../services/authService';
import { courseService, roomService, classService, scheduleService } from '../../services/academicService';
import { applyFormErrors, getErrorMessage } from '../../utils/apiErrors';
import { canPlan, DAYS, validateSlots } from '../../utils/academic';
import type { ClassDto, ClassRequest, ScheduleConflict, Weekday } from '../../types/academic';

interface Values {
  branchId?: number; code: string; name: string; courseId: number; roomId: number; teacherId: number;
  startDate: Dayjs; endDate: Dayjs; maxSize: number;
  slots?: { dayOfWeek: Weekday; startTime: Dayjs; endTime: Dayjs }[];
}
async function loadOptions({ branchId, enabled }: { branchId: number | null; enabled: boolean }, signal?: AbortSignal) {
  if (!enabled || !branchId) return { courses: [], rooms: [], teachers: [] };
  const [courses, rooms, teachers] = await Promise.all([
    courseService.all({ branchId }, signal), roomService.all({ branchId }, signal), authService.teachers({ branchId }, signal),
  ]);
  return { courses, rooms, teachers };
}
export default function ClassForm({ editing, defaultBranchId, onClose, onSaved }: {
  editing: ClassDto | null; defaultBranchId?: number; onClose: () => void; onSaved: (saved:ClassDto) => void;
}) {
  const { user } = useAuth();
  const branches = useBranches();
  const [form] = Form.useForm<Values>();
  const chosenBranch = Form.useWatch('branchId', form) as number | undefined;
  const chosenCourse = Form.useWatch('courseId', form) as number | undefined;
  const chosenRoom = Form.useWatch('roomId', form) as number | undefined;
  const manager = !!user && canPlan(user.role);
  const branchId = editing?.branchId ?? (user?.role === 'SUPER_ADMIN' ? chosenBranch : user?.branchId) ?? null;
  const options = useRemoteResource(loadOptions, { branchId, enabled: true });
  const course = options.data?.courses.find((c) => c.id === chosenCourse);
  const room = options.data?.rooms.find((r) => r.id === chosenRoom);
  const upperSize = course && room ? Math.min(course.maxStudents, room.capacity) : undefined;
  const locked = !!editing && !manager;
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string>();const flight=useRef(false);
  const [step,setStep]=useState(0),[review,setReview]=useState<ClassRequest>();
  const leave=useFormLeaveGuard(busy||checking,onClose);
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>();
  const missingTeacher = !!editing && !!options.data && !options.data.teachers.some((t) => t.profileId === editing.teacherId);
  const initial = editing ? { ...editing, startDate: dayjs(editing.startDate), endDate: dayjs(editing.endDate), slots: [] }
    : { branchId: defaultBranchId, maxSize: 20, slots: [] };
  function payload(values: Values): ClassRequest {
    const teacher = options.data?.teachers.find((t) => t.profileId === values.teacherId);
    const slots = (values.slots ?? []).map((slot) => ({
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime.format('HH:mm'), endTime: slot.endTime.format('HH:mm'),
    }));
    validateSlots(slots);
    return { code: values.code.trim(), name: values.name.trim(), maxSize: values.maxSize,
      courseId: locked ? editing!.courseId : values.courseId, roomId: locked ? editing!.roomId : values.roomId,
      teacherId: locked ? editing!.teacherId : values.teacherId,
      teacherName: locked ? editing!.teacherName : teacher?.fullName ?? editing?.teacherName ?? '',
      startDate: locked ? editing!.startDate : values.startDate.format('YYYY-MM-DD'),
      endDate: locked ? editing!.endDate : values.endDate.format('YYYY-MM-DD'),
      branchId: branchId ?? undefined, ...(!editing && manager ? { schedules: slots } : {}),
    };
  }
  async function preview(data: ClassRequest) {
    const lists = await Promise.all((data.schedules ?? []).map((slot) => scheduleService.check({
      ...slot, branchId: data.branchId, roomId: data.roomId, teacherId: data.teacherId,
      startDate: data.startDate, endDate: data.endDate,
    })));
    const found = lists.flat(); setConflicts(found); return found.length === 0;
  }
  async function check() {
    try {
      const values = await form.validateFields(); const data = payload(values);
      if (!data.schedules?.length) { setError('Thêm ít nhất một buổi để kiểm tra lịch.'); return; }
      setChecking(true); setError(undefined); await preview(data);
    } catch (e) { if (e instanceof Error || !('errorFields' in Object(e))) setError(getErrorMessage(e)); }
    finally { setChecking(false); }
  }
  async function save(values: Values) {
    if (flight.current || busy || checking || options.loading) return;
    if(!editing&&step!==2){await advance();return;}
    flight.current=true;
    setBusy(true); setError(undefined);
    try {
      const data = payload(values);
      if (!editing && manager && data.schedules?.length && !await preview(data)){setStep(1);setReview(undefined);setError('Lịch vừa thay đổi hoặc có xung đột. Kiểm tra và điều chỉnh lịch trước khi tạo lớp.');return;}
      const saved=await classService.save(editing?.id ?? null, data);
      onSaved(saved);
    } catch (e) { setConflicts(undefined); applyFormErrors(form, e); setError(getErrorMessage(e)); }
    finally { flight.current=false;setBusy(false); }
  }
  async function advance(){if(flight.current||busy||checking)return;flight.current=true;setChecking(true);setError(undefined);try{
   if(step===0){await form.validateFields(['branchId','code','name','courseId','teacherId','roomId','maxSize','startDate','endDate']);setStep(1);return;}
   const values=await form.validateFields();const data=payload(values);if(manager&&data.schedules?.length&&!await preview(data))return;setReview(data);setStep(2);
  }catch(e){if(!(e&&typeof e==='object'&&'errorFields' in e))setError(getErrorMessage(e));}finally{flight.current=false;setChecking(false);}}
  const teacherOptions = options.data?.teachers.map((t) => ({ value: t.profileId, label: t.fullName })) ?? [];
  if (missingTeacher && editing) teacherOptions.push({ value: editing.teacherId, label: editing.teacherName + ' (không còn khả dụng)' });
  return <Modal open title={editing ? 'Chỉnh sửa lớp học' : 'Thêm lớp học'} width={860} onCancel={leave.cancel}
    okText={editing?'Lưu lớp học':step===2?'Xác nhận tạo lớp':'Tiếp tục'} cancelText="Hủy" onOk={()=>editing||step===2?form.submit():void advance()} confirmLoading={busy||checking}
    okButtonProps={{ disabled: checking || options.loading || !!options.error || !branchId }} cancelButtonProps={{ disabled: busy || checking }}
    closable={!busy && !checking} maskClosable={!busy && !checking}>
    {!editing&&<><Steps size="small" current={step} style={{marginBottom:20}} items={[{title:'Thông tin và phân công'},{title:'Lịch định kỳ'},{title:'Kiểm tra và tạo lớp'}]}/>{step>0&&<Button style={{marginBottom:12}} disabled={busy||checking} onClick={()=>{setStep(step-1);setReview(undefined);setConflicts(undefined);}}>Quay lại</Button>}</>}
    {!editing&&step===2&&error&&<Alert style={{marginBottom:12}} type="error" showIcon title={error}/>}
    {!editing&&step===2&&review&&<><Descriptions bordered column={{xs:1,sm:2}} items={[{key:'class',label:'Lớp học',children:review.code+' · '+review.name},{key:'course',label:'Khóa học',children:options.data?.courses.find(c=>c.id===review.courseId)?.name},{key:'teacher',label:'Giáo viên',children:review.teacherName},{key:'room',label:'Phòng học',children:options.data?.rooms.find(r=>r.id===review.roomId)?.name},{key:'capacity',label:'Sĩ số tối đa',children:review.maxSize},{key:'dates',label:'Thời gian',children:dayjs(review.startDate).format('DD/MM/YYYY')+' – '+dayjs(review.endDate).format('DD/MM/YYYY')},{key:'slots',label:'Lịch tuần',children:review.schedules?.length?review.schedules.map(slot=><div key={slot.dayOfWeek}>{DAYS.find(d=>d.value===slot.dayOfWeek)?.label} {slot.startTime}–{slot.endTime}</div>):'Chưa thiết lập'}]}/><Alert style={{marginTop:16}} type="info" showIcon title="Kiểm tra lịch buổi sau khi tạo lớp" description="Lịch định kỳ và buổi học thực tế là hai phần riêng. Sau khi lưu, mở hồ sơ lớp để kiểm tra các buổi học trước khi điểm danh."/></>}
    <Form<Values> form={form} layout="vertical" initialValues={initial} onFinish={save} disabled={busy || checking}
      onValuesChange={(changed) => {
        leave.changed();setReview(undefined);setConflicts(undefined);
        if ('branchId' in changed && !editing) form.setFieldsValue({ courseId: undefined, roomId: undefined, teacherId: undefined });
      }}>
      {step!==2&&error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      {locked && <Alert type="info" showIcon title="Bạn chỉ được sửa mã, tên và sĩ số tối đa của lớp đã có." style={{ marginBottom: 16 }} />}
      {missingTeacher && <Alert type="warning" showIcon title="Giáo viên hiện tại không còn khả dụng. Cần phân công giáo viên đang hoạt động trước khi lưu." style={{ marginBottom: 16 }} />}
      <LoadError error={branches.error} reload={branches.reload} /><LoadError error={options.error} reload={options.reload} />
      {branchId && !options.loading && options.data && !editing &&
        (!options.data.courses.some((c) => c.status === 'OPEN') || !options.data.rooms.some((r) => r.status === 'AVAILABLE') || !options.data.teachers.length) &&
        <Alert type="warning" showIcon title="Chưa đủ dữ liệu để mở lớp"
          description="Cần khóa học đang mở, phòng sẵn sàng và giáo viên khả dụng trong chi nhánh. Hãy bổ sung các thông tin này trước."
          style={{ marginBottom: 16 }} />}
      <div style={{display:editing||step===0?undefined:'none'}}><BranchField branches={branches.data} loading={branches.loading} editing={!!editing} />
      <Row gutter={16}>
        <Col xs={24} sm={12}><Form.Item name="code" label="Mã lớp" rules={[{ required: true, whitespace: true, message: 'Nhập mã lớp.' }, { max: 255 }]}><Input maxLength={255} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="name" label="Tên lớp" rules={[{ required: true, whitespace: true, message: 'Nhập tên lớp.' }, { max: 255 }]}><Input maxLength={255} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="courseId" label="Khóa học" rules={[{ required: true, message: 'Chọn khóa học.' }]}>
          <Select disabled={locked || !branchId} loading={options.loading} showSearch optionFilterProp="label"
            options={options.data?.courses.map((c) => ({ value: c.id, label: `${c.code} · ${c.name}${c.branchId === null ? ' (Chung)' : ''}`,
              disabled: c.status === 'CLOSED' && c.id !== editing?.courseId }))} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="teacherId" label="Giáo viên" rules={[{ required: true, message: 'Chọn giáo viên.' }]}>
          <Select disabled={locked || !branchId} loading={options.loading} showSearch optionFilterProp="label" options={teacherOptions} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="roomId" label="Phòng học" rules={[{ required: true, message: 'Chọn phòng học.' }]}>
          <Select disabled={locked || !branchId} loading={options.loading} showSearch optionFilterProp="label"
            options={options.data?.rooms.map((r) => ({ value: r.id, label: `${r.code} · ${r.name} (${r.capacity} chỗ)${r.status === 'MAINTENANCE' ? ' — Bảo trì' : ''}`,
              disabled: r.status !== 'AVAILABLE' }))} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="maxSize" label="Sĩ số tối đa" extra={upperSize ? `Giới hạn khóa/phòng: ${upperSize}; hiện có ${editing?.currentSize ?? 0} học viên.` : undefined}
          rules={[{ required: true }, { type: 'number', min: Math.max(1, editing?.currentSize ?? 0), max: upperSize, message: 'Sĩ số phải phù hợp khóa, phòng và số học viên hiện tại.' }]}>
          <InputNumber min={Math.max(1, editing?.currentSize ?? 0)} max={upperSize} precision={0} style={{ width: '100%' }} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="startDate" label="Ngày bắt đầu" rules={[{ required: true, message: 'Chọn ngày bắt đầu.' }]}>
          <DatePicker disabled={locked} needConfirm={false} format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="endDate" label="Ngày kết thúc" dependencies={['startDate']} rules={[
          { required: true, message: 'Chọn ngày kết thúc.' },
          ({ getFieldValue }) => ({ validator: (_, value: Dayjs) => !value || !getFieldValue('startDate') || !value.isBefore(getFieldValue('startDate'), 'day')
            ? Promise.resolve() : Promise.reject(new Error('Ngày kết thúc không được trước ngày bắt đầu.')) }),
        ]}><DatePicker disabled={locked} needConfirm={false} format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item></Col>
      </Row>
      </div>
      <div style={{display:!editing&&step===1?undefined:'none'}}>
      {!editing && manager && <>
        <Divider>Lịch tuần ban đầu (tùy chọn)</Divider>
        <Typography.Paragraph type="secondary">Mỗi lớp tối đa một buổi cho mỗi ngày trong tuần. Có thể thêm lịch sau ở mục Lịch học.</Typography.Paragraph>
        <Form.List name="slots">{(fields, { add, remove }) => <>
          {fields.map((field) => <Row key={field.key} gutter={12} align="top">
            <Col xs={24} sm={6}><Form.Item name={[field.name, 'dayOfWeek']} label="Ngày học" rules={[{ required: true, message: 'Chọn ngày.' }]}><Select options={DAYS} /></Form.Item></Col>
            <Col xs={10} sm={8}><Form.Item name={[field.name, 'startTime']} label="Bắt đầu" rules={[{ required: true, message: 'Chọn giờ.' }]}><TimePicker needConfirm={false} format="HH:mm" minuteStep={5} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={10} sm={8}><Form.Item name={[field.name, 'endTime']} label="Kết thúc" rules={[{ required: true, message: 'Chọn giờ.' }]}><TimePicker needConfirm={false} format="HH:mm" minuteStep={5} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={4} sm={2}><Button style={{ marginTop: 30 }} type="text" aria-label="Xóa buổi" icon={<MinusCircle size={16} />} onClick={() => remove(field.name)} /></Col>
          </Row>)}
          <Space wrap style={{ marginBottom: 16 }}>
            <Button icon={<Plus size={16} />} onClick={() => add()}>Thêm buổi</Button>
            <Button onClick={() => void check()} loading={checking} disabled={busy || options.loading || !branchId}>Kiểm tra lịch</Button>
          </Space>
        </>}</Form.List>
        <ConflictResult conflicts={conflicts} />
      </>}
      {!editing&&!manager&&<Alert type="info" showIcon title="Nhân viên chỉ tạo thông tin lớp" description="Quản lý sẽ thiết lập lịch định kỳ và tạo các buổi học sau khi lớp được lưu."/>}</div>
      {editing && <Typography.Paragraph type="secondary">Lịch được giữ nguyên khi sửa lớp. Quản trị viên điều chỉnh từng buổi ở mục Lịch học.</Typography.Paragraph>}
    </Form>
  </Modal>;
}
