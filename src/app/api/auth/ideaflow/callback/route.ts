import { NextRequest, NextResponse } from 'next/server';
import {bind,forget,opaque} from '@/lib/browser-session';
import { COOKIE_OPTIONS, createToken } from '@/lib/auth';
import { callback, completeLogin, origin, pendingCookie, stagingEnabled } from '@/lib/staging-id';
export async function GET(req:NextRequest) {
  if(!stagingEnabled())return new NextResponse(null,{status:404});
  let response:NextResponse;
  try {
    const cookie=req.cookies.get(pendingCookie)?.value;
    if(!cookie)throw Error('missing transaction');
    const flow=await completeLogin(new URL(callback+req.nextUrl.search),cookie);
    response=NextResponse.redirect(new URL(flow.next,origin),303);
    if(flow.guest){
      response.cookies.set({...COOKIE_OPTIONS,name:'ih_sso_hold',value:'1',maxAge:30});
    }else{
      if(!opaque(flow.receipt) && process.env.IDEAFLOW_REQUIRE_SESSION_STATUS==='1')throw Error('Identity receipt required');
      const value=opaque(flow.receipt) && flow.hint ? await bind(flow.user.id,flow.receipt,flow.hint) : await createToken(flow.user.id,flow.user.username);
      const prior=req.cookies.get(COOKIE_OPTIONS.name)?.value;if(opaque(prior))await forget(prior);
      response.cookies.set({...COOKIE_OPTIONS,value});response.cookies.delete('ih_sso_hold');
    }
  } catch {
    response=NextResponse.json({error:'Staging sign-in could not be completed'},{status:403});
  }
  response.cookies.set(pendingCookie,'',{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:0});
  return response;
}
