import { Link } from 'react-router-dom'
import jsPDF from 'jspdf'
import Button from './Button.jsx'

function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function handleDownload(doc) {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const margin = 50
  const maxWidth = pageWidth - margin * 2
  let y = 60

  // Title
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(20)
  pdf.text(doc.title, margin, y)
  y += 22

  // Effective date
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(10)
  pdf.setTextColor(120)
  pdf.text(`Effective ${doc.effectiveDate}`, margin, y)
  y += 30
  pdf.setTextColor(20)

  doc.sections.forEach((section) => {
    if (y > pdf.internal.pageSize.getHeight() - 80) {
      pdf.addPage()
      y = 60
    }

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(12)
    pdf.text(section.heading, margin, y)
    y += 18

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(10)
    const lines = pdf.splitTextToSize(section.body, maxWidth)

    lines.forEach((line) => {
      if (y > pdf.internal.pageSize.getHeight() - 60) {
        pdf.addPage()
        y = 60
      }
      pdf.text(line, margin, y)
      y += 14
    })

    y += 16
  })

  pdf.save(`${slugify(doc.title)}.pdf`)
}

export default function LegalDocumentModal({ open, onClose, document: doc }) {
  if (!open || !doc) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />
      <div className="relative bg-surface border border-border rounded-2xl w-full max-w-2xl max-h-[85vh] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 fade-in duration-200">

        {/* Header with accent gradient strip */}
        <div className="relative px-6 pt-6 pb-5 border-b border-border bg-gradient-to-br from-accent/10 via-transparent to-transparent">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z" />
                </svg>
              </div>
              <div>
                <h3 className="font-display text-xl leading-tight">{doc.title}</h3>
                <p className="text-xs text-muted mt-1">Please review before continuing</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-muted hover:text-text hover:bg-surface-2 transition text-xl leading-none w-8 h-8 rounded-full flex items-center justify-center focus-ring shrink-0"
              aria-label="Close"
            >
              &times;
            </button>
          </div>

          {/* Effective date — pill on the right */}
          <div className="flex justify-end mt-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent bg-accent/10 border border-accent/20 rounded-full px-3 py-1">
              Effective {doc.effectiveDate}
            </span>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-5 flex flex-col gap-5">
          {doc.sections.map((section) => (
            <div key={section.heading}>
              <p className="font-display text-sm mb-1.5 text-accent">{section.heading}</p>
              <p className="text-sm text-muted leading-relaxed whitespace-pre-line">
                {section.body}
              </p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-border bg-surface-2/40">
          <Link
            to="/"
            onClick={onClose}
            className="text-sm text-muted hover:text-text transition"
          >
            &larr; Back to Home
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Button variant="primary" onClick={() => handleDownload(doc)}>
              Download PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}