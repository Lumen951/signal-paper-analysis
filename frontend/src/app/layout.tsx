import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Academic Paper Analysis',
  description: 'Visualize academic paper citation networks',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
