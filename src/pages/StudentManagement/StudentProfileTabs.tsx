import {Tabs} from 'antd';
import type {TabsProps} from 'antd';
type Items=NonNullable<TabsProps['items']>;
export default function StudentProfileTabs({activeKey,onChange,items}:{activeKey:string;onChange:(key:string)=>void;items:Items}){
 const keys=['enrollments','learning','assessment'];const selected=items.some(i=>i.key===activeKey)?activeKey:'overview';
 const subset=(ids:string[])=>items.filter(i=>ids.includes(i.key));
 return <Tabs activeKey={keys.includes(selected)?'learning':selected} onChange={key=>onChange(key==='learning'?'enrollments':key)} items={[
  ...subset(['overview']),{key:'learning',label:'Lớp học & kết quả',children:<Tabs size="small" activeKey={keys.includes(selected)?selected:'enrollments'} onChange={onChange} items={subset(keys)}/>},
  ...subset(['finance','profile','support','student-account','history'])]}/>;
}
