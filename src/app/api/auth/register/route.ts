import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  return NextResponse.json(
    { 
      error: 'Public self-registration is currently closed. Team credentials are created exclusively by the Hackathon Admin committee. Please log in with your assigned team credentials.',
      is_admin_only: true
    },
    { status: 403 }
  );
}
