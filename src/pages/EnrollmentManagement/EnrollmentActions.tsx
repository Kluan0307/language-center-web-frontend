import {allowedEnrollmentIntents,enrollmentIntents,type EnrollmentIntent} from '../../utils/managementJourney';
import { useCallback, useRef, useState } from "react";
import axios from "axios";
import { Button } from "antd";
import EnrollmentPlacement from "../../components/Common/Placement/EnrollmentPlacement";
import type { GateState } from "../../components/Common/Placement/EnrollmentPlacement";
import { useFormLeaveGuard } from "../../hooks/useFormLeaveGuard";
import { placementGate } from "../../services/enrollmentPlacementService";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import { businessDate } from "../../utils/academic";
import {
  Alert,
  DatePicker,
  Descriptions,
  Form,
  Input,
  Modal,
  Select,
  Typography,
} from "antd";
import { useRemoteResource } from "../../hooks/useRemoteResource";
import { classService } from "../../services/academicService";
import { enrollmentService } from "../../services/admissionsService";
import { LoadError } from "../../components/Common/Academic";
import { getErrorMessage } from "../../utils/apiErrors";
import {
  existingClassEnrollment,
} from "../../utils/admissions";
import { displayDate } from "../../utils/display";
import { money } from "../../utils/academic";
import type { EnrollmentDto, StudyState } from "../../types/admissions";
async function loadTargets(
  { branchId, enabled }: { branchId: number; enabled: boolean },
  signal?: AbortSignal,
) {
  return enabled ? classService.all({ branchId }, signal) : [];
}
function EnrollmentActionForm({
  record,
  mode,
  intent,
  onClose,
  onSaved,
}: {
  record: EnrollmentDto;
  mode: "status" | "transfer";
  intent:EnrollmentIntent;
  onClose: () => void;
  onSaved: (record: EnrollmentDto) => void;
}) {
  const [form] = Form.useForm<{
    studyStatus: Exclude<StudyState, "TRANSFERRED">;
    newClassId?: number;
    reason: string;
    expectedReturnDate?: Dayjs;
  }>();
  const [busy, setBusy] = useState(false);const saving=useRef(false);
  const definition=enrollmentIntents[intent];const validIntent=allowedEnrollmentIntents(record.studyStatus).includes(intent);
  const [review,setReview]=useState<{studyStatus:Exclude<StudyState,'TRANSFERRED'>;newClassId?:number;reason:string;expectedReturnDate?:Dayjs}|null>(null);
  const [error, setError] = useState<string>();
  const source = useRemoteResource(classService.detail, {
    id: mode === "transfer" ? record.classId : null,
  });
  const targets = useRemoteResource(loadTargets, {
    branchId: record.branchId,
    enabled: mode === "transfer",
  });
  const history = useRemoteResource(enrollmentService.forStudent, {
    studentId: mode === "transfer" ? record.studentId : null,
  });
  const billing = useRemoteResource(enrollmentService.billing, {
    id: mode === "transfer" ? record.id : null,
  });
  const studyStatus = definition.status;
  const chosen = Form.useWatch("newClassId", form) as number | undefined;
  const [gate, setGate] = useState<GateState>({ allowed: false });
  const gateChanged = useCallback((s: GateState) => setGate(s), []);
  const [uncertain, setUncertain] = useState(false);
  const [attemptedStatus, setAttemptedStatus] = useState<string>();
  const leave = useFormLeaveGuard(busy || uncertain, onClose);
  const needsGate = mode === "transfer" || studyStatus === "STUDYING";
  const targetId = mode === "transfer" ? chosen : record.classId;
  async function recover() {
    setBusy(true);
    try {
      if (mode === "status" && attemptedStatus) {
        const e = await enrollmentService.detail({ id: record.id });
        if (
          e &&
          e.studyStatus === attemptedStatus &&
          e.version > record.version && (studyStatus!=="RESERVED"||e.expectedReturnDate===review?.expectedReturnDate?.format("YYYY-MM-DD"))
        ) {
          onSaved(e);
          return;
        }
      }
      if(mode==='status'){setError('Chưa xác nhận được thay đổi. Kiểm tra lại kết quả; không gửi một thao tác khác khi kết nối chưa ổn định.');return;}
      if (gate.approvalId) {
        const a = await placementGate.get(gate.approvalId);
        if (a.consumedEnrollmentId) {
          const e = await enrollmentService.detail({
            id: a.consumedEnrollmentId,
          });
          if (e) {
            onSaved(e);
            return;
          }
        }
      }
      const list = await enrollmentService.list({
        page: 0,
        size: 20,
        studentId: record.studentId,
        classId: targetId,
        studyStatus: "STUDYING",
      });
      const recovered=list.content.find(e=>e.id!==record.id&&!history.data?.some(old=>old.id===e.id)&&e.billingEnrollmentId===(record.billingEnrollmentId??record.id));
      if (recovered) {
        onSaved(recovered);
        return;
      }
      setError(
        "Chưa tìm thấy kết quả đã lưu. Tải lại đề nghị và kiểm tra trước khi gửi lại.",
      );
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  const target = targets.data?.find((c) => c.id === chosen);
  async function save(values: {
    studyStatus: Exclude<StudyState, "TRANSFERRED">;
    newClassId?: number;
    reason: string;
    expectedReturnDate?: Dayjs;
  }) {
    if (saving.current || busy || uncertain || !validIntent || (needsGate && !gate.allowed)) return;
    saving.current=true;
    setBusy(true);
    setAttemptedStatus(definition.status);
    setError(undefined);
    try {
      const saved =
        mode === "transfer"
          ? await enrollmentService.transfer(
              record.id,
              values.newClassId!,
              values.reason,
              record.version,
              gate.approvalId,
            )
          : await enrollmentService.status(
              record.id,
              definition.status!,
              values.reason,
              record.version,
              studyStatus==="RESERVED"?values.expectedReturnDate?.format("YYYY-MM-DD"):undefined,
              needsGate ? gate.approvalId : undefined,
            );
      onSaved(saved);
    } catch (e) {
      setError(getErrorMessage(e));
      if (axios.isAxiosError(e) && (!e.response||e.response.status>=500||[408,429].includes(e.response.status))) setUncertain(true);
    } finally {
      saving.current=false;setBusy(false);
    }
  }
  return (
    <Modal
      open
      title={definition.label}
      width={680}
      okText={review?"Xác nhận thay đổi":"Kiểm tra thay đổi"}
      cancelText="Hủy"
      onOk={() => review?void save(review):form.submit()}
      confirmLoading={busy}
      okButtonProps={{
        disabled:
          !validIntent || uncertain ||
          (needsGate && !gate.allowed) ||
          (mode === "transfer" &&
            (billing.loading || !!billing.error || source.loading ||
              targets.loading ||
              history.loading ||
              !!source.error ||
              !!targets.error ||
              !!history.error)),
      }}
      onCancel={leave.cancel}
      closable={!busy}
      maskClosable={!busy}
      cancelButtonProps={{ disabled: busy }}
    >
      {!validIntent&&<Alert type="warning" showIcon title="Đăng ký đã thay đổi" description="Thao tác này không còn phù hợp với trạng thái hiện tại. Đóng cửa sổ và kiểm tra lại đăng ký."/>}
      {review&&<Alert style={{marginBottom:16}} type={intent==='drop'?'warning':'info'} showIcon title="Kiểm tra ảnh hưởng trước khi xác nhận" description={<><p>{definition.impact}</p><p>{record.classCode+' · '+record.className}{target?' → '+target.code+' · '+target.name:''}</p>{studyStatus==='RESERVED'&&<p>Ngày dự kiến trở lại: {review.expectedReturnDate?.format('DD/MM/YYYY')}</p>}{mode==='transfer'&&billing.data&&<p>Học phí ghi danh gốc: {money(billing.data.tuitionFee)} · Giữ khoản học phí hiện tại</p>}<p>Lý do: {review.reason}</p><Button disabled={busy||uncertain} onClick={()=>setReview(null)}>Chỉnh sửa</Button></>}/>}
      {error && (
        <Alert
          type="error"
          showIcon
          title={error}
          style={{ marginBottom: 16 }}
        />
      )}
      <Typography.Paragraph>
        <strong>{record.studentName}</strong> · {record.classCode} ·{" "}
        {record.className}
      </Typography.Paragraph>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        title="Ảnh hưởng của thao tác"
        description={definition.impact}
      />
      <Form
        name="enrollmentAction"
        style={{display:review?"none":undefined}}
        onValuesChange={() => {
          leave.changed();
        }}
        form={form}
        layout="vertical"
        initialValues={{
          studyStatus: definition.status,
          expectedReturnDate: record.expectedReturnDate
            ? dayjs(record.expectedReturnDate)
            : undefined,
        }}
        disabled={busy}
        onFinish={values=>setReview(values)}
      >
        {mode === "status" ? <Form.Item name="studyStatus" hidden><Input/></Form.Item> : (
          <>
            <LoadError error={billing.error} reload={billing.reload}/><LoadError error={source.error} reload={source.reload} />
            <LoadError error={targets.error} reload={targets.reload} />
            <LoadError error={history.error} reload={history.reload} />
            <Form.Item
              name="newClassId"
              label="Lớp đích"
              rules={[{ required: true, message: "Chọn lớp đích." }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                loading={targets.loading}
                options={targets.data
                  ?.filter(
                    (c) =>
                      c.id !== record.classId &&
                      c.branchId === record.branchId &&
                      c.courseId === source.data?.schoolClass.courseId,
                  )
                  .map((c) => ({
                    value: c.id,
                    disabled:
                      c.status === "FINISHED" ||
                      c.full ||
                      !!existingClassEnrollment(history.data ?? [], c.id),
                    label: `${c.code} · ${c.name} (${c.currentSize}/${c.maxSize})${c.status === "FINISHED" ? " — Đã kết thúc" : c.full ? " — Đủ chỗ" : existingClassEnrollment(history.data ?? [], c.id) ? " — Đã có đăng ký" : ""}`,
                  }))}
              />
            </Form.Item>
            {target && (
              <Descriptions
                column={1}
                size="small"
                items={[
                  {
                    key: "teacher",
                    label: "Giáo viên",
                    children: target.teacherName,
                  },
                  { key: "room", label: "Phòng", children: target.roomName },
                  {
                    key: "date",
                    label: "Thời gian",
                    children: `${displayDate(target.startDate, false)} — ${displayDate(target.endDate, false)}`,
                  },
                ]}
              />
            )}
            {billing.data && (
              <Typography.Paragraph>
                Giá ghi danh gốc:{" "}
                <strong>{money(billing.data.tuitionFee)}</strong> · Đăng ký tính
                phí #{billing.data.enrollmentId}
              </Typography.Paragraph>
            )}
          </>
        )}
        {mode === "status" && studyStatus === "RESERVED" && (
          <Form.Item
            name="expectedReturnDate"
            label="Dự kiến học lại"
            rules={[{ required: true, message: "Chọn ngày dự kiến học lại." }]}
          >
            <DatePicker
              aria-label="Dự kiến học lại"
              format="DD/MM/YYYY"
              minDate={dayjs(businessDate()).add(1, "day")}
            />
          </Form.Item>
        )}
        <Form.Item
          name="reason"
          label="Lý do thay đổi"
          rules={[
            {
              required: true,
              whitespace: true,
              min: 3,
              max: 500,
              message: "Nhập lý do từ 3 đến 500 ký tự.",
            },
          ]}
        >
          <Input.TextArea
            aria-label="Lý do thay đổi đăng ký"
            maxLength={500}
            showCount
            rows={3}
          />
        </Form.Item>
      </Form>
      {needsGate && targetId && (
        <EnrollmentPlacement
          key={record.id + ":" + record.version + ":" + targetId + ":" + mode}
          context={{
            studentId: record.studentId,
            classId: targetId,
            intent: mode === "transfer" ? "TRANSFER" : "RESUME",
            sourceEnrollmentId: record.id,
          }}
          onState={gateChanged}
        />
      )}
      {uncertain && (
        <Alert
          type="warning"
          title="Chưa rõ kết quả lưu. Kiểm tra đăng ký và đề nghị trước khi gửi lại."
          action={<>
            <Button loading={busy} onClick={() => void recover()}>
              Kiểm tra kết quả đã lưu
            </Button><Button disabled={busy} onClick={onClose}>Đóng, kiểm tra sau</Button></>
          }
        />
      )}
    </Modal>
  );
}

export default function EnrollmentActions(props: {
  record: EnrollmentDto;
  mode: "status" | "transfer";
  intent:EnrollmentIntent;
  onClose: () => void;
  onSaved: (record: EnrollmentDto) => void;
}) {
  const r = useRemoteResource(enrollmentService.detail, {
    id: props.record.id,
  });
  return r.data ? (
    <EnrollmentActionForm {...props} record={r.data} />
  ) : (
    <Modal
      open
      title="Tải đăng ký mới nhất"
      footer={null}
      onCancel={props.onClose}
    >
      <LoadError error={r.error} reload={r.reload} />
      {r.loading && "Đang tải…"}
    </Modal>
  );
}
