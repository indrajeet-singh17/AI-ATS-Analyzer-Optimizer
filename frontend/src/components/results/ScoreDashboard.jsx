import React from 'react';
import ResumeQualityCard from './ResumeQualityCard';
import JobMatchCard from './JobMatchCard';

export default function ScoreDashboard({ data, versioned }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start" aria-label="Calculated analysis scores">
      <ResumeQualityCard
        versioned={versioned}
        score={versioned ? data.resumeQualityScore : data.atsScore}
        breakdown={versioned ? data.qualityBreakdown : undefined}
      />
      <JobMatchCard
        versioned={versioned}
        score={versioned ? data.jobMatchScore : null}
        breakdown={versioned ? data.jobMatchBreakdown : undefined}
        meta={data.meta}
      />
    </div>
  );
}
