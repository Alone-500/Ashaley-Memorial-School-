import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'
import { useCurrentTerm } from '../../lib/useCurrentTerm'

export default function Finance() {
  const { profile } = useAuth()
  const [tab, setTab] = useState('invoices')

  return (
    <div>
      <h1 className="text-2xl mb-6">Finance</h1>

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setTab('invoices')}
          className={`px-4 py-2 rounded-md font-bold ${tab === 'invoices' ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'}`}
        >
          Invoices & Payments
        </button>
        <button
          onClick={() => setTab('fees')}
          className={`px-4 py-2 rounded-md font-bold ${tab === 'fees' ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'}`}
        >
          Fee Types
        </button>
        <button
          onClick={() => setTab('expenditures')}
          className={`px-4 py-2 rounded-md font-bold ${tab === 'expenditures' ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'}`}
        >
          Expenditures
        </button>
      </div>

      {tab === 'fees' && <FeeTypesTab canEdit={profile?.role === 'principal'} />}
      {tab === 'invoices' && <InvoicesTab />}
      {tab === 'expenditures' && <ExpendituresTab profile={profile} />}
    </div>
  )
}

// ---------- Fee Types (principal edits prices, accountant views only) ----------
function FeeTypesTab({ canEdit }) {
  const [feeTypes, setFeeTypes] = useState(null)
  const [form, setForm] = useState({ name: '', amount: '' })
  const [error, setError] = useState('')

  function load() {
    supabase.from('fee_types').select('*').order('name').then(({ data }) => setFeeTypes(data || []))
  }
  useEffect(load, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('fee_types').insert({
      name: form.name, amount: Number(form.amount), updated_by: user.id,
    })
    if (error) { setError(error.message); return }
    setForm({ name: '', amount: '' })
    load()
  }

  async function updateAmount(id, amount) {
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('fee_types').update({ amount: Number(amount), updated_by: user.id, updated_at: new Date().toISOString() }).eq('id', id)
    load()
  }

  return (
    <div>
      {canEdit && (
        <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8 max-w-md">
          <h2 className="text-xl">Add Fee Type</h2>
          <label className="block">
            <span className="block font-bold mb-2">Name</span>
            <input required className="input" placeholder="e.g. School Fees, PTA, Printing"
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="block">
            <span className="block font-bold mb-2">Amount (GH₵)</span>
            <input required type="number" min="0" step="0.01" className="input"
              value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </label>
          {error && <p className="text-red-700 font-bold">{error}</p>}
          <button type="submit" className="btn-solid">Add Fee Type</button>
        </form>
      )}

      <h2 className="text-xl mb-4">Current Fees</h2>
      {feeTypes === null && <p>Loading…</p>}
      <div className="space-y-2">
        {feeTypes?.map((f) => (
          <div key={f.id} className="plain-card flex items-center justify-between gap-4">
            <span className="font-bold">{f.name}</span>
            {canEdit ? (
              <input
                type="number" min="0" step="0.01"
                className="input w-32"
                defaultValue={f.amount}
                onBlur={(e) => e.target.value !== String(f.amount) && updateAmount(f.id, e.target.value)}
              />
            ) : (
              <span className="font-bold">GH₵{Number(f.amount).toFixed(2)}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------- Invoices & Payments ----------
function InvoicesTab() {
  const { academicYear: defaultYear, term: defaultTerm } = useCurrentTerm()
  const [classes, setClasses] = useState([])
  const [selectedClassId, setSelectedClassId] = useState('')
  const [classStudents, setClassStudents] = useState([])
  const [feeTypes, setFeeTypes] = useState([])
  const [invoices, setInvoices] = useState(null)
  const [invoiceFilterClassId, setInvoiceFilterClassId] = useState('')
  const [form, setForm] = useState({ student_id: '', fee_type_id: '', term: 'Term 1', academic_year: '', amount_due: '' })
  const [error, setError] = useState('')
  const [expandedId, setExpandedId] = useState(null)

  // Pre-fill from the current term setting, once, without overwriting anything the user already typed
  useEffect(() => {
    if (defaultYear && !form.academic_year) {
      setForm((f) => ({ ...f, term: defaultTerm, academic_year: defaultYear }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultYear, defaultTerm])

  function loadInvoices() {
    supabase.from('invoices')
      .select('*, students(full_name, current_class_id), fee_types(name)')
      .order('term', { ascending: false })
      .then(({ data }) => setInvoices(data || []))
  }

  useEffect(() => {
    supabase.from('classes').select('id, academic_year, class_levels(name)').order('academic_year', { ascending: false })
      .then(({ data }) => setClasses(data || []))
    supabase.from('fee_types').select('id, name, amount').order('name').then(({ data }) => setFeeTypes(data || []))
    loadInvoices()
  }, [])

  // Class picked first — only then do we load that class's students,
  // instead of one flat dropdown of all ~300 students
  useEffect(() => {
    if (!selectedClassId) { setClassStudents([]); return }
    supabase.from('students').select('id, full_name')
      .eq('current_class_id', selectedClassId).order('full_name')
      .then(({ data }) => setClassStudents(data || []))
  }, [selectedClassId])

  function handleFeeTypeChange(feeTypeId) {
    const ft = feeTypes.find((f) => f.id === feeTypeId)
    setForm({ ...form, fee_type_id: feeTypeId, amount_due: ft ? ft.amount : '' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.from('invoices').insert({
      student_id: form.student_id, fee_type_id: form.fee_type_id,
      term: form.term, academic_year: form.academic_year, amount_due: Number(form.amount_due),
    })
    if (error) { setError(error.message); return }
    setForm({ student_id: '', fee_type_id: '', term: 'Term 1', academic_year: form.academic_year, amount_due: '' })
    setSelectedClassId('')
    loadInvoices()
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8">
        <h2 className="text-xl">Create Invoice</h2>

        <label className="block">
          <span className="block font-bold mb-2">Class</span>
          <select className="input" value={selectedClassId}
            onChange={(e) => { setSelectedClassId(e.target.value); setForm({ ...form, student_id: '' }) }}>
            <option value="">Select class…</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.class_levels?.name} ({c.academic_year})</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block font-bold mb-2">Student</span>
          <select required disabled={!selectedClassId} className="input" value={form.student_id}
            onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
            <option value="">{selectedClassId ? 'Select student…' : 'Choose a class first'}</option>
            {classStudents.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </label>

        <label className="block">
          <span className="block font-bold mb-2">Fee Type</span>
          <select required className="input" value={form.fee_type_id} onChange={(e) => handleFeeTypeChange(e.target.value)}>
            <option value="">Select fee type…</option>
            {feeTypes.map((f) => <option key={f.id} value={f.id}>{f.name} (GH₵{f.amount})</option>)}
          </select>
        </label>

        <div className="flex gap-3">
          <label className="block flex-1">
            <span className="block font-bold mb-2">Term</span>
            <select className="input" value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })}>
              <option>Term 1</option><option>Term 2</option><option>Term 3</option>
            </select>
          </label>
          <label className="block flex-1">
            <span className="block font-bold mb-2">Academic Year</span>
            <input required className="input" placeholder="2026/2027" value={form.academic_year}
              onChange={(e) => setForm({ ...form, academic_year: e.target.value })} />
          </label>
        </div>

        <label className="block">
          <span className="block font-bold mb-2">Amount Due (GH₵)</span>
          <input required type="number" min="0" step="0.01" className="input"
            value={form.amount_due} onChange={(e) => setForm({ ...form, amount_due: e.target.value })} />
        </label>

        {error && <p className="text-red-700 font-bold">{error}</p>}
        <button type="submit" className="btn-solid">Create Invoice</button>
      </form>

      <h2 className="text-xl mb-4">Invoices</h2>

      <label className="block max-w-sm mb-4">
        <span className="block font-bold mb-2">Filter by Class</span>
        <select className="input" value={invoiceFilterClassId} onChange={(e) => setInvoiceFilterClassId(e.target.value)}>
          <option value="">All classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.class_levels?.name} ({c.academic_year})</option>
          ))}
        </select>
      </label>

      {invoices === null && <p>Loading…</p>}
      <div className="space-y-3">
        {invoices
          ?.filter((inv) => !invoiceFilterClassId || inv.students?.current_class_id === invoiceFilterClassId)
          .map((inv) => (
          <InvoiceRow
            key={inv.id}
            invoice={inv}
            expanded={expandedId === inv.id}
            onToggle={() => setExpandedId(expandedId === inv.id ? null : inv.id)}
            onChanged={loadInvoices}
          />
        ))}
      </div>
    </div>
  )
}

function InvoiceRow({ invoice, expanded, onToggle, onChanged }) {
  const [payments, setPayments] = useState(null)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('cash')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function loadPayments() {
    supabase.from('payments').select('*').eq('invoice_id', invoice.id).order('paid_at', { ascending: false })
      .then(({ data }) => setPayments(data || []))
  }
  useEffect(() => { if (expanded) loadPayments() }, [expanded]) // eslint-disable-line react-hooks/exhaustive-deps

  async function recordPayment(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    // record_payment does the insert + invoice balance update atomically,
    // and rejects overpayment server-side rather than trusting the client
    const { error } = await supabase.rpc('record_payment', {
      p_invoice_id: invoice.id, p_amount: Number(amount), p_method: method,
    })
    setSaving(false)
    if (error) { setError(error.message); return }

    setAmount('')
    loadPayments()
    onChanged()
  }

  async function handleVoid(paymentId) {
    setError('')
    const { error } = await supabase.rpc('void_payment', { p_payment_id: paymentId })
    if (error) { setError(error.message); return }
    loadPayments()
    onChanged()
  }

  const statusColor = invoice.status === 'paid' ? 'bg-violet text-white'
    : invoice.status === 'partial' ? 'bg-lavender text-violet-deep'
    : 'bg-white border-2 border-violet text-violet-deep'

  return (
    <div className="plain-card">
      <button onClick={onToggle} className="w-full flex items-center justify-between gap-4 text-left">
        <div>
          <div className="font-bold text-lg">{invoice.students?.full_name}</div>
          <div className="text-base">{invoice.fee_types?.name} — {invoice.term} ({invoice.academic_year})</div>
        </div>
        <div className="text-right">
          <div className="font-bold">GH₵{invoice.amount_paid} / {invoice.amount_due}</div>
          <span className={`text-sm font-bold py-0.5 px-2 rounded-full capitalize ${statusColor}`}>{invoice.status}</span>
        </div>
      </button>

      {expanded && (
        <div className="mt-4 space-y-4">
          <form onSubmit={recordPayment} className="flex flex-col sm:flex-row gap-2">
            <input required type="number" min="0" step="0.01" placeholder="Amount" className="input"
              value={amount} onChange={(e) => setAmount(e.target.value)} />
            <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="cash">Cash</option>
              <option value="mobile_money">Mobile Money</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
            <button type="submit" disabled={saving} className="btn-solid whitespace-nowrap">
              {saving ? 'Saving…' : 'Record Payment'}
            </button>
          </form>
          {error && <p className="text-red-700 font-bold">{error}</p>}

          <div className="space-y-2">
            {payments?.map((p) => (
              <div key={p.id} className={`flex items-center justify-between border-b border-lavender pb-2 ${p.voided ? 'opacity-50' : ''}`}>
                <span className="text-base">
                  GH₵{p.amount} · {p.method.replace('_', ' ')} · {new Date(p.paid_at).toLocaleDateString('en-GB')}
                  {p.voided && <span className="ml-2 font-bold text-violet-deep">(Voided)</span>}
                </span>
                <div className="flex items-center gap-3">
                  <Link to={`/admin/receipt/${p.id}`} className="text-violet-deep underline font-bold text-sm">
                    View Receipt
                  </Link>
                  {!p.voided && (
                    <button onClick={() => handleVoid(p.id)} className="text-red-700 underline font-bold text-sm">
                      Void
                    </button>
                  )}
                </div>
              </div>
            ))}
            {payments?.length === 0 && <p className="text-base">No payments recorded yet.</p>}
          </div>
        </div>
      )}
    </div>
  )
}

// ---------- Expenditures (accountant submits, principal approves) ----------
function ExpendituresTab({ profile }) {
  const { academicYear: defaultYear } = useCurrentTerm()
  const [expenditures, setExpenditures] = useState(null)
  const [form, setForm] = useState({ description: '', amount: '', category: '', academic_year: '' })
  const [error, setError] = useState('')
  const isPrincipal = profile?.role === 'principal'
  const isAccountant = profile?.role === 'accountant'

  useEffect(() => {
    if (defaultYear && !form.academic_year) setForm((f) => ({ ...f, academic_year: defaultYear }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultYear])

  function load() {
    supabase.from('expenditures').select('*, requested:requested_by(full_name), approved:approved_by(full_name)')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setExpenditures(data)
      })
  }
  useEffect(load, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('expenditures').insert({
      description: form.description, amount: Number(form.amount), category: form.category,
      academic_year: form.academic_year, requested_by: user.id,
    })
    if (error) { setError(error.message); return }
    setForm({ description: '', amount: '', category: '', academic_year: form.academic_year })
    load()
  }

  async function handleDecision(id, status) {
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('expenditures').update({ status, approved_by: user.id }).eq('id', id)
    if (error) setError(error.message)
    else load()
  }

  const approvedTotal = expenditures?.filter((e) => e.status === 'approved')
    .reduce((sum, e) => sum + Number(e.amount), 0) || 0

  return (
    <div>
      {isAccountant && (
        <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8 max-w-md">
          <h2 className="text-xl">Request Expenditure</h2>
          <label className="block">
            <span className="block font-bold mb-2">Description</span>
            <input required className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <label className="block">
            <span className="block font-bold mb-2">Amount (GH₵)</span>
            <input required type="number" min="0" step="0.01" className="input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </label>
          <label className="block">
            <span className="block font-bold mb-2">Category</span>
            <input className="input" placeholder="e.g. Supplies, Maintenance, Utilities" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </label>
          <label className="block">
            <span className="block font-bold mb-2">Academic Year</span>
            <input required className="input" value={form.academic_year} onChange={(e) => setForm({ ...form, academic_year: e.target.value })} />
          </label>
          {error && <p className="text-red-700 font-bold">{error}</p>}
          <button type="submit" className="btn-solid w-full">Submit for Approval</button>
        </form>
      )}

      <div className="plain-card mb-6 text-center">
        <div className="text-2xl font-bold text-violet-deep">GH₵{approvedTotal.toFixed(2)}</div>
        <div className="text-sm font-bold">Total Approved Expenditure</div>
      </div>

      <h2 className="text-xl mb-4">Expenditures</h2>
      {expenditures === null && <p>Loading…</p>}
      <div className="space-y-3">
        {expenditures?.map((exp) => (
          <div key={exp.id} className="plain-card">
            <div className="flex items-center justify-between gap-4 mb-1">
              <span className="font-bold">{exp.description}</span>
              <span className={`text-sm font-bold py-0.5 px-2 rounded-full capitalize ${
                exp.status === 'approved' ? 'bg-violet text-white' : exp.status === 'rejected' ? 'bg-red-700 text-white' : 'bg-lavender text-violet-deep'
              }`}>{exp.status}</span>
            </div>
            <div className="text-base mb-1">GH₵{exp.amount} — {exp.category || 'Uncategorized'} — {exp.academic_year}</div>
            <div className="text-sm text-ink">Requested by {exp.requested?.full_name}</div>

            {isPrincipal && exp.status === 'pending' && (
              <div className="flex gap-2 mt-3">
                <button onClick={() => handleDecision(exp.id, 'approved')} className="btn-solid flex-1">Approve</button>
                <button onClick={() => handleDecision(exp.id, 'rejected')} className="btn-outline flex-1">Reject</button>
              </div>
            )}
          </div>
        ))}
        {expenditures?.length === 0 && <p>No expenditures recorded yet.</p>}
      </div>
    </div>
  )
}
