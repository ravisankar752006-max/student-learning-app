export default function LogoMark({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M4 5.5C4 4.67157 4.67157 4 5.5 4H11V19.5C11 19.5 8.5 18.25 5.5 18.25C4.67157 18.25 4 17.5784 4 16.75V5.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M20 5.5C20 4.67157 19.3284 4 18.5 4H13V19.5C13 19.5 15.5 18.25 18.5 18.25C19.3284 18.25 20 17.5784 20 16.75V5.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M15.5 4V9.5L17.25 8.25L19 9.5V4" fill="#D9B77E" />
    </svg>
  )
}
