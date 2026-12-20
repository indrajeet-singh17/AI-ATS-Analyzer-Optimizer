import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Loader() {
  return <Loader2 aria-hidden="true" className="w-6 h-6 shrink-0 text-blue-400 animate-spin motion-reduce:animate-none" />;
}
