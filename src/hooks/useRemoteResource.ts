import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import {sharedRead} from '../utils/sharedRead';
import {getSessionToken} from '../utils/authStorage';
import {getActiveBranch} from '../utils/branchScope';
import { getErrorMessage } from '../utils/apiErrors';

// Results are keyed by query so stale requests never show data from a previous scope.
export function useRemoteResource<P extends object, T>(
  load: (params: P, signal?: AbortSignal) => Promise<T>, params: P,
) {
  const query = JSON.stringify(params);
  const identity=JSON.stringify([getSessionToken(),getActiveBranch()]);
  const [revision, setRevision] = useState(0);
  const requestKey = `${identity}:${query}:${revision}`;
  const [result, setResult] = useState<{ key: string; data?: T; error?: string; loadedAt?:string }>();
  useEffect(() => {
    const controller = new AbortController();
    const timer=setTimeout(()=>{sharedRead(load,JSON.parse(query) as P,requestKey,controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult({ key: requestKey, data, loadedAt:new Date().toISOString() });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !axios.isCancel(error)) {
        setResult({ key: requestKey, error: getErrorMessage(error) });
      }
    });
    },typeof (JSON.parse(query) as {keyword?:unknown}).keyword==='string'?300:0);
    return () => {clearTimeout(timer);controller.abort();};
  }, [load, query, requestKey]);
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  return {
    data: result?.key === requestKey ? result.data : undefined,
    error: result?.key === requestKey ? result.error : undefined,
    loading: result?.key !== requestKey,
    loadedAt: result?.key === requestKey ? result.loadedAt : undefined,
    reload,
  };
}
