/**
 * Homepage - QA Agent TCS
 * Página inicial com redirecionamento para o dashboard
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.push('/devops');
  }, [router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center text-white">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">QA Agent TCS</h1>
        <p className="text-xl text-slate-300 mb-8">Carregando dashboard...</p>
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-400 mx-auto"></div>
      </div>
    </div>
  );
}
