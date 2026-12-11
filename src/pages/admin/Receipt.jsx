import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

export default function Receipt() {
  const { paymentId } = useParams()
  const [payment, setPayment] = useState(null)
  const [signature, setSignature] = useState(null)
  const [stamp, setStamp] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from('payments')
        .select('*, invoices(term, academic_year, students(full_name), fee_types(name)), profiles:recorded_by(full_name)')
        .eq('id', paymentId).single()

      if (error) { setError(error.message); return }
      setPayment(data)

      const { data: sig } = await supabase.from('signatures').select('image_url').eq('profile_id', data.recorded_by).maybeSingle()
      setSignature(sig?.image_url || null)

      const { data: stampData } = await supabase.from('school_stamp').select('image_url').eq('id', 1).maybeSingle()
      setStamp(stampData?.image_url || null)
    }
    load()
  }, [paymentId])

  if (error) return <p className="text-red-700 font-bold">Couldn't load this receipt: {error}</p>
  if (!payment) return <p>Loading…</p>

  const invoice = payment.invoices

  return (
    <div className="max-w-lg mx-auto">
      <Link to="/admin/finance" className="text-violet-deep underline font-bold print:hidden">← Back to Finance</Link>

      <div className="hidden print:flex items-center gap-3 mb-6 mt-4">
        <img src="/crest.png" alt="" className="w-14 h-14 object-contain" />
        <div>
          <div className="font-display font-bold text-lg">Ashaley Memorial School Complex</div>
          <div className="text-sm">A205 Mensah Road, Ashaiman</div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 mt-4 print:mt-0 mb-6">
        <h1 className="text-2xl">Payment Receipt</h1>
        <button onClick={() => window.print()} className="btn-outline print:hidden whitespace-nowrap">
          Print / Save as PDF
        </button>
      </div>

      {payment.voided && (
        <p className="bg-red-700 text-white font-bold text-center py-2 rounded-md mb-4">
          THIS PAYMENT HAS BEEN VOIDED — NOT VALID
        </p>
      )}

      <div className="plain-card space-y-3 mb-6">
        <Row label="Receipt No." value={payment.id.split('-')[0].toUpperCase()} />
        <Row label="Student" value={invoice?.students?.full_name} />
        <Row label="Fee Type" value={invoice?.fee_types?.name} />
        <Row label="Term" value={`${invoice?.term} (${invoice?.academic_year})`} />
        <Row label="Amount Paid" value={`GH₵${Number(payment.amount).toFixed(2)}`} bold />
        <Row label="Payment Method" value={payment.method.replace('_', ' ')} />
        <Row label="Date" value={new Date(payment.paid_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} />
        <Row label="Recorded By" value={payment.profiles?.full_name} />
      </div>

      <div className="flex flex-wrap gap-6">
        {signature && (
          <div>
            <img src={signature} alt="Signature" className="border-2 border-violet rounded-md bg-white" style={{ width: 150, height: 60, objectFit: 'contain' }} />
            <p className="text-sm font-bold mt-1">Authorized Signature</p>
          </div>
        )}
        {stamp && (
          <div>
            <img src={stamp} alt="School stamp" className="border-2 border-violet rounded-md bg-white" style={{ width: 100, height: 100, objectFit: 'contain' }} />
            <p className="text-sm font-bold mt-1">School Stamp</p>
          </div>
        )}
      </div>
    </div>
  )
}

function Row({ label, value, bold }) {
  return (
    <div className="flex justify-between border-b border-lavender pb-2">
      <span className="font-bold text-violet-deep">{label}</span>
      <span className={bold ? 'font-bold text-lg' : ''}>{value || '—'}</span>
    </div>
  )
}
