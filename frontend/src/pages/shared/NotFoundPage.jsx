import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center gap-4 px-6">
      <p className="eyebrow">404</p>
      <h1 className="font-display text-3xl">Page not found</h1>
      <p className="text-sm text-muted max-w-sm">
        The page you're looking for doesn't exist or may have been moved.
      </p>
      <Button as={Link} to="/" className="mt-2">
        Back to home
      </Button>
    </div>
  )
}
