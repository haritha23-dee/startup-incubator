import LegalPage from './LegalPage.jsx'
import { PRIVACY_POLICY } from '../../data/legalContent.js'

export default function PrivacyPolicyPage() {
  return <LegalPage document={PRIVACY_POLICY} />
}