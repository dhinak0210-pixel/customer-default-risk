import { NextRequest, NextResponse } from 'next/server';
import { getTeamMembers, addTeamMember, updateTeamMember, deleteTeamMember } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const team_id = searchParams.get('team_id');

    if (!team_id) {
      return NextResponse.json({ error: 'team_id query parameter is required' }, { status: 400 });
    }

    const members = getTeamMembers(team_id);
    return NextResponse.json({ success: true, members });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch team members' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { team_id, member_name, role_in_team } = body;

    if (!team_id || !member_name || !role_in_team) {
      return NextResponse.json({ error: 'team_id, member_name, and role_in_team are required' }, { status: 400 });
    }

    const member = addTeamMember(team_id, member_name, role_in_team);
    return NextResponse.json({ success: true, member });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add team member' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, member_name, role_in_team } = body;

    if (!id || !member_name || !role_in_team) {
      return NextResponse.json({ error: 'id, member_name, and role_in_team are required' }, { status: 400 });
    }

    const result = updateTeamMember(id, member_name, role_in_team);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, member: result.member });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update team member' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'id query parameter is required' }, { status: 400 });
    }

    const result = deleteTeamMember(id);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete team member' }, { status: 500 });
  }
}
