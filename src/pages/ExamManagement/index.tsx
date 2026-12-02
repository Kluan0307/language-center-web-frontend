import {scopeLabel as pageScopeLabel} from '../../utils/managementScope';
import {ContextLink} from '../../components/Common/ContextLink';
import {useListQuery} from '../../hooks/useListQuery';
import TableActions from '../../components/Common/TableActions';
import EvaluationWorkspace from "../../components/Common/Evaluation/EvaluationWorkspace";
import { useState } from "react";
import { Alert, App, Button, Card, Select, Table, Typography } from "antd";
import {
  ManagementLayout,
  Filters,
} from "../../components/Layout/ManagementLayout";
import { BranchFilter, LoadError } from "../../components/Common/Academic";
import { useAuth } from "../../hooks/useAuth";
import { useBranches } from "../../hooks/useBranches";
import { useRemoteResource } from "../../hooks/useRemoteResource";
import { classService } from "../../services/academicService";
import { examService } from "../../services/teachingService";
import {gradingService} from '../../services/gradingService';
import { getErrorMessage } from "../../utils/apiErrors";
import { displayDate } from "../../utils/display";
import {classHref} from '../../utils/teachingJourney';
import ExamForm from "./ExamForm";
import type { ExamDto, ExamQuery } from "../../types/teaching";
async function load(
  { query, enabled }: { query: ExamQuery; enabled: boolean },
  signal?: AbortSignal,
) {
  return enabled ? examService.list(query, signal) : null;
}
export default function ExamManagement() {
  const { user } = useAuth();
  const { message } = App.useApp();
  const branches = useBranches();
  const [query, setQuery] = useListQuery<ExamQuery>([]);
  const { classId } = query;
  const binding = useRemoteResource(gradingService.binding, {classId:classId??null});
  const classes = useRemoteResource(classService.all, {
    branchId: query.branchId,
  });
  const list = useRemoteResource(load, {
    query: { ...query, classId },
    enabled: user?.role !== "TEACHER" || !!classId,
  });
  const [form, setForm] = useState<{ editing: ExamDto | null } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  async function remove(exam: ExamDto) {
    if (busyId !== null) return;
    setBusyId(exam.id);
    try {
      await examService.remove(exam.id);
      list.reload();
      message.success("Đã xóa bài kiểm tra.");
    } catch (e) {
      message.error(getErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  }
  return (
    <ManagementLayout scopeLabel={pageScopeLabel(user,branches.data,query.branchId,false)}
      title="Bài kiểm tra"
      description="Quản lý bài kiểm tra theo lớp, ngày kiểm tra, thang điểm và trọng số."
      actions={
        <>
          <Button onClick={list.reload} loading={list.loading}>
            Tải lại
          </Button>
          <Button
            type="primary"
            disabled={
              classes.loading || !!classes.error || !classes.data?.length || !!binding.data || (!!classId&&binding.loading)
            }
            onClick={() => setForm({ editing: null })}
          >
            Thêm bài kiểm tra
          </Button>
        </>
      }
    >
      <LoadError error={list.error} reload={list.reload} />
      {classId&&binding.data&&<Alert type="info" showIcon title={'Lớp dùng quy chế '+binding.data.name}
        description="Tạo bài theo buổi học, nhập kết quả và gửi duyệt trong mục Đánh giá theo quy chế."
        action={<ContextLink to={'/grades?classId='+classId+'&view=schemes'}><Button type="primary">Mở đánh giá</Button></ContextLink>}/>}
      <Card>
        <Filters>
          <BranchFilter
            branches={branches.data}
            loading={branches.loading}
            value={query.branchId}
            onChange={(branchId) => {
              setQuery((q) => ({ ...q, branchId, classId: undefined, page: 0 }));
            }}
          />
          <Select
            className="filter"
            style={{ minWidth: 320 }}
            placeholder={
              user?.role === "TEACHER"
                ? "Chọn lớp được phân công"
                : "Tất cả lớp"
            }
            allowClear
            showSearch
            optionFilterProp="label"
            loading={classes.loading}
            value={classId}
            options={classes.data?.map((c) => ({
              value: c.id,
              label: c.code + " · " + c.name,
            }))}
            onChange={(id: number | undefined) => {
              setQuery((q) => ({ ...q, classId: id, page: 0 }));
            }}
          />
          <Typography.Text type="secondary">
            {list.loading?'Đang tải…':list.error?'—':list.data?.totalElements??'—'} bài kiểm tra
          </Typography.Text>
        </Filters>
        <LoadError error={classes.error} reload={classes.reload} />
        {user?.role === "TEACHER" && !classId ? (
          <Alert
            type="info"
            showIcon
            title="Chọn lớp của bạn để xem bài kiểm tra"
          />
        ) : (
          (!list.error&&<Table<ExamDto>
            rowKey="id"
            loading={list.loading}
            dataSource={list.data?.content ?? []}
            scroll={{ x: 1100 }}
            columns={[
              { title: "Tên", dataIndex: "name" },
              {
                title: "Lớp",
                dataIndex: "classId",
                render: (id) =>
                  classes.data?.find((c) => c.id === id)?.name || "#" + id,
              },
              { title: "Loại", dataIndex: "examType" },
              {
                title: "Buổi kiểm tra",
                dataIndex: "examDate",
                render: (v: string, exam) => exam.classSessionId
                  ? <ContextLink to={classHref(user?.role==='TEACHER'?'/my-schedule':'/schedule',
                    {id:exam.classId,branchId:exam.branchId},v)+'&sessionId='+exam.classSessionId}>{displayDate(v,false)}</ContextLink>
                  : displayDate(v,false),
              },
              { title: "Trọng số gợi ý", dataIndex: "weight" },
              { title: "Điểm tối đa", dataIndex: "maxScore" },
              {
                title: "Thao tác",
                key: "actions",
                fixed: "right",
                width: 160,
                render: (_, e) => binding.data && e.classId===classId ? (
                  <Typography.Text type="secondary">Bản gốc để đối chiếu</Typography.Text>
                ) : (
                  <TableActions items={[
    {
        key: "action-1", label: "Sửa", onClick: () => setForm({
            editing: e
        })
    },
    {
        key: "action-2", label: "Xóa", loading: busyId === e.id, danger: true, disabled: (busyId !== null), confirm: {
            title: "Xóa bài kiểm tra chưa có điểm?", okText: "Xóa", cancelText: "Hủy", content: undefined, okButtonProps: {
                danger: true
            }, onOk: () => remove(e)
        }
    }
]}><ContextLink to={"/grades?classId=" + e.classId + "&examId=" + e.id}>
                      <Button size="small" type="primary">
                        Bảng điểm
                      </Button>
                    </ContextLink></TableActions>
                ),
              },
            ]}
            pagination={{
              current: query.page + 1,
              pageSize: query.size,
              total: list.data?.totalElements ?? 0,
              showSizeChanger: true,
              onChange: (page, size) =>
                setQuery((q) => ({
                  ...q,
                  page: size !== q.size ? 0 : page - 1,
                  size,
                })),
            }}
          />)
        )}
      </Card>
      {classId && !binding.loading && !binding.error && !binding.data && (
        <Card title="Quy tắc đánh giá của lớp">
          <EvaluationWorkspace key={classId} classId={classId} policyOnly />
        </Card>
      )}
      {form && (
        <ExamForm
          editing={form.editing}
          classes={classes.data ?? []}
          classId={classId}
          onClose={() => setForm(null)}
          onSaved={(exam) => {
            setForm(null);
            setQuery((q) => ({ ...q, classId: exam.classId, page: 0 }));
            list.reload();
            message.success("Đã lưu bài kiểm tra.");
          }}
        />
      )}
    </ManagementLayout>
  );
}
