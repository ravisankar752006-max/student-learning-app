export default function LogoMark({ size = 20 }) {
  const px = Math.max(size + 12, 32)
  return (
    <img
      src="/logo.jpg"
      alt=""
      width={px}
      height={px}
      style={{
        width: `${px}px`,
        height: `${px}px`,
        objectFit: 'contain',
        mixBlendMode: 'screen',
      }}
    />
  )
}
