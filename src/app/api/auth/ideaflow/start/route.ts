import { NextResponse } from 'next/server';
import { startLogin, pendingCookie, stagingEnabled } from '@/lib/staging-id';
export const dynamic='force-dynamic';
export async function GET() {
  if(!stagingEnabled())return new NextResponse(null,{status:404});
  const {location,pending}=await startLogin();
  const response=NextResponse.redirect(location,303);
  response.cookies.set(pendingCookie,pending,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:300});
  return response;
}
