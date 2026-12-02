import GradeWorkspaceTabs from '../../components/Common/Evaluation/GradeWorkspaceTabs';
import {gradingService} from '../../services/gradingService';
import {gradeView} from '../../utils/teachingJourney';
import GradingWorkspace from "../../components/Common/Evaluation/GradingWorkspace";
import {ContextLink} from '../../components/Common/ContextLink';
import StudentPublicationPanel from "./StudentPublicationPanel";
import FinalResultPanel from "../../components/Common/Evaluation/FinalResultPanel";
import EvaluationWorkspace from "../../components/Common/Evaluation/EvaluationWorkspace";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Drawer,
  Input,
  Select,
  Space,
  Table,
  Tag,
} from "antd";
import {
  ManagementLayout,
  Filters,
} from "../../components/Layout/ManagementLayout";
import { BranchFilter, LoadError } from "../../components/Common/Academic";
import { useAuth } from "../../hooks/useAuth";
import { useBranches } from "../../hooks/useBranches";
import { useRemoteResource } from "../../hooks/useRemoteResource";
import { classService } from "../../services/academicService";
import { examService, gradeService } from "../../services/teachingService";
import { businessDate } from "../../utils/academic";
import { positiveId } from "../../utils/admissions";
import { gradeRoster, isTeachingManager } from "../../utils/teaching";
import { displayDate } from "../../utils/display";
import GradeForm from "./GradeForm";
import type { GradeDto } from "../../types/teaching";
type Row = ReturnType<typeof gradeRoster>[number];
export default function GradeManagement() {
  const { user } = useAuth();
  const admin = isTeachingManager(user?.role);
  const { message } = App.useApp();
  const branches = useBranches();
  const [params, setParams] = useSearchParams();
  const classId = positiveId(params.get("classId")) ?? null;
  const examId = positiveId(params.get("examId")) ?? null;
  const branchId = positiveId(params.get("branchId"));
  const updateScope = (
    values: Record<string, string | undefined>,
    clearKeys: string[] = [],
  ) =>
    setParams((p) => {
      const n = new URLSearchParams(p);
      for (const k of clearKeys) n.delete(k);
      for (const [k, v] of Object.entries(values)) {
        if (v === undefined) n.delete(k);
        else n.set(k, v);
      }
      return n;
    });
  const classes = useRemoteResource(classService.all, { branchId });
  const binding = useRemoteResource(gradingService.binding, {classId});
  const bound=!!binding.data;
  const view=gradeView(params.get("view"),examId,bound);
  const scopeReady=!binding.loading&&!binding.error;
  const legacy=scopeReady&&view==="grades";
  const exams = useRemoteResource(examService.forClass, { classId:scopeReady&&!bound?classId:null });
  const selected = useRemoteResource(examService.detail, { id: legacy?examId:null });
  const valid = legacy && selected.data?.classId === classId;
  const grades = useRemoteResource(gradeService.list, {
    examId: valid ? examId : null,
  });
  const students = useRemoteResource(examService.roster, {
    id: valid ? examId : null,
  });
  const [evaluationRevision, setEvaluationRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [historyGrade, setHistoryGrade] = useState<GradeDto | null>(null);
  const history = useRemoteResource(gradeService.history, {
    id: historyGrade?.id ?? null,
  });
  const rows = gradeRoster(
    students.data?.students ?? [],
    grades.data ?? [],
  ).filter((r) => r.studentName.toLowerCase().includes(search.toLowerCase()));
  const historyRecord =
    grades.data?.find((g) => g.id === historyGrade?.id) ?? historyGrade;
  const loading = grades.loading || students.loading || selected.loading;
  return (
    <ManagementLayout
      title={admin ? "Bảng điểm & đánh giá" : "Bảng điểm"}
      description="Chọn lớp để nhập kết quả, gửi duyệt và theo dõi công bố."
      actions={
        <Button
          onClick={() => {
            binding.reload();
            exams.reload();
            selected.reload();
            grades.reload();
            students.reload();
            setEvaluationRevision((v) => v + 1);
            history.reload();
          }}
        >
          Tải lại
        </Button>
      }
    >
      <Card>
        <Filters>
          <BranchFilter
            branches={branches.data}
            loading={branches.loading}
            value={branchId}
            onChange={(id) => {
              updateScope({ branchId: id ? String(id) : undefined }, [
                "classId",
                "examId",
                "enrollmentId",
                "view",
              ]);
            }}
          />
          <Select
            className="filter"
            style={{ minWidth: 280 }}
            placeholder="Chọn lớp"
            allowClear
            showSearch
            optionFilterProp="label"
            value={classId ?? undefined}
            loading={classes.loading}
            options={classes.data?.map((c) => ({
              value: c.id,
              label: c.code + " · " + c.name,
            }))}
            onChange={(id: number | undefined) =>
              updateScope({ classId: id ? String(id) : undefined }, [
                "examId",
                "enrollmentId",
                "view",
              ])
            }
          />
          {legacy && !bound && <Select
            className="filter"
            style={{ minWidth: 280 }}
            placeholder="Chọn bài kiểm tra"
            allowClear
            showSearch
            optionFilterProp="label"
            disabled={!classId}
            value={examId ?? undefined}
            loading={exams.loading}
            options={exams.data?.map((e) => ({
              value: e.id,
              label: e.name + " · " + e.examDate,
            }))}
            onChange={(id: number | undefined) =>
              updateScope({examId:id?String(id):undefined,view:'grades'})
            }
          />}
        </Filters>
        <LoadError error={classes.error} reload={classes.reload} />
        <LoadError error={binding.error} reload={binding.reload} />
        <LoadError error={exams.error} reload={exams.reload} />
        {!classId ? (
          <Alert type="info" showIcon title="Chọn lớp để xem bảng điểm" />
        ) : !scopeReady ? (
          <Alert type="info" showIcon title={binding.loading?"Đang kiểm tra quy chế của lớp…":"Chưa xác minh được quy chế; hãy tải lại trước khi chọn bảng điểm."}/>
        ) : (
          <>
          {bound&&view!=="schemes"&&<Space wrap style={{marginBottom:16}}>
            <Button onClick={()=>updateScope({view:'schemes'},['examId','enrollmentId'])}>Về bảng điểm của lớp</Button>
            {view==='grades'&&<Tag>Bản gốc để đối chiếu</Tag>}
          </Space>}
          <GradeWorkspaceTabs key={classId} bound={bound} hasLegacy={!!exams.data?.length}
            activeKey={view}
            onChange={(view) =>
              setParams((p) => {
                const n = new URLSearchParams(p);
                n.set("view", view);
                return n;
              })
            }
            items={[
              {key:"schemes",label:"Quy chế & bảng điểm",children:<GradingWorkspace key={classId} revision={evaluationRevision} classId={classId} schoolClass={classes.data?.find(c=>c.id===classId)}/>},
              {
                key: "final",
                label: "Hồ sơ chốt khóa",
                children: (
                  <FinalResultPanel
                    key={classId}
                    classId={classId}
                    revision={evaluationRevision}
                    archive={bound}
                  />
                ),
              },
              {
                key: "grades",
                label: "Điểm trước chuyển đổi",
                children: (
                  <>
                    {!bound && valid && examId && <StudentPublicationPanel key={examId+"-"+evaluationRevision} examId={examId}/>}
                    <LoadError
                      error={selected.error}
                      reload={selected.reload}
                    />
                    <LoadError error={grades.error} reload={grades.reload} />
                    <LoadError
                      error={students.error}
                      reload={students.reload}
                    />
                    {examId && !selected.loading && selected.data && !valid && (
                      <Alert
                        type="error"
                        title="Bài kiểm tra không thuộc lớp đang chọn"
                      />
                    )}
                    {!examId ? (
                      <Alert
                        type="info"
                        showIcon
                        title="Chọn bài kiểm tra. Học viên chưa nhập điểm được để trống."
                      />
                    ) : (
                      valid && (
                        <>
                          <Alert
                            type="info"
                            showIcon
                            style={{ marginBottom: 16 }}
                            title={
                              students.data?.frozen
                                ? "Danh sách dự thi đã chốt"
                                : "Danh sách dự thi theo ngày " +
                                  selected.data!.examDate
                            }
                            description={
                              students.data?.frozen
                                ? "Đã chốt khi bắt đầu nhập điểm bởi " +
                                  students.data.frozenByName +
                                  ". Bảo lưu/chuyển lớp sau đó không làm mất học viên dự thi."
                                : "Danh sách lấy theo khoảng học tại ngày thi, không theo trạng thái hiện tại. Lưu điểm đầu tiên sẽ chốt danh sách; chưa đến ngày thi chỉ được xem."
                            }
                          />
                          <Space wrap style={{ marginBottom: 16 }}>
                            <Tag>Thang điểm: {selected.data!.maxScore}</Tag>
                            <Tag>
                              Trọng số gợi ý của bài: {selected.data!.weight}
                            </Tag>
                            <ContextLink to={"/exams?classId=" + classId}>
                              Quản lý bài kiểm tra
                            </ContextLink>
                          </Space>
                          <Input.Search
                            placeholder="Tìm học viên trong lớp"
                            allowClear
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ maxWidth: 360, marginBottom: 16 }}
                          />
                          <Table<Row>
                            rowKey="studentId"
                            loading={loading}
                            dataSource={rows}
                            scroll={{ x: 1100 }}
                            columns={[
                              { title: "Học viên",fixed:"left",width:220, dataIndex: "studentName" },
                              {
                                title: "Danh sách dự thi",
                                dataIndex: "active",
                                render: (v) => (
                                  <Tag color={v ? "green" : "default"}>
                                    {v ? "Có trong danh sách" : "Điểm lịch sử"}
                                  </Tag>
                                ),
                              },
                              {
                                title: "Điểm",
                                key: "score",
                                render: (_, r) =>
                                  r.grade
                                    ? r.grade.score +
                                      " / " +
                                      selected.data!.maxScore
                                    : "Chưa nhập",
                              },
                              {
                                title: "Ghi chú nội bộ",
                                key: "comment",
                                render: (_, r) => r.grade?.comment || "—",
                              },
                              {
                                title: "Người nhập",
                                key: "by",
                                render: (_, r) => r.grade?.enteredByName || "—",
                              },
                              {
                                title: "Thao tác",
                                key: "actions",
                                fixed: "right",
                                width: 220,
                                render: (_, r) => (
                                  <Space wrap>
                                    {!bound&&((admin && r.grade) ||
                                      (!admin &&
                                        r.active &&
                                        selected.data!.examDate <=
                                          businessDate())) && (
                                      <Button
                                        size="small"
                                        type="primary"
                                        disabled={
                                          loading ||
                                          !!students.error ||
                                          !!grades.error
                                        }
                                        onClick={() => setEditing(r)}
                                      >
                                        {admin
                                          ? "Hiệu chỉnh"
                                          : r.grade
                                            ? "Cập nhật"
                                            : "Nhập điểm"}
                                      </Button>
                                    )}
                                    {r.grade && (
                                      <Button
                                        size="small"
                                        onClick={() =>
                                          setHistoryGrade(r.grade!)
                                        }
                                      >
                                        Lịch sử
                                      </Button>
                                    )}
                                  </Space>
                                ),
                              },
                            ]}
                          />
                        </>
                      )
                    )}
                  </>
                ),
              },
              {
                key: "evaluation",
                label: "Quy tắc điểm trước chuyển đổi",
                children: (
                  <EvaluationWorkspace
                    key={classId}
                    classId={classId}
                    revision={evaluationRevision}
                  />
                ),
              },
            ]}
          />
          </>
        )}
      </Card>
      {!bound && editing && valid && selected.data && (
        <GradeForm
          exam={selected.data}
          studentId={editing.studentId}
          studentName={editing.studentName}
          grade={editing.grade}
          onClose={() => setEditing(null)}
          onSaved={(g) => {
            setEditing(null);
            grades.reload();
            students.reload();
            setEvaluationRevision((v) => v + 1);
            if (historyGrade?.id === g.id) setHistoryGrade(g);
            history.reload();
            message.success("Đã lưu điểm.");
          }}
        />
      )}
      <Drawer
        open={historyGrade !== null}
        title="Lịch sử điểm"
        size={800}
        onClose={() => setHistoryGrade(null)}
      >
        {historyRecord && (
          <Descriptions
            column={1}
            bordered
            items={[
              {
                key: "student",
                label: "Học viên",
                children: historyRecord.studentName,
              },
              {
                key: "score",
                label: "Điểm hiện tại",
                children: historyRecord.score,
              },
              {
                key: "author",
                label: "Người nhập ban đầu",
                children: historyRecord.enteredByName,
              },
              {
                key: "entered",
                label: "Thời gian nhập",
                children: displayDate(historyRecord.enteredAt),
              },
              {
                key: "modified",
                label: "Người sửa gần nhất",
                children: historyRecord.lastModifiedByName || "—",
              },
              {
                key: "reason",
                label: "Lý do gần nhất",
                children: historyRecord.modificationReason || "—",
              },
            ]}
          />
        )}
        <LoadError error={history.error} reload={history.reload} />
        <Table
          rowKey={(_, i) => String(i)}
          style={{ marginTop: 16 }}
          loading={history.loading}
          dataSource={history.data ?? []}
          scroll={{ x: 700 }}
          columns={[
            { title: "Điểm cũ", dataIndex: "oldScore" },
            { title: "Điểm mới", dataIndex: "newScore" },
            { title: "Người sửa", dataIndex: "modifiedByName" },
            {
              title: "Thời gian",
              dataIndex: "modifiedAt",
              render: (v: string) => displayDate(v),
            },
            {
              title: "Lý do",
              dataIndex: "reason",
              render: (v: string | null) => v || "—",
            },
          ]}
        />
      </Drawer>
    </ManagementLayout>
  );
}
