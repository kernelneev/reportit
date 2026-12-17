import Link from "next/link";

export default function NotFound(){
  return <section className="wrap narrow section"><div className="form-panel">
    <p className="city-label">ReportIt</p><h1>Page unavailable</h1>
    <p>Return to the Udaipur map to find a public report.</p>
    <div className="actions"><Link className="button primary" href="/">Open Udaipur map</Link></div>
  </div></section>;
}
