export function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount ?? 0)
}

export function maskAccountNumber(accountNumber) {
  if (!accountNumber) return ''
  const raw = String(accountNumber)
  const digitsOnly = raw.replace(/\D/g, '')
  if (digitsOnly.length <= 4) {
    return raw.replace(/\d/g, 'X')
  }
  let digitsSeen = 0
  const maskCount = digitsOnly.length - 4
  return raw.replace(/\d/g, (digit) => {
    digitsSeen += 1
    return digitsSeen <= maskCount ? 'X' : digit
  })
}
