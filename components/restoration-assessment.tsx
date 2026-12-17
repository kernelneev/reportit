import {dateLabel,hasGeminiAssessment,type Report} from "@/lib/domain";

export function RestorationAssessment({report}:{report:Report}){
  if(!report.restoration)return null;
  const {assessment,review}=report.restoration;
  return <div className="restoration-assessment">
    <p><strong>{hasGeminiAssessment(report)?"Gemini advisory assessment":"Example assessment"}</strong></p>
    <dl>
      <div><dt>Visible improvement</dt><dd>{assessment.visibleImprovement?"Visible in the comparison":"Inconclusive or absent"}</dd></div>
      <div><dt>Remaining concerns</dt><dd>{assessment.remainingVisibleIssues.join(" · ")||"None identified in the photographs."}</dd></div>
      <div><dt>Evidence limitations</dt><dd>{assessment.limitations.join(" ")||"Review the original photographs and location context."}</dd></div>
      <div><dt>Human review</dt><dd>Human review: {review}.{report.resolvedAt&&" Resolved "+dateLabel(report.resolvedAt)+"."}</dd></div>
    </dl>
  </div>;
}
