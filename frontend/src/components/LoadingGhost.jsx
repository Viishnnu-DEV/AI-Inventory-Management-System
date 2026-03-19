import "../styles/LoadingGhost.css";

export default function LoadingGhost({ text = "Loading..." }) {
  return (
    <div className="loading-ghost-wrap" aria-busy="true" aria-live="polite">
      <div className="ghost" role="img" aria-label="Loading">
        <div className="ghost-shadow" />
        <div className="ghost-body">
          {/* main body blocks */}
          <div className="top0" />
          <div className="top1" />
          <div className="top2" />
          <div className="top3" />
          <div className="top4" />
          <div className="st0" />
          <div className="st1" />
          <div className="st2" />
          <div className="st3" />
          <div className="st4" />
          <div className="st5" />

          {/* animated bottom flickers */}
          <div className="an1" />
          <div className="an2" />
          <div className="an3" />
          <div className="an4" />
          <div className="an5" />
          <div className="an6" />
          <div className="an7" />
          <div className="an8" />
          <div className="an9" />
          <div className="an10" />
          <div className="an11" />
          <div className="an12" />
          <div className="an13" />
          <div className="an14" />
          <div className="an15" />
          <div className="an16" />
          <div className="an17" />
          <div className="an18" />

          {/* eyes */}
          <div className="eye" />
          <div className="eye1" />
          <div className="pupil" />
          <div className="pupil1" />
        </div>
      </div>
      {text ? <div className="loading-ghost-text">{text}</div> : null}
    </div>
  );
}

