//
// Handover prototype routes
// Prepare: project task list (with contact details) -> record decision -> decision recorded
// Complete: setting up (holding) -> handover questions -> check answers -> confirmation
//

const govukPrototypeKit = require('govuk-prototype-kit')
const router = govukPrototypeKit.requests.setupRouter()

// ---------------------------------------------------------------------------
// Shared data
// ---------------------------------------------------------------------------

const PROJECT = {
  schoolName: 'Bradford Moor Community Primary School',
  urn: '107197',
  type: 'Conversion',
  route: 'Voluntary conversion',
  incomingTrust: 'Example Academy Trust',
  trustUkprn: '10060956',
  decisionDate: '12 October 2026',
  conversionDate: '1 December 2026',
  academyOrder: 'AO (Academy order)',
  owner: 'Rachel Harding'
}

const ORGS = {
  // multiple: up to 3 contacts (contact one, contact two (optional), contact 3 (optional))
  trust: { label: 'the trust', heading: 'Trust', start: 'find', multiple: true },
  school: { label: 'the school', heading: 'School', start: 'details', multiple: true },
  la: { label: 'the local authority', heading: 'Local authority', start: 'find' },
  solicitor: { label: 'the solicitor', heading: 'Solicitor', start: 'find' },
  diocese: { label: 'the diocese', heading: 'Diocese', start: 'diocese-needed' }
}

// Contact details "from a previous application" or "another project"
const PREFILL = {
  trust: { name: 'George Furbank', job: 'Chairperson', email: 'G.Furbank@example.sch.uk' },
  school: { name: 'Marcus Smith', job: 'Headteacher', email: 'M.smith@example.sch.uk' },
  la: { name: 'Lucy Packer', job: 'Head of planning', email: 'L.Packer@example.local.uk' },
  solicitor: { name: 'Claudia Pena', job: 'Solicitor', email: 'C.Pena@example.sch.uk' },
  diocese: { name: 'Caden Murley', job: 'Diocese manager', email: 'C.Murley@example.church.uk' }
}

// Second contacts from a previous application or related project (trust and school only)
const PREFILL_2 = {
  trust: { name: 'Amira Khan', job: 'Chief financial officer', email: 'A.Khan@example.sch.uk' },
  school: { name: 'Tom Curry', job: 'School business manager', email: 'T.Curry@example.sch.uk' }
}

const CONTACT_WORDS = { 2: 'contact two', 3: 'contact 3' }
const CONTACT_FIELDS = ['name', 'job', 'email', 'phone', 'primary']

// Contacts entered for an organisation, as [{ n, name, job, email, phone, primary }]
function contactsFor (data, org) {
  const ns = ORGS[org] && ORGS[org].multiple ? [1, 2, 3] : [1]
  return ns.map((n) => {
    const key = n === 1 ? org + '-' : org + '-' + n + '-'
    const c = { n }
    CONTACT_FIELDS.forEach((f) => { c[f] = data[key + f] })
    return c
  }).filter((c) => !blank(c.name))
}

const OTHER_PROJECTS = [
  ['Enmore Church of England Primary School', '123787', 'Manor Hall Academy Trust', 'Jan 2021', '21 April 2026', 'Conversion'],
  ['Castle Hall School: A Specialist Language College', '107784', 'The Macclesfield Academy', 'Oct 2025', '9 September 2025', 'Conversion'],
  ['Rushbury CofE Primary School', '123497', 'The Macclesfield Academy', 'Oct 2025', '8 May 2025', 'Conversion'],
  ['Wood Ley Community Primary School', '124680', 'River Tees Multi-academy Trust', 'Jan 2026', '13 May 2026', 'Conversion'],
  ['King Ecgbert School', '138841', 'Paddy Conversions Test Trust', 'Jan 2026', '31 December 2025', 'Conversion'],
  ['High Storrs School', '145455', 'Paddy Conversions Test Trust', 'Feb 2026', '10 December 2025', 'Conversion'],
  ['Notre Dame High School', '138361', 'Paddy Conversions Test Trust', 'Mar 2026', '10 October 2025', 'Conversion'],
  ['Hillsborough Primary School', '107082', 'Paddy Conversions Test Trust', 'May 2026', '11 January 2025', 'Conversion'],
  ['Hexham Middle School', '143292', 'Cheviot Learning Trust', 'Jun 2026', '17 December 2025', 'Transfer'],
  ['Queen Elizabeth High School', '143291', 'Cheviot Learning Trust', 'Jun 2026', '17 December 2025', 'Transfer']
]

