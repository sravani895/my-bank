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

export function parseAmountInput(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Number.NaN
  }
  const cleaned = String(value ?? '').replace(/,/g, '').trim()
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return Number.NaN
  }
  return Number(cleaned)
}

export function formatAmountInput(value) {
  const numeric = parseAmountInput(value)
  if (Number.isNaN(numeric)) return String(value ?? '')
  const hasDecimal = String(value ?? '').includes('.')
  const [, decimalPart = ''] = String(value ?? '').replace(/,/g, '').split('.')
  const intPart = Math.trunc(numeric)
  const formattedInt = new Intl.NumberFormat('en-IN').format(intPart)
  return hasDecimal ? `${formattedInt}.${decimalPart}` : formattedInt
}
