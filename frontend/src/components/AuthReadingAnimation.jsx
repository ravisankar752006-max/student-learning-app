export default function AuthReadingAnimation() {
  return (
    <div className="auth-aside__media" aria-hidden="true">
      <div className="auth-aside__media-inner auth-aside__media-inner--blend">
        <video
          className="auth-aside__video auth-aside__video--blend"
          src="/auth-desk-clean.mp4"
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          preload="auto"
        />
      </div>
    </div>
  )
}