// Prepare "Conversion projects" list (Figma: Prepare flow > "prepare landing").
// Bradford Moor is added at the top with its live status.
const PREPARE_PROJECTS = [
  { name: 'Manchester Academy', urn: '134224', la: 'Manchester', region: 'North West', trust: 'Greater Manchester Academies Trust', decisionDate: '15 October 2026', route: 'Sponsored conversion', assigned: 'Paul Lockwood', status: 'Pre-decision' },
  { name: 'Enmore Church of England Primary School', urn: '123787', la: 'Somerset', region: 'South West', trust: 'Manor Hall Academy Trust', decisionDate: '21 April 2026', route: 'Voluntary conversion', assigned: 'Thomas McInnes', status: 'Approved' },
  { name: 'Wood Ley Community Primary School', urn: '124680', la: 'Stockton-on-Tees', region: 'North East', trust: '', decisionDate: '', route: 'Sponsored conversion', assigned: '', status: 'Pre-decision' },
  { name: 'King Ecgbert School', urn: '138841', la: 'Sheffield', region: 'Yorkshire and the Humber', trust: 'Paddy Conversions Test Trust', decisionDate: '31 December 2026', route: 'Voluntary conversion', assigned: 'Rachel Harding', status: 'Pre-decision' },
  { name: 'Glasshoughton Infant Academy', urn: '140312', la: 'Wakefield', region: 'Yorkshire and the Humber', trust: 'New Trust Inc', decisionDate: '', route: 'Form a MAT Voluntary conversion', assigned: '', status: 'Declined' },
  { name: 'High Storrs School', urn: '145455', la: 'Sheffield', region: 'Yorkshire and the Humber', trust: 'Paddy Conversions Test Trust', decisionDate: '10 December 2026', route: 'Voluntary conversion', assigned: 'Rachel Harding', status: 'Pre-decision' },
  { name: 'St Theresa\'s Catholic Primary School', urn: '101335', la: 'Barnet', region: 'London', trust: 'Yorkshire Collaborative Academy Trust', decisionDate: '10 October 2025', route: 'Sponsored conversion', assigned: 'Thomas McInnes', status: 'Approved' },
  { name: 'Notre Dame High School', urn: '138361', la: 'Sheffield', region: 'Yorkshire and the Humber', trust: 'Paddy Conversions Test Trust', decisionDate: '10 October 2025', route: 'Voluntary conversion', assigned: 'Paul Lockwood', status: 'Deferred' },
  { name: 'Hillsborough Primary School', urn: '107082', la: 'Sheffield', region: 'Yorkshire and the Humber', trust: 'Paddy Conversions Test Trust', decisionDate: '11 January 2026', route: 'Voluntary conversion', assigned: 'Rachel Harding', status: 'Approved' }
]

