// Shares pending reads only. No response cache; identity includes token and active branch.
type Flight<T>={controller:AbortController;promise:Promise<T>;users:number;cleanup?:ReturnType<typeof setTimeout>};
const loaders=new WeakMap<object,Map<string,Flight<unknown>>>();
export function sharedRead<P,T>(load:(params:P,signal?:AbortSignal)=>Promise<T>,params:P,key:string,signal:AbortSignal):Promise<T>{
 let map=loaders.get(load);if(!map){map=new Map();loaders.set(load,map);}let flight=map.get(key) as Flight<T>|undefined;
 if(!flight){const controller=new AbortController();flight={controller,users:0,promise:Promise.resolve().then(()=>load(params,controller.signal))};const current=flight;map.set(key,current);void current.promise.finally(()=>{if(map?.get(key)===current)map.delete(key);}).catch(()=>{});}
 const current=flight;clearTimeout(current.cleanup);current.users++;
 return new Promise<T>((resolve,reject)=>{let done=false;const finish=()=>{if(done)return false;done=true;signal.removeEventListener('abort',abort);current.users--;if(current.users===0)current.cleanup=setTimeout(()=>{if(map?.get(key)===current){map.delete(key);current.controller.abort();}},0);return true;};const abort=()=>{if(finish())reject(new DOMException('Aborted','AbortError'));};if(signal.aborted){abort();return;}signal.addEventListener('abort',abort,{once:true});current.promise.then(value=>{if(finish())resolve(value);},error=>{if(finish())reject(error);});});
}
