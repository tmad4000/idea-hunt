import { NextResponse } from 'next/server';
import { startLogin, pendingCookie, stagingEnabled } from '@/lib/staging-id';
export const dynamic='force-dynamic';
export async function GET(req:Request) {
  if(!stagingEnabled())return new NextResponse(null,{status:404});
  const params=new URL(req.url).searchParams, raw=params.get('next')||'/';
  const next=/^\/(?!\/)/.test(raw) && !/[\\\x00-\x1f]/.test(raw) && raw.length<512?raw:'/';
  const prompt=params.get('prompt')==='select_account'?'select_account':params.get('silent')==='1'?'none':undefined;
  const {location,pending}=await startLogin(prompt,next);
  const response=NextResponse.redirect(location,303);
  response.cookies.set(pendingCookie,pending,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:300});
  return response;
}
