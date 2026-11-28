export default function Loading() {
 return <main className="page-content page-loading" role="status" aria-live="polite">
  <span className="eyebrow">KNG</span>
  <span className="loading-line" style={{width:180}}/>
  <span className="loading-line" style={{width:"58%"}}/>
  <div className="loading-card"><span className="loading-line" style={{width:150}}/><span className="loading-line"/><span className="loading-line"/></div>
  <span className="visually-hidden">Opening this page…</span>
 </main>;
}
