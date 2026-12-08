import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_OPTIONS, createToken } from '@/lib/auth';
import { callback, completeLogin, origin, pendingCookie, stagingEnabled } from '@/lib/staging-id';
export async function GET(req:NextRequest) {
  if(!stagingEnabled())return new NextResponse(null,{status:404});
  let response:NextResponse;
  try {
    const cookie=req.cookies.get(pendingCookie)?.value;
    if(!cookie)throw Error('missing transaction');
    const user=await completeLogin(new URL(callback+req.nextUrl.search),cookie);
    response=NextResponse.redirect(origin,303);
    response.cookies.set({...COOKIE_OPTIONS,value:await createToken(user.id,user.username)});
  } catch {
    response=NextResponse.json({error:'Staging sign-in could not be completed'},{status:403});
  }
  response.cookies.set(pendingCookie,'',{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:0});
  return response;
}