// Make shared values available to every view
router.use((req, res, next) => {
  res.locals.project = PROJECT
  res.locals.orgs = ORGS
  res.locals.contactsFor = (org) => contactsFor(req.session.data, org)
  next()
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const blank = (v) => v === undefined || v === null || String(v).trim() === ''
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim())
const isSharePoint = (v) => /^(https?:\/\/)?[a-z0-9-]+\.sharepoint\.com\/\S*/i.test(String(v).trim())

// The same message can appear on more than one field (primary contact);
// list it once in the error summary, linking to the first field
function toErrorList (errors) {
  const seen = new Set()
  return Object.keys(errors)
    .filter((key) => !seen.has(errors[key]) && seen.add(errors[key]))
    .map((key) => ({ text: errors[key], href: '#' + key }))
}

function contactStatus (data, org) {
  const s = data[org + '-status']
  if (s === 'completed' || s === 'cannot-add' || s === 'not-needed') return 'completed'
  return 'not-started'
}

function rcsYes (data) { return data.rcs === 'yes' }

// Which handover step should someone resume at?
function firstUnanswered (data) {
  if (blank(data.rcs)) return 'rcs'
  if (!data['details-seen']) return 'handover-details'
  if (rcsYes(data) && validateHandoverDetails(data).count) return 'handover-details'
  if (validateSharePoint(data).count) return 'sharepoint'
  if (blank(data['two-ri'])) return 'two-ri'
  return 'check-answers'
}

function draftStarted (data) {
  return !blank(data.rcs) || !blank(data['school-link']) || !blank(data['two-ri'])
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

function validateHandoverDetails (data) {
  const e = {}
  const required = rcsYes(data)
  // Keep errors in the same order as the questions on the page
  if (required) {
    if (blank(data['date-discussed'])) e['date-discussed'] = 'Select yes if the provisional conversion date has been discussed with the local authority'
    else if (data['date-discussed'] === 'no' && blank(data['date-reason'])) e['date-reason'] = 'Enter why the provisional conversion date has not been discussed yet'
    if (blank(data.proforma)) e.proforma = 'Select whether the local authority proforma has been received'
    else if (data.proforma === 'not-requested' && blank(data['proforma-reason'])) e['proforma-reason'] = 'Enter why the local authority proforma has not been requested yet'
    if (blank(data['intro-email'])) e['intro-email'] = 'Select yes if the introduction and next steps email has been sent'
    else if (data['intro-email'] === 'no' && blank(data['email-reason'])) e['email-reason'] = 'Enter why the introduction email has not been sent yet'
    if (blank(data.sfso)) e.sfso = 'Enter the name of the SFSO lead'
  }
  for (const f of ['date-reason', 'proforma-reason', 'email-reason', 'other-notes']) {
    if (!blank(data[f]) && String(data[f]).length > 500) e[f] = 'This must be 500 characters or less'
  }
  return { errors: e, count: Object.keys(e).length }
}

function validateSharePoint (data) {
  const e = {}
  if (blank(data['school-link'])) e['school-link'] = 'Enter a link to the school SharePoint folder'
  else if (!isSharePoint(data['school-link'])) e['school-link'] = 'Enter a SharePoint link in the correct format, like https://educationgovuk.sharepoint.com/sites/…'
  if (blank(data['trust-link'])) e['trust-link'] = 'Enter a link to the incoming trust SharePoint folder'
  else if (!isSharePoint(data['trust-link'])) e['trust-link'] = 'Enter a SharePoint link in the correct format, like https://educationgovuk.sharepoint.com/sites/…'
  return { errors: e, count: Object.keys(e).length }
}

function validateOneContact (data, org, n, e) {
  const key = n === 1 ? org + '-' : org + '-' + n + '-'
  const id = n === 1 ? 'contact-' : 'contact-' + n + '-'
  const v = (f) => data[key + f]
  const forWho = n === 1 ? '' : ' for ' + CONTACT_WORDS[n]
  // Optional contacts are only checked once something has been entered
  if (n > 1 && CONTACT_FIELDS.every((f) => blank(v(f)))) return
  if (blank(v('name'))) e[id + 'name'] = 'Enter a full name' + forWho
  if (blank(v('job'))) e[id + 'job'] = 'Enter a job title' + forWho
  if (blank(v('email'))) e[id + 'email'] = 'Enter an email address' + forWho
  else if (!isEmail(v('email'))) e[id + 'email'] = 'Enter an email address in the correct format, like name@example.com'
  if (!blank(v('phone')) && !/^[0-9+()\s-]{10,20}$/.test(String(v('phone')))) e[id + 'phone'] = 'Enter a phone number, like 01632 960 001 or 07700 900 982'
  if (blank(v('primary'))) e[id + 'primary'] = 'Select yes if ' + (n === 1 ? 'this person' : CONTACT_WORDS[n]) + ' is the primary project contact for the organisation'
}

function validateContact (data, org) {
  const e = {}
  const ns = ORGS[org] && ORGS[org].multiple ? [1, 2, 3] : [1]
  ns.forEach((n) => validateOneContact(data, org, n, e))
  // Only one contact for an organisation can be the primary contact.
  // Show the error on every contact answered "Yes" rather than picking one.
  const primaries = ns.filter((n) => data[(n === 1 ? org + '-' : org + '-' + n + '-') + 'primary'] === 'yes')
  if (primaries.length > 1) {
    primaries.forEach((n) => {
      e[(n === 1 ? 'contact-' : 'contact-' + n + '-') + 'primary'] = 'Invalid selection of Primary Contact, only one contact can be Primary'
    })
  }
  return { errors: e, count: Object.keys(e).length }
}

// ---------------------------------------------------------------------------
// Prototype start page settings
// ---------------------------------------------------------------------------

router.get('/', (req, res) => {
  res.render('index', { updated: req.query.updated === '1' })
})

router.post('/settings', (req, res) => {
  res.redirect('/?updated=1')
})

// ---------------------------------------------------------------------------
// PREPARE
// ---------------------------------------------------------------------------

// Prepare landing: Conversion projects (search and filters work on the example list)
router.get('/prepare/conversions', (req, res) => {
  const data = req.session.data
  const q = req.query
  const list = (v) => [].concat(v || []).filter((x) => x && x !== '_unchecked')
  const ours = {
    name: PROJECT.schoolName, urn: PROJECT.urn, la: 'Bradford', region: 'Yorkshire and the Humber',
    trust: PROJECT.incomingTrust, decisionDate: PROJECT.decisionDate, route: PROJECT.route,
    assigned: PROJECT.owner, status: isDecided(data) ? 'Approved' : 'Pre-decision', ours: true
  }
  const all = [ours].concat(PREPARE_PROJECTS)
  const filters = {
    search: String(q['prepare-search'] || '').trim(),
    assigned: list(q['filter-assigned']),
    region: list(q['filter-region']),
    la: list(q['filter-la']),
    status: list(q['filter-status'])
  }
  const term = filters.search.toLowerCase()
  const projects = all.filter((p) =>
    (!term || [p.name, p.urn, p.trust].some((v) => v.toLowerCase().includes(term))) &&
    (!filters.assigned.length || filters.assigned.includes(p.assigned || 'Unassigned')) &&
    (!filters.region.length || filters.region.includes(p.region)) &&
    (!filters.la.length || filters.la.includes(p.la)) &&
    (!filters.status.length || filters.status.includes(p.status))
  )
  const options = (key) => [...new Set(all.map((p) => p[key] || 'Unassigned'))].sort()
  const filtering = !!(term || filters.assigned.length || filters.region.length || filters.la.length || filters.status.length)
  res.render('prepare/conversions', {
    projects,
    filters,
    filtering,
    options: { assigned: options('assigned'), region: options('region'), la: options('la'), status: ['Pre-decision', 'Approved', 'Declined', 'Deferred'] }
  })
})

// Start the Prepare journey again: pre-decision, no contacts or handover answers.
// Scenario settings from the start page are kept.
const SETTINGS = ['previous-contacts', 'setup-outcome', 'setup-delay']
router.get('/prepare/start', (req, res) => {
  const data = req.session.data
  Object.keys(data).forEach((k) => { if (!SETTINGS.includes(k)) delete data[k] })
  res.redirect('/prepare/project')
})

const isDecided = (data) => data.decision === 'approved'
const missingContacts = (data) => Object.keys(ORGS).filter((org) => contactStatus(data, org) !== 'completed')

// Once the project is approved it is locked in Prepare
router.use('/prepare/contacts', (req, res, next) => {
  if (isDecided(req.session.data)) return res.redirect('/prepare/project')
  next()
})

router.get('/prepare/project', (req, res) => {
  const data = req.session.data
  const contactItems = Object.keys(ORGS).map((org) => {
    const s = data[org + '-status']
    let hint
    if (s === 'cannot-add') hint = 'Contact not added: ' + data[org + '-reason']
    else if (s === 'not-needed') hint = 'Not needed for this school'
    else if (s === 'completed') hint = contactsFor(data, org).map((c) => c.name + ', ' + c.job).join('; ')
    const item = {
      title: { text: ORGS[org].heading },
      href: isDecided(data) ? null : '/prepare/contacts/' + org,
      status: contactStatus(data, org) === 'completed'
        ? { text: 'Completed' }
        : { tag: { text: 'Not started', classes: 'govuk-tag--grey' } }
    }
    if (hint) item.hint = { text: hint }
    return item
  })
  const movedDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  res.render('prepare/project', { contactItems, movedDate, decided: isDecided(data) })
})

// Start a contact task
router.get('/prepare/contacts/:org', (req, res) => {
  const org = req.params.org
  if (!ORGS[org]) return res.redirect('/prepare/project')
  res.redirect('/prepare/contacts/' + org + '/' + ORGS[org].start)
})

// Diocese: do you need one?
router.get('/prepare/contacts/diocese/diocese-needed', (req, res) => {
  res.render('prepare/diocese-needed', { org: 'diocese' })
})

router.post('/prepare/contacts/diocese/diocese-needed', (req, res) => {
  const data = req.session.data
  if (blank(data['diocese-needed'])) {
    const errors = { 'diocese-needed': 'Select yes if you need to include a contact for a diocese' }
    return res.render('prepare/diocese-needed', { org: 'diocese', errors, errorList: toErrorList(errors) })
  }
  if (data['diocese-needed'] === 'no') {
    data['diocese-status'] = 'not-needed'
    return res.redirect('/prepare/project')
  }
  res.redirect('/prepare/contacts/diocese/find')
})

// Find a contact from another project (local authority, solicitor, diocese)
router.get('/prepare/contacts/:org/find', (req, res) => {
  res.render('prepare/find-contact', { org: req.params.org })
})

router.post('/prepare/contacts/:org/find', (req, res) => {
  const org = req.params.org
  const data = req.session.data
  const urn = String(data[org + '-lookup-urn'] || '').trim()
  let error
  if (blank(urn)) error = 'Enter a school URN'
  else if (!/^\d{6}$/.test(urn)) error = 'URN must be 6 numbers, like 107197'
  if (error) {
    const errors = { 'lookup-urn': error }
    return res.render('prepare/find-contact', { org, errors, errorList: toErrorList(errors) })
  }
  data[org + '-source'] = 'other-project'
  res.redirect('/prepare/contacts/' + org + '/details')
})

// Add a contact (pre-filled where details are available)
function contactPrefill (data, org) {
  if (!blank(data[org + '-name'])) return { prefilledFrom: null }
  // The school pre-fills from a previous application; the trust, LA, solicitor and diocese
  // pre-fill after "Find a contact from another project"
  const fromPrevious = org === 'school' && data['previous-contacts'] !== 'no'
  const fromOther = data[org + '-source'] === 'other-project'
  if (fromPrevious || fromOther) {
    const p = PREFILL[org]
    data[org + '-name'] = p.name
    data[org + '-job'] = p.job
    data[org + '-email'] = p.email
    const p2 = PREFILL_2[org]
    if (p2 && blank(data[org + '-2-name'])) {
      data[org + '-2-name'] = p2.name
      data[org + '-2-job'] = p2.job
      data[org + '-2-email'] = p2.email
    }
    return { prefilledFrom: fromOther ? 'another project' : 'a previous application' }
  }
  return { prefilledFrom: null }
}

router.get('/prepare/contacts/:org/details', (req, res) => {
  const org = req.params.org
  const data = req.session.data
  if (req.query.manual) { data[org + '-source'] = 'manual' }
  const { prefilledFrom } = contactPrefill(data, org)
  res.render('prepare/contact-details', { org, prefilledFrom, data, contact3Open: !blank(data[org + '-3-name']) })
})

router.post('/prepare/contacts/:org/details', (req, res) => {
  const org = req.params.org
  const data = req.session.data
  const { errors, count } = validateContact(data, org)
  if (count) {
    const contact3Open = Object.keys(errors).some((k) => k.startsWith('contact-3-')) || !blank(data[org + '-3-name'])
    return res.render('prepare/contact-details', { org, errors, errorList: toErrorList(errors), contact3Open })
  }
  data[org + '-status'] = 'completed'
  data[org + '-reason'] = ''
  res.redirect('/prepare/project')
})

// I cannot add a contact
router.get('/prepare/contacts/:org/cannot-add', (req, res) => {
  res.render('prepare/cannot-add', { org: req.params.org })
})

router.post('/prepare/contacts/:org/cannot-add', (req, res) => {
  const org = req.params.org
  const data = req.session.data
  if (blank(data[org + '-reason'])) {
    const errors = { reason: 'Enter why you are not able to add a contact' }
    return res.render('prepare/cannot-add', { org, errors, errorList: toErrorList(errors) })
  }
  data[org + '-status'] = 'cannot-add'
  res.redirect('/prepare/project')
})

// Record a decision (simplified to one page for this prototype)
// Contacts must be added (or a reason given) before a decision can be recorded
router.get('/prepare/decision', (req, res) => {
  const data = req.session.data
  if (isDecided(data)) return res.redirect('/prepare/decision-recorded')
  res.render('prepare/decision', { missing: missingContacts(data) })
})

router.post('/prepare/decision', (req, res) => {
  const data = req.session.data
  // The kit has already saved the posted answer, so check when a decision was actually recorded
  if (data.decidedAt) return res.redirect('/prepare/decision-recorded')
  const missing = missingContacts(data)
  if (missing.length) {
    delete data.decision
    return res.render('prepare/decision', { missing })
  }
  if (blank(data.decision)) {
    const errors = { decision: 'Select the decision' }
    return res.render('prepare/decision', { errors, errorList: toErrorList(errors) })
  }
  if (data.decision === 'approved') {
    data.decidedAt = Date.now()
    return res.redirect('/prepare/decision-recorded')
  }
  res.redirect('/prepare/project')
})

router.get('/prepare/decision-recorded', (req, res) => res.render('prepare/decision-recorded'))

// ---------------------------------------------------------------------------
// COMPLETE
// ---------------------------------------------------------------------------

// Projects to hand over (current design)
router.get('/complete/projects-to-hand-over', (req, res) => {
  const data = req.session.data
  const search = String(req.query.search || '').trim()

  // Search by URN (or school name). Bradford Moor is always findable by search,
  // even if the decision hasn't been recorded in this session, so researchers can jump straight in.
  if (search) {
    const term = search.toLowerCase()
    const matches = (name, urn) => urn === search || (term.length > 2 && (urn.includes(term) || name.toLowerCase().includes(term)))
    return res.render('complete/projects-to-hand-over', {
      search,
      others: OTHER_PROJECTS.filter((p) => matches(p[0], p[1])),
      showOurs: !data.handedOver && matches(PROJECT.schoolName, PROJECT.urn),
      started: draftStarted(data),
      saved: false
    })
  }

  res.render('complete/projects-to-hand-over', {
    others: OTHER_PROJECTS,
    showOurs: data.decision === 'approved' && !data.handedOver,
    started: draftStarted(data),
    saved: req.query.saved === '1'
  })
})

// Continue handover: skip the check page and resume at the first unanswered question
router.get('/complete/handover/continue', (req, res) => {
  res.redirect('/complete/handover/' + firstUnanswered(req.session.data))
})

// Check you have the right project (only when starting a handover from the list)
router.get('/complete/handover/check-project', (req, res) => res.render('complete/check-project'))

router.post('/complete/handover/check-project', (req, res) => {
  res.redirect('/complete/handover/' + firstUnanswered(req.session.data))
})

// Holding page while Complete creates the project (5 to 60 seconds in the live service)
router.get('/complete/handover/setting-up', (req, res) => {
  res.render('complete/setting-up', { waitSeconds: Number(req.session.data['setup-delay'] || 6) })
})

router.get('/complete/handover/setting-up/check', (req, res) => {
  const data = req.session.data
  if (data.handedOver) return res.redirect('/complete/handover/already-handed-over')
  if (data['setup-outcome'] === 'timeout' && !req.query.retry) return res.redirect('/complete/handover/taking-longer')
  res.redirect('/complete/handover/' + firstUnanswered(data))
})

router.get('/complete/handover/taking-longer', (req, res) => res.render('complete/taking-longer'))
router.get('/complete/handover/already-handed-over', (req, res) => res.render('complete/already-handed-over'))

// Generic handler for handover question pages
function handoverStep (view, validate, next) {
  router.get('/complete/handover/' + view, (req, res) => {
    res.render('complete/' + view, { change: req.query.change === '1' })
  })
  router.post('/complete/handover/' + view, (req, res) => {
    const data = req.session.data
    const change = req.query.change === '1'
    if (req.body.action === 'save') return res.redirect('/complete/projects-to-hand-over?saved=1')
    const { errors, count } = validate(data)
    if (count) return res.render('complete/' + view, { errors, errorList: toErrorList(errors), change })
    const dest = typeof next === 'function' ? next(data, change) : next
    res.redirect(dest)
  })
}

handoverStep('rcs', (data) => {
  const e = {}
  if (blank(data.rcs)) e.rcs = 'Select yes if Regional Casework Services will manage this project'
  return { errors: e, count: Object.keys(e).length }
}, (data, change) => {
  // Changing No to Yes from check answers: required details must now be collected
  if (change && rcsYes(data) && validateHandoverDetails(data).count) return '/complete/handover/handover-details?change=1'
  return change ? '/complete/handover/check-answers' : '/complete/handover/handover-details'
})

handoverStep('handover-details', validateHandoverDetails, (data, change) => {
  // Throw away reasons that no longer apply
  if (data['date-discussed'] !== 'no') data['date-reason'] = ''
  if (data.proforma !== 'not-requested') data['proforma-reason'] = ''
  if (data['intro-email'] !== 'no') data['email-reason'] = ''
  data['details-seen'] = true
  return change ? '/complete/handover/check-answers' : '/complete/handover/sharepoint'
})

handoverStep('sharepoint', validateSharePoint, (data, change) => change ? '/complete/handover/check-answers' : '/complete/handover/two-ri')

handoverStep('two-ri', (data) => {
  const e = {}
  if (blank(data['two-ri'])) e['two-ri'] = 'Select yes if this conversion is due to intervention following 2RI'
  return { errors: e, count: Object.keys(e).length }
}, '/complete/handover/check-answers')

// Check answers
router.get('/complete/handover/check-answers', (req, res) => {
  const data = req.session.data
  const next = firstUnanswered(data)
  if (next !== 'check-answers') return res.redirect('/complete/handover/' + next)
  res.render('complete/check-answers')
})

router.post('/complete/handover/check-answers', (req, res) => {
  const data = req.session.data
  if (data.handedOver) return res.redirect('/complete/handover/already-handed-over')
  const next = firstUnanswered(data)
  if (next !== 'check-answers') return res.redirect('/complete/handover/' + next)
  data.handedOver = true
  res.redirect('/complete/handover/confirmation')
})

router.get('/complete/handover/confirmation', (req, res) => res.render('complete/confirmation'))

// Change a contact from check answers (contacts came from Prepare)
router.get('/complete/handover/contacts/:org', (req, res) => {
  res.render('complete/contact-details', { org: req.params.org })
})

router.post('/complete/handover/contacts/:org', (req, res) => {
  const org = req.params.org
  const data = req.session.data
  const { errors, count } = validateContact(data, org)
  if (count) return res.render('complete/contact-details', { org, errors, errorList: toErrorList(errors) })
  data[org + '-status'] = 'completed'
  data[org + '-reason'] = ''
  res.redirect('/complete/handover/check-answers')
})

module.exports = router
