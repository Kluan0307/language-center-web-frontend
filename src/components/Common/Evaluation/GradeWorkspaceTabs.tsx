import {Tabs} from 'antd';
import type {TabsProps} from 'antd';
import type {GradeView} from '../../../utils/teachingJourney';
export default function GradeWorkspaceTabs({bound,hasLegacy,activeKey,items,onChange}:{
 bound:boolean;hasLegacy:boolean;activeKey:GradeView;items:NonNullable<TabsProps['items']>;onChange:(key:string)=>void;
}){
 if(bound||!hasLegacy)return <>{items.find(item=>item.key===activeKey)?.children}</>;
 return <Tabs activeKey={activeKey} onChange={onChange} items={items}/>;
}
