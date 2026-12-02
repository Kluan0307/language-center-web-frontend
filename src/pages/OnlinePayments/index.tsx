import {managementClasses} from '../../services/managementOptions';
import {effectiveBranch,scopeLabel as managementScopeLabel} from '../../utils/managementScope';
import { ContextLink } from '../../components/Common/ContextLink';

import type { ManagedOrder } from '../../services/onlineManagementService';
import { readOnlineQuery, patchOnlineQuery } from './query';
import { RefreshCw } from 'lucide-react';
import { StateView } from '../../components/Common/ManagementViews';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Descriptions, Drawer, Input, Select, Space, Table, Tag, Typography } from 'antd';
import { api } from '../../api/axiosInstance';
import { useAuth } from '../../hooks/useAuth';
import { useBranches } from '../../hooks/useBranches';
import { useRemoteResource } from '../../hooks/useRemoteResource';
import { ManagementLayout, Filters } from '../../components/Layout/ManagementLayout';
import { BranchFilter, LoadError } from '../../components/Common/Academic';

import { displayDate } from '../../utils/display';
import type { PageResponse } from '../../types/api';
type Order = ManagedOrder;
const labels: Record<string, string> = { CREATED: 'Đang khởi tạo', PENDING: 'Chờ xác nhận', SUCCEEDED: 'Đã ghi nhận phiếu', FAILED: 'Không thành công', EXPIRED: 'Hết hạn', REVIEW_REQUIRED: 'Cần đối soát' };
function money(s: string) { const [whole, fraction = '00'] = s.split('.'); return whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (fraction === '00' ? '' : ',' + fraction) + ' đ'; }
const service = { async list(p: {
        page: number;
        size: number;
        state?: string;
        branchId?: number;allAssigned?:boolean;
        keyword?: string;
        studentId?: number;
        classId?: number;
        tuitionId?: number;
        receiptId?: number;
    }, signal?: AbortSignal) { return (await api.get<PageResponse<Order>>('/finance/payment-orders', { params: p, signal })).data; }, async detail(p: {
        id: string | null;
    }, signal?: AbortSignal) { return p.id ? (await api.get<Order>('/finance/payment-orders/' + p.id, { signal })).data : null; } };
