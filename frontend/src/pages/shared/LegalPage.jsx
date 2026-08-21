import Navbar from '../../components/layout/Navbar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Button from '../../components/ui/Button.jsx'
import { downloadLegalDocument } from '../../utils/legalDocument.js'

export default function LegalPage({ document: doc }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <section className="max-w-3xl mx-auto w-full px-6 md:px-16 pt-16 pb-24 flex-1">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-10">
          <div>
            <p className="eyebrow mb-3">Legal</p>
            <h1 className="font-display font-bold text-4xl md:text-5xl text-text">
              {doc.title}
            </h1>
            <p className="text-sm text-muted mt-3">Effective {doc.effectiveDate}</p>
          </div>
          <Button variant="secondary" onClick={() => downloadLegalDocument(doc)}>
            Download .txt
          </Button>
        </div>

        <div className="flex flex-col gap-8">
          {doc.sections.map((section) => (
            <div key={section.heading}>
              <p className="font-display text-lg mb-2">{section.heading}</p>
              <p className="text-sm text-muted leading-relaxed whitespace-pre-line">
                {section.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  )
}
