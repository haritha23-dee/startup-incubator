import LegalPage from './LegalPage.jsx'
import { TERMS_OF_SERVICE } from '../../data/legalContent.js'

export default function TermsOfServicePage() {
  return <LegalPage document={TERMS_OF_SERVICE} />
}