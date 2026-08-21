export function legalDocumentToText(doc) {
  const lines = [doc.title, `Effective date: ${doc.effectiveDate}`, '']
  doc.sections.forEach((section) => {
    lines.push(section.heading)
    lines.push(section.body)
    lines.push('')
  })
  return lines.join('\n')
}

export function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export function downloadLegalDocument(doc) {
  const text = legalDocumentToText(doc)
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${slugify(doc.title)}.txt`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}