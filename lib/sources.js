// Confirmed state contractor license sources — all free Socrata APIs
// Each entry maps to verified open data portals with date-sortable records

export const SOURCES = [
  {
    id: 'wa',
    name: 'Washington',
    abbr: 'WA',
    color: '#185FA5',
    endpoint: 'https://data.wa.gov/resource/m8qx-ubtq.json',
    dateField: 'license_start_date',
    nameField: 'business_name',
    cityField: 'city',
    stateField: null,
    zipField: 'zip_code',
    phoneField: 'phone_number',
    emailField: null,
    licenseTypeField: 'license_type_description',
    statusField: 'license_status_description',
    idField: 'ubi',
    addrField: 'address_line_1',
    notes: 'WA L&I — 159k+ records, daily updates',
  },
  {
    id: 'or',
    name: 'Oregon',
    abbr: 'OR',
    color: '#3B6D11',
    endpoint: 'https://data.oregon.gov/resource/vhbr-cuaq.json',
    dateField: 'issue_date',
    nameField: 'business_name',
    cityField: 'city',
    stateField: null,
    zipField: 'zip',
    phoneField: 'phone',
    emailField: null,
    licenseTypeField: 'license_type',
    statusField: 'status',
    idField: 'license_number',
    addrField: 'address',
    notes: 'OR BCD — electrical, plumbing, boiler, elevator',
  },
  {
    id: 'co',
    name: 'Colorado',
    abbr: 'CO',
    color: '#993C1D',
    endpoint: 'https://data.colorado.gov/resource/7s5z-vewr.json',
    dateField: 'original_issue_date',
    nameField: 'licensee_name',
    cityField: 'city',
    stateField: 'state',
    zipField: 'zip',
    phoneField: null,
    emailField: null,
    licenseTypeField: 'credential_type',
    statusField: 'credential_status',
    idField: 'license_number',
    addrField: 'address_1',
    notes: 'CO DORA — mechanical, electrical, plumbing contractors',
  },
  {
    id: 'mn',
    name: 'Minnesota',
    abbr: 'MN',
    color: '#534AB7',
    endpoint: 'https://data.mn.gov/resource/6jg9-bqkk.json',
    dateField: 'original_issue_date',
    nameField: 'business_name',
    cityField: 'city',
    stateField: null,
    zipField: 'zip',
    phoneField: 'phone',
    emailField: 'email',
    licenseTypeField: 'license_type',
    statusField: 'status',
    idField: 'license_number',
    addrField: 'address',
    notes: 'MN DLI — includes email, nightly updates',
  },
  {
    id: 'il',
    name: 'Illinois',
    abbr: 'IL',
    color: '#085041',
    endpoint: 'https://data.illinois.gov/resource/m5uk-7czf.json',
    dateField: 'license_issue_date',
    nameField: 'business_name',
    cityField: 'city',
    stateField: 'state',
    zipField: 'zip',
    phoneField: 'phone',
    emailField: null,
    licenseTypeField: 'license_type',
    statusField: 'license_status',
    idField: 'license_number',
    addrField: 'address_1',
    notes: 'IL IDFPR — mechanical, electrical, plumbing',
  },
]

export const ALL_KEYWORDS = [
  'MECHANICAL',
  'ELECTRICAL',
  'PLUMBING',
  'BOILER',
  'HVAC',
  'EXCAVATION',
  'CRANE',
  'PIPELINE',
  'CONSTRUCTION',
  'INDUSTRIAL',
  'REFRIGERATION',
  'GAS FITTING',
  'ELEVATOR',
  'SPECIALTY',
  'GENERAL CONTRACTOR',
]

export const DEFAULT_KEYWORDS = [
  'MECHANICAL', 'BOILER', 'EXCAVATION', 'CRANE', 'PIPELINE', 'ELECTRICAL',
]

export const DAYS_OPTIONS = [
  { label: 'Last 7 days', value: 7 },
  { label: 'Last 30 days', value: 30 },
  { label: 'Last 90 days', value: 90 },
  { label: 'Last 180 days', value: 180 },
  { label: 'All time', value: 3650 },
]

function sinceDate(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().split('T')[0]
}

function buildWhere(src, keywords, daysBack) {
  const datePart = `${src.dateField} >= '${sinceDate(daysBack)}'`
  if (!keywords.length) return datePart
  const kwPart = '(' + keywords.map(k =>
    `upper(${src.licenseTypeField}) LIKE upper('%${k}%')`
  ).join(' OR ') + ')'
  return `${datePart} AND ${kwPart}`
}

export async function fetchSource(src, keywords, daysBack, limit = 300) {
  try {
    const params = new URLSearchParams({
      '$where': buildWhere(src, keywords, daysBack),
      '$order': `${src.dateField} DESC`,
      '$limit': String(limit),
    })
    const res = await fetch(`${src.endpoint}?${params}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const rows = await res.json()
    return rows.map(r => normalize(r, src))
  } catch (e) {
    return { error: e.message, srcId: src.id }
  }
}

function normalize(r, src) {
  const addr = [r[src.addrField], r[src.cityField], src.abbr, r[src.zipField]]
    .filter(Boolean).join(', ')
  const dateRaw = r[src.dateField] || ''
  const date = dateRaw.split('T')[0] || ''
  const daysAgo = date
    ? Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 86400000))
    : null
  return {
    id: `${src.id}-${r[src.idField] || Math.random().toString(36).slice(2)}`,
    srcId: src.id,
    srcName: src.name,
    srcAbbr: src.abbr,
    srcColor: src.color,
    name: r[src.nameField] || '—',
    address: addr,
    city: r[src.cityField] || '',
    phone: (r[src.phoneField] || '').replace(/\D/g, '').length >= 7
      ? r[src.phoneField] : '',
    email: src.emailField ? (r[src.emailField] || '') : '',
    licenseType: r[src.licenseTypeField] || '',
    status: r[src.statusField] || '',
    licenseId: r[src.idField] || '',
    date,
    daysAgo,
  }
}
