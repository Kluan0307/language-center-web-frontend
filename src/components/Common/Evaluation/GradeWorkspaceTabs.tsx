import {useState} from 'react';import {Alert,Button,Space,Tabs} from 'antd';import type {TabsProps} from 'antd';
import type {GradeView} from '../../../utils/teachingJourney';
export default function GradeWorkspaceTabs({bound,activeKey,items,onChange}:{bound:boolean;activeKey:GradeView;items:NonNullable<TabsProps['items']>;onChange:(key:string)=>void}){
 const [expanded,setExpanded]=useState(false);const legacy=activeKey==='grades'||activeKey==='evaluation';
 const preferred=bound?['schemes','final']:['grades','final'];const extraVisible=expanded||!preferred.includes(activeKey);
 const visible=items.filter(i=>preferred.includes(String(i.key))||extraVisible);
 return <><Space wrap style={{marginBottom:12}}><Button size="small" onClick={()=>{if(extraVisible){setExpanded(false);if(!preferred.includes(activeKey))onChange(preferred[0]);}else setExpanded(true);}}>{extraVisible?'Thu gọn cách đánh giá':'Các cách đánh giá khác'}</Button></Space>{bound&&legacy&&<Alert type="info" showIcon title="Đang xem dữ liệu theo cách đánh giá cũ" description="Dữ liệu cũ được giữ nguyên; không tự chuyển hoặc cộng vào kết quả theo quy chế." style={{marginBottom:16}}/>}<Tabs activeKey={activeKey} onChange={onChange} items={visible}/></>;
}
