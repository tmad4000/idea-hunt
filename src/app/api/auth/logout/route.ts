import {active,binding,end,forget,marker,opaque} from '@/lib/browser-session';
import {origin,stagingEnabled} from '@/lib/staging-id';
import {NextRequest, NextResponse} from 'next/server';
import { COOKIE_OPTIONS } from '@/lib/auth';

export async function POST(req:NextRequest) {
  const local=req.nextUrl.searchParams.get('scope')==='local';
  if(stagingEnabled()){
    if(req.headers.get('origin')!==origin)return new NextResponse(null,{status:403});
    const key=req.cookies.get(COOKIE_OPTIONS.name)?.value;
    if(opaque(key)){
      if(req.headers.get('x-idea-hunt-session')!==marker(key))return new NextResponse(null,{status:409});
      const current=await binding(key);
      if(current && !local && await active(current.receipt))await end(current.receipt,current.hint);
      await forget(key);
    }else if(key && !local && process.env.IDEAFLOW_REQUIRE_SESSION_STATUS==='1')return new NextResponse(null,{status:409});
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set({ ...COOKIE_OPTIONS, value: '', maxAge: 0 });
  if(stagingEnabled())response.cookies.set({...COOKIE_OPTIONS,name:'ih_sso_hold',value:'1',maxAge:local?86400:30});
  return response;
}
