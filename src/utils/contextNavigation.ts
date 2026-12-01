const pages = ['/notifications','/dashboard','/my-classes','/my-schedule','/attendance','/exams','/grades','/documents','/reports','/accounts','/administrators','/teachers','/staff','/programs','/courses','/rooms','/leads','/branches','/students', '/tuition', '/payments', '/online-payments', '/support-requests', '/enrollment', '/classes', '/schedule'];
export function safeReturn(value: string | null) {
    if (!value || value.length > 4000 || /[\\\r\n]/.test(value))
        return undefined;
    const [pathname] = value.split('?');
    return pages.includes(pathname) ? value : undefined;
}
export function contextualHref(target: string, current: string) {
    const origin = safeReturn(current);
    if (!origin)
        return target;
    const from = new URL(origin, 'https://local.invalid');
    from.searchParams.delete('returnTo');
    const to = new URL(target, 'https://local.invalid');
    if (to.origin !== 'https://local.invalid' || !pages.includes(to.pathname))
        return target;
    to.searchParams.set('returnTo', from.pathname + from.search);
    return to.pathname + to.search;
}

export function returnLabel(value:string|null){
 const safe=safeReturn(value);if(!safe)return 'Về lịch học';
 const u=new URL(safe,'https://local.invalid');
 if(u.pathname==='/students'&&u.searchParams.has('studentId'))return 'Quay lại hồ sơ học viên';
 if(['/classes','/my-classes'].includes(u.pathname)&&u.searchParams.has('classId'))return 'Quay lại lớp học';
 const names:Record<string,string>={'/notifications':'thông báo','/dashboard':'tổng quan','/my-classes':'lớp giảng dạy','/classes':'danh sách lớp','/my-schedule':'lịch dạy','/schedule':'lịch học','/grades':'bảng điểm','/exams':'bài kiểm tra','/attendance':'điểm danh','/students':'học viên','/enrollment':'đăng ký học','/tuition':'học phí','/payments':'phiếu thu','/leads':'khách hàng tiềm năng','/documents':'tài liệu'};
 return names[u.pathname]?'Quay lại '+names[u.pathname]:'Quay lại trang trước';
}
