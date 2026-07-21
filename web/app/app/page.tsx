'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, homeFor } from '@/lib/api';

export default function AppHome() {
  const router = useRouter();
  useEffect(() => { router.replace(homeFor(getUser()?.rol)); }, [router]);
  return null;
}
