import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

export default function Finance() {
  const { profile } = useAuth()
  const [tab, setTab] = useState('invoices')

  return (
    <div>
      <h1 className="text-2xl mb-6">Finance</h1>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setTab('invoices')}
          className={`px-4 py-2 rounded-md font-bold ${tab === 'invoices' ? 'bg-violet text-white' : 'bg-cream text-violet-deep'}`}
        >
          Invoices & Payments
        </button>
        <button
          onClick={() => setTab('fees')}
          className={`px-4 py-2 rounded-md font-bold ${tab === 'fees' ? 'bg-violet text-white' : 'bg-cream text-violet-deep'}`}
        >
          Fee Types
        </button>
      </div>

      {tab === 'fees' && <FeeTypesTab canEdit={profile?.role === 'principal'} />}
      {tab === 'invoices' && <InvoicesTab />}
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
  const [students, setStudents] = useState([])
  const [feeTypes, setFeeTypes] = useState([])
  const [invoices, setInvoices] = useState(null)
  const [form, setForm] = useState({ student_id: '', fee_type_id: '', term: 'Term 1', academic_year: '', amount_due: '' })
  const [error, setError] = useState('')
  const [expandedId, setExpandedId] = useState(null)

  function loadInvoices() {
    supabase.from('invoices')
      .select('*, students(full_name), fee_types(name)')
      .order('term', { ascending: false })
      .then(({ data }) => setInvoices(data || []))
  }

  useEffect(() => {
    supabase.from('students').select('id, full_name').order('full_name').then(({ data }) => setStudents(data || []))
    supabase.from('fee_types').select('id, name, amount').order('name').then(({ data }) => setFeeTypes(data || []))
    loadInvoices()
  }, [])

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
    loadInvoices()
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8">
        <h2 className="text-xl">Create Invoice</h2>

        <label className="block">
          <span className="block font-bold mb-2">Student</span>
          <select required className="input" value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
            <option value="">Select student…</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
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
      {invoices === null && <p>Loading…</p>}
      <div className="space-y-3">
        {invoices?.map((inv) => (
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
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('payments').insert({
      invoice_id: invoice.id, amount: Number(amount), method, recorded_by: user.id,
    })
    if (error) { setError(error.message); setSaving(false); return }

    // Keep the invoice's amount_paid in sync
    const newPaid = Number(invoice.amount_paid) + Number(amount)
    await supabase.from('invoices').update({ amount_paid: newPaid }).eq('id', invoice.id)

    setSaving(false)
    setAmount('')
    loadPayments()
    onChanged()
  }

  const statusColor = invoice.status === 'paid' ? 'bg-violet text-white'
    : invoice.status === 'partial' ? 'bg-cream text-violet-deep'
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
              <div key={p.id} className="flex items-center justify-between border-b border-cream pb-2">
                <span className="text-base">
                  GH₵{p.amount} · {p.method.replace('_', ' ')} · {new Date(p.paid_at).toLocaleDateString('en-GB')}
                </span>
                <Link to={`/admin/receipt/${p.id}`} className="text-violet-deep underline font-bold text-sm">
                  View Receipt
                </Link>
              </div>
            ))}
            {payments?.length === 0 && <p className="text-base">No payments recorded yet.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
