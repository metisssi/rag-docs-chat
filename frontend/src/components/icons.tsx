// Небольшие SVG-иконки, чтобы не тянуть отдельную библиотеку
type IconProps = { size?: number }

const svgProps = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
})

export const UploadIcon = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M12 16V4" />
    <path d="m7 9 5-5 5 5" />
    <path d="M20 16v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3" />
  </svg>
)

export const FileIcon = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
  </svg>
)

export const TrashIcon = ({ size = 18 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M4 7h16" />
    <path d="M10 11v6M14 11v6" />
    <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
    <path d="M9 7V4h6v3" />
  </svg>
)

export const SendIcon = ({ size = 18 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M12 19V5" />
    <path d="m5 12 7-7 7 7" />
  </svg>
)

export const SparkIcon = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
    <path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />
  </svg>
)

export const ChevronIcon = ({ size = 16 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="m9 6 6 6-6 6" />
  </svg>
)
