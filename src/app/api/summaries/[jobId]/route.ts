import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/clients/supabase';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobId } = await params;

    const supabase = createClient();

    const { data: job, error } = await supabase
      .from('summary_jobs')
      .select(
        `
        status,
        error_message,
        created_at,
        completed_at,
        user_summaries (
          summary_cache (content)
        )
      `
      )
      .eq('id', jobId)
      .single();

    if (error || !job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    return NextResponse.json({
      status: job.status,
      content: job.user_summaries?.[0]?.summary_cache?.content || null,
      error: job.error_message,
      createdAt: job.created_at,
      completedAt: job.completed_at,
    });
  } catch (error) {
    console.error('Error fetching job status:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
