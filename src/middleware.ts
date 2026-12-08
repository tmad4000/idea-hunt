import { NextResponse } from 'next/server';
export function middleware() {
  if(process.env.IDEA_HUNT_STAGING_ID==='1')
    return NextResponse.redirect('https://idea-hunt.stg.ideaflow.page:9026/api/auth/ideaflow/start',303);
  return NextResponse.next();
}
export const config = {matcher:['/login','/register']};
