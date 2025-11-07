import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { createServiceClient } from '@/lib/clients/supabase';
import { redis } from '@/lib/clients/redis';

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    console.error('CLERK_WEBHOOK_SECRET is not configured');
    return new Response('Server configuration error', { status: 500 });
  }

  const headerPayload = await headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Missing webhook headers', { status: 400 });
  }

  const body = await req.text();

  const wh = new Webhook(WEBHOOK_SECRET);
  let evt: any;

  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    });
  } catch (err) {
    console.error('Webhook verification failed:', err);
    return new Response('Webhook verification failed', { status: 400 });
  }

  // Idempotency check
  const idempotencyKey = `webhook:${svix_id}`;
  const alreadyProcessed = await redis.get(idempotencyKey);

  if (alreadyProcessed) {
    console.log('Webhook already processed:', svix_id);
    return new Response('Already processed', { status: 200 });
  }

  const supabase = createServiceClient();

  try {
    switch (evt.type) {
      case 'user.created':
        console.log('Creating user:', evt.data.id);
        await supabase.from('users').insert({
          clerk_user_id: evt.data.id,
          email: evt.data.email_addresses[0].email_address,
          subscription_tier: 'free',
        });
        break;

      case 'user.updated':
        console.log('Updating user:', evt.data.id);
        await supabase
          .from('users')
          .update({
            email: evt.data.email_addresses[0].email_address,
            updated_at: new Date().toISOString(),
          })
          .eq('clerk_user_id', evt.data.id);
        break;

      case 'subscription.created':
      case 'subscription.updated':
        console.log('Processing subscription event:', evt.type);
        const tier = evt.data.plan.name.toLowerCase() as 'free' | 'basic' | 'premium';

        const { data: user } = await supabase
          .from('users')
          .select('id, subscription_tier')
          .eq('clerk_user_id', evt.data.user_id)
          .single();

        if (!user) {
          console.error('User not found for subscription update:', evt.data.user_id);
          break;
        }

        await supabase
          .from('users')
          .update({ subscription_tier: tier, updated_at: new Date().toISOString() })
          .eq('clerk_user_id', evt.data.user_id);

        // Log subscription change
        await supabase.from('subscription_history').insert({
          user_id: user.id,
          from_tier: user.subscription_tier,
          to_tier: tier,
          reason: evt.type,
        });
        break;

      case 'subscription.deleted':
        console.log('Processing subscription deletion');
        const { data: deletedUser } = await supabase
          .from('users')
          .select('id')
          .eq('clerk_user_id', evt.data.user_id)
          .single();

        if (!deletedUser) {
          console.error('User not found for subscription deletion:', evt.data.user_id);
          break;
        }

        await supabase
          .from('users')
          .update({ subscription_tier: 'free', updated_at: new Date().toISOString() })
          .eq('clerk_user_id', evt.data.user_id);

        await supabase.from('subscription_history').insert({
          user_id: deletedUser.id,
          to_tier: 'free',
          reason: 'subscription.deleted',
        });
        break;

      default:
        console.log('Unhandled webhook event type:', evt.type);
    }

    // Mark as processed (expire after 7 days)
    await redis.setex(idempotencyKey, 7 * 24 * 60 * 60, '1');

    return new Response('Webhook processed', { status: 200 });
  } catch (error) {
    console.error('Webhook processing error:', error);
    // Don't mark as processed so it can be retried
    return new Response('Processing failed', { status: 500 });
  }
}
