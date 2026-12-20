import React from 'react';
import { Link } from 'react-router-dom';

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 py-12 space-y-6 text-gray-300 text-sm sm:text-base leading-relaxed">
      <h1 className="text-3xl sm:text-4xl font-extrabold text-white">Privacy and data processing</h1>
      <section className="glass-card p-6 rounded-2xl space-y-2">
        <h2 className="text-lg font-semibold text-white">Server-side analysis</h2>
        <p>In both modes, our server receives your PDF or DOCX and optional job description, extracts text in memory and calculates scores and keyword coverage. Local-only analysis skips OpenRouter and its model providers.</p>
      </section>
      <section className="glass-card p-6 rounded-2xl space-y-2">
        <h2 className="text-lg font-semibold text-white">Optional external AI coaching</h2>
        <p>When you select AI coaching, extracted resume text, selected source excerpts and job description text may be sent to OpenRouter and its model providers. The application attempts to omit recognizable contact details. Names, addresses, confidential work information or other sensitive data may still remain. Remove any information you do not want shared before enabling AI.</p>
        <p>Provider handling and retention depend on their policies and account settings. See <a className="text-blue-300 underline" href="https://openrouter.ai/privacy" target="_blank" rel="noreferrer">OpenRouter’s privacy policy</a> and <a className="text-blue-300 underline" href="https://openrouter.ai/docs/faq" target="_blank" rel="noreferrer">data handling documentation</a>.</p>
      </section>
      <section className="glass-card p-6 rounded-2xl space-y-2">
        <h2 className="text-lg font-semibold text-white">Application storage and logs</h2>
        <p>The application processes uploaded documents in memory without a resume database or file archive. Active results are kept in browser application memory. Choosing Upload New Resume clears the active result. Application logs contain operational metadata, such as format, size, duration, request IDs and safe error codes.</p>
        <p>Hosting infrastructure and external providers have their own processing and retention practices. Clearing an active result does not delete copies held elsewhere or text you copied from results.</p>
      </section>
      <Link to="/upload" className="inline-flex text-blue-300 underline">Back to resume analysis</Link>
    </article>
  );
}
