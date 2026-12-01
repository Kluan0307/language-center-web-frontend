import {Alert,Button} from 'antd';
import {Link,useSearchParams} from 'react-router-dom';
import {registrationReturn} from '../../utils/admissionJourney';
export function AssessmentNextStep({studentId}:{studentId:number}){
  const [params]=useSearchParams();const next=registrationReturn(params.get('returnTo'),studentId);
  return next?<Alert style={{marginBottom:16}} type="info" showIcon title="Bổ sung đầu vào rồi tiếp tục đăng ký lớp" description="Lớp đã chọn được giữ trong đường dẫn. Sau khi xác nhận đánh giá, mở lại đăng ký để hệ thống kiểm tra điều kiện mới nhất." action={<Link to={next}><Button type="primary">Tiếp tục đăng ký lớp</Button></Link>}/>:null;
}
