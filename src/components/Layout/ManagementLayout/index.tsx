import ManagementWorkQueue,{isWorkQueue} from '../../Common/ManagementWorkQueue';
import {useSearchParams} from 'react-router-dom';
import {listBranch} from '../../../utils/managementScope';
import AssignedScopeBanner from '../../Common/AssignedScopeBanner';
import {ReturnLink} from '../../Common/ContextLink';
import type { ReactNode } from 'react';
import { Space, Tag, Typography } from 'antd';
import Sidebar from '../Sidebar';
import { useAuth } from '../../../hooks/useAuth';
import { branchService } from '../../../services/branchService';
import { useRemoteResource } from '../../../hooks/useRemoteResource';
import { PageHeader } from './PageHeader';
import * as S from './ManagementLayout.styles';

async function loadScope({ id }: { id: number | null }, signal?: AbortSignal) {
  return id ? branchService.get(id, signal) : null;
}
export function ManagementLayout({ title, description, actions, children, scopeLabel, backNavigation=true }: {
  title: string; description: string; actions?: ReactNode; children: ReactNode; scopeLabel?: string;backNavigation?:boolean;
}) {
  const { user } = useAuth();
  const [params]=useSearchParams();
  const scopeId=listBranch(user?.role,user?.branchId,user?.branchIds??[],params.get('branchId'));
  const filtered=scopeId!==user?.branchId&&params.has('branchId');
  const branch = useRemoteResource(loadScope, { id: scopeId });
  return <S.Container>
    <Sidebar />
    <S.Main>
      <PageHeader title={title} description={description} actions={isWorkQueue(params.get('workQueue'))?undefined:actions} scope={
          <Space size={8} wrap>
            <Typography.Text type="secondary" style={{fontSize:12}}>{scopeLabel||filtered?'Phạm vi danh sách':'Phạm vi tài khoản'}</Typography.Text>
            <Tag>{scopeLabel ?? (user?.role === 'SUPER_ADMIN' && !filtered ? 'Toàn hệ thống'
              : branch.data ? `${branch.data.code} · ${branch.data.name}`
              : `Chi nhánh #${user?.branchId ?? '—'}`)}</Tag>
            {filtered&&user?.branchId&&<Typography.Text type="secondary" style={{fontSize:12}}>Chi nhánh đang làm việc: #{user.branchId}</Typography.Text>}
            {branch.data?.status === 'INACTIVE' && <Tag color="orange">Chi nhánh ngừng hoạt động</Tag>}
          </Space>
      } />
      {backNavigation&&<ReturnLink/>}
      <AssignedScopeBanner/>
      {isWorkQueue(params.get('workQueue'))?<ManagementWorkQueue key={params.toString()}/>:children}
    </S.Main>
  </S.Container>;
}
export { Filters } from './ManagementLayout.styles';
