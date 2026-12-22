export default function AuthReadingAnimation() {
  return (
    <div className="auth-aside__media" aria-hidden="true">
      <div className="auth-aside__media-inner">
        <video
          className="auth-aside__video"
          src="/auth-loop.mp4"
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          preload="auto"
        />
        {/* Completes the top crown of the boy's hair clipped at y=0 in the source video */}
        <svg
          className="auth-aside__crown"
          viewBox="0 0 1000 562.5"
          overflow="visible"
          aria-hidden="true"
        >
          <path
            d="M 434 2 C 454 -16, 540 -19, 566 2"
            fill="none"
            stroke="#f0f0f0"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M 468 2 C 484 -7, 514 -8, 534 1"
            fill="none"
            stroke="rgba(240, 240, 240, 0.55)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  )
}
