// One request at a time; background tabs and offline browsers do not poll.
export function adaptivePolling(load:(signal:AbortSignal)=>Promise<void>,event:string,initial=true){
 let stopped=false,busy=false,dirty=false,last=initial?0:Date.now();let timer:ReturnType<typeof setTimeout>|undefined;const controller=new AbortController();
 const schedule=(delay:number)=>{clearTimeout(timer);if(!stopped)timer=setTimeout(()=>void run(false),delay);};
 const run=async(force:boolean)=>{if(stopped)return;if(force)dirty=true;if(busy)return;if(document.hidden||navigator.onLine===false){schedule(30000);return;}if(!dirty&&Date.now()-last<10000){schedule(Math.max(1000,30000-(Date.now()-last)));return;}dirty=false;busy=true;try{await load(controller.signal);}catch{/* Consumer owns error presentation. */}finally{busy=false;last=Date.now();schedule(dirty?250:30000);}};
 const wake=()=>void run(false);const changed=()=>{dirty=true;schedule(250);};
 window.addEventListener('focus',wake);window.addEventListener('online',wake);document.addEventListener('visibilitychange',wake);window.addEventListener(event,changed);schedule(initial?0:30000);
 return()=>{stopped=true;controller.abort();clearTimeout(timer);window.removeEventListener('focus',wake);window.removeEventListener('online',wake);document.removeEventListener('visibilitychange',wake);window.removeEventListener(event,changed);};
}
