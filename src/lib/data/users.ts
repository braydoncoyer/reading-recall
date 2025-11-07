'use server';
import { createClient, createServiceClient } from '@/lib/clients/supabase';
import { auth, currentUser } from '@clerk/nextjs/server';
import { cache } from 'react';
import type { User, UsagePeriod } from '@/lib/types';

/**
 * Get user by Clerk user ID
 * Auto-creates user in Supabase if they don't exist (for local development)
 * React cache for deduplication within request
 */
export const getUserByClerkId = cache(async (clerkUserId: string) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('clerk_user_id', clerkUserId)
    .single();

  if (error) {
    // If user doesn't exist, create them (fallback for local development without webhooks)
    if (error.code === 'PGRST116') {
      console.log('User not found in Supabase, creating...');

      // Get user details from Clerk
      const clerkUser = await currentUser();

      if (!clerkUser) {
        throw new Error('User not found in Clerk');
      }

      const email = clerkUser.emailAddresses[0]?.emailAddress;

      if (!email) {
        throw new Error('User email not found');
      }

      // Use service client to bypass RLS
      const serviceClient = createServiceClient();

      const { data: newUser, error: insertError } = await serviceClient
        .from('users')
        .insert({
          clerk_user_id: clerkUserId,
          email: email,
          subscription_tier: 'free',
        })
        .select()
        .single();

      if (insertError) {
        console.error('Error creating user in Supabase:', insertError);
        throw insertError;
      }

      console.log('User created successfully:', newUser);
      return newUser as User;
    }

    console.error('Error fetching user by Clerk ID:', error);
    throw error;
  }

  return data as User;
});

/**
 * Get user by internal UUID
 */
export const getUserById = cache(async (userId: string) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Error fetching user by ID:', error);
    throw error;
  }

  return data as User;
});

/**
 * Get current month's usage for a user
 */
export const getCurrentUsage = cache(async (userId: string) => {
  const supabase = createClient();

  // Get first day of current month
  const currentMonth = new Date().toISOString().slice(0, 7) + '-01';

  const { data, error } = await supabase
    .from('usage_periods')
    .select('*')
    .eq('user_id', userId)
    .eq('period', currentMonth)
    .single();

  if (error) {
    // If no usage record exists yet, return 0
    if (error.code === 'PGRST116') {
      return { summary_count: 0 } as UsagePeriod;
    }
    console.error('Error fetching current usage:', error);
    throw error;
  }

  return data as UsagePeriod;
});

/**
 * Get usage history for a user
 */
export const getUserUsageHistory = cache(async (userId: string, limit: number = 12) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('usage_periods')
    .select('*')
    .eq('user_id', userId)
    .order('period', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching usage history:', error);
    throw error;
  }

  return data as UsagePeriod[];
});

/**
 * Get subscription history for a user
 */
export const getSubscriptionHistory = cache(async (userId: string, limit: number = 10) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('subscription_history')
    .select('*')
    .eq('user_id', userId)
    .order('changed_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching subscription history:', error);
    throw error;
  }

  return data;
});