export default function OnlinePayments() {
    const { user } = useAuth();
    const branches = useBranches();
    const [params, setParams] = useSearchParams();
    const id = params.get('orderId');
    const parsed = readOnlineQuery(params);
    const [search, setSearch] = useState(parsed.keyword ?? '');
    useEffect(() => setSearch(parsed.keyword ?? ''), [parsed.keyword]);
    const allAssigned=user?.role==='ADMIN'&&params.get('allAssigned')==='true';
 const query = {allAssigned:allAssigned||undefined, page: parsed.page, size: parsed.size, state: parsed.state, keyword: parsed.keyword, studentId: parsed.studentId, classId: parsed.classId, tuitionId: parsed.tuitionId, receiptId: parsed.receiptId, branchId: allAssigned?undefined:effectiveBranch(user,parsed.branchId) };
    const update = (patch: Record<string, string | number | undefined>) => setParams(p => patchOnlineQuery(p, patch));
    const list = useRemoteResource(service.list, query), detail = useRemoteResource(service.detail, { id });
    const scope = managementScopeLabel(user,branches.data,query.branchId,allAssigned);
    const classes = useRemoteResource(managementClasses, { branchId: query.branchId,allAssigned,branchIds:user?.branchIds });
    function refresh() { list.reload(); detail.reload(); }
    const show = (id: string) => update({ orderId: id });
    return <ManagementLayout title="Lịch sử giao dịch thử nghiệm" description="Tra cứu giao dịch VNPAY đã lưu." scopeLabel={scope} actions={<Button icon={<RefreshCw size={16}/>} onClick={refresh}>Cập nhật</Button>}>
 
 <Card>
 <Filters><Input.Search className="search" aria-label="Tìm giao dịch" placeholder="Học viên, lớp, mã giao dịch" value={search} maxLength={120} allowClear enterButton onChange={e => {
                        setSearch(e.target.value);
                        if (!e.target.value)
                            update({ keyword: undefined, page: 0 });
                    }} onSearch={value => update({ keyword: value.trim() || undefined, page: 0 })}/><BranchFilter branches={branches.data} loading={branches.loading} value={query.branchId} onChange={branchId => update({ branchId, classId: undefined, page: 0, orderId: undefined })}/>
 <Select aria-label="Trạng thái giao dịch" allowClear placeholder="Tất cả trạng thái" value={query.state} options={Object.entries(labels).map(([value, label]) => ({ value, label }))} style={{ minWidth: 220 }} onChange={state => update({ state, page: 0 })}/>
 <Select className="filter" aria-label="Lọc lớp giao dịch" allowClear showSearch optionFilterProp="label" placeholder="Tất cả lớp gốc" loading={classes.loading} value={query.classId} options={classes.data?.map(c => ({ value: c.id, label: c.code + ' · ' + c.name }))} onChange={classId => update({ classId, page: 0 })}/>
 {(query.state || query.branchId || query.keyword || query.studentId || query.tuitionId || query.receiptId || query.classId) && <Button type="text" onClick={() => { setSearch(''); update({ state: undefined, branchId: undefined, keyword: undefined, studentId: undefined, tuitionId: undefined, receiptId: undefined, classId: undefined, page: 0 }); }}>Xóa bộ lọc</Button>}
 </Filters>
 <LoadError error={classes.error} reload={classes.reload}/>
 <LoadError error={list.error} reload={list.reload}/>
 {!list.error && <><Space wrap style={{ marginBottom: 16 }}><Typography.Text type="secondary">{list.loading ? 'Đang cập nhật…' : (list.data?.totalElements ?? 0) + ' giao dịch'}</Typography.Text>{query.state && <Tag closable onClose={() => update({ state: undefined, page: 0 })}>{labels[query.state]}</Tag>}<Typography.Text type="secondary">Dữ liệu từ môi trường thử nghiệm.</Typography.Text></Space>
 <Table<Order> rowKey="id" loading={list.loading} dataSource={list.data?.content ?? []} scroll={{ x: 1100 }} locale={{ emptyText: <StateView title="Không có đơn phù hợp" description="Kiểm tra bộ lọc hoặc giao dịch từ ứng dụng học viên."/> }} pagination={{ current: query.page + 1, pageSize: query.size, total: list.data?.totalElements, showSizeChanger: true, pageSizeOptions: [10, 20, 50], onChange: (page, size) => update({ page: page - 1, size }) }} columns={[
                            { title: 'Giao dịch', dataIndex: 'id', width: 180, render: (v: string, o) => <Space orientation="vertical" size={2}><Button type="link" title={v} style={{ padding: 0 }} onClick={() => show(v)}>{'GD-' + v.slice(0, 8).toUpperCase()}</Button><Typography.Text type="secondary">Học phí #{o.tuitionId}</Typography.Text></Space> },
                            { title: 'Học viên / lớp', width: 240, render: (_, o) => <Space orientation="vertical" size={2}><ContextLink to={'/students?studentId=' + o.studentId}>{o.studentName ?? 'Học viên #' + o.studentId}</ContextLink><Typography.Text>{o.className ?? 'Chưa có thông tin lớp'}</Typography.Text><Typography.Text type="secondary">{o.courseName ?? ''}</Typography.Text></Space> },
                            { title: 'Số tiền', dataIndex: 'amount', align: 'right', width: 170, render: (v: string) => <Typography.Text strong style={{ fontVariantNumeric: 'tabular-nums' }}>{money(v)}</Typography.Text> },
                            { title: 'Kết quả', render: (_, o) => <Space orientation="vertical" size={4}><Tag color={o.state === 'SUCCEEDED' ? 'success' : o.state === 'FAILED' ? 'error' : o.state === 'PENDING' ? 'processing' : 'default'}>{labels[o.state] ?? o.state}</Tag>{o.reviewRequired && <Tag color="warning">Cần kiểm tra thêm</Tag>}</Space> },
                            { title: 'Tạo lúc', dataIndex: 'createdAt', render: (v: string) => displayDate(v) },
                            { title: 'Môi trường', dataIndex: 'environment', render: v => <Typography.Text type="secondary">{v === 'PROTOCOL_TEST' ? 'Mô phỏng cục bộ' : 'VNPAY sandbox'}</Typography.Text> },
                            { title: '', width: 84, render: (_, o) => <Button size="small" aria-label={'Xem giao dịch ' + o.id} onClick={() => show(o.id)}>Xem</Button> }
                        ]}/></>}
 </Card>
 <Drawer open={!!id} title="Chi tiết giao dịch" size={640} onClose={() => update({ orderId: undefined })}><LoadError error={detail.error} reload={detail.reload}/>{detail.loading && <Typography.Paragraph role="status">Đang tải giao dịch…</Typography.Paragraph>}{detail.data && <Workspace key={detail.data.id} order={detail.data}/>}</Drawer>
 </ManagementLayout>;
}
function Workspace({order}: {order:Order}) {
    const branch='&branchId='+order.branchId;
    return <Space orientation="vertical" size={16} style={{width:'100%'}}>
        <Alert type="warning" showIcon title="Giao dịch thử nghiệm" description="Tra cứu để đối chiếu hồ sơ đã lưu."/>
        <Descriptions bordered column={1} size="small" items={[
            {key:'id',label:'Mã giao dịch',children:order.id},
            {key:'environment',label:'Môi trường',children:order.environment==='PROTOCOL_TEST'?'Mô phỏng cục bộ':'VNPAY sandbox'},
            {key:'amount',label:'Số tiền',children:money(order.amount)},
            {key:'state',label:'Trạng thái',children:labels[order.state]??order.state},
            {key:'created',label:'Tạo lúc',children:displayDate(order.createdAt)},
        ]}/>
        <ContextLink to={'/tuition?tuitionId='+order.tuitionId+branch}>Mở khoản học phí liên quan</ContextLink>
        {order.receiptId&&<ContextLink to={'/payments?paymentId='+order.receiptId+branch}>Mở phiếu thu liên quan</ContextLink>}
    </Space>;
}
