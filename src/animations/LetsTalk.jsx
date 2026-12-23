import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { siteRequest, useSiteSettings } from '../lib/siteApi.js'
import ContactFluidBackground from './ContactFluidBackground.jsx'
import './LetsTalk.css'

const groups = [
  [
    {
      title: 'What should we call you?',
      fields: [
        { name: 'name', label: 'Name', autoComplete: 'name', maxLength: 120 },
        { name: 'email', label: 'Email', autoComplete: 'email', type: 'email', maxLength: 254 },
        { name: 'company', label: 'Company', autoComplete: 'organization', maxLength: 160 },
        { name: 'role', label: 'Role', autoComplete: 'organization-title', maxLength: 120 },
      ],
    },
    {
      title: 'What does your business\ndo and what industry is it in?',
      fields: [{ name: 'business', label: 'Business and industry', placeholder: 'Tell us what your business does', multiline: true, maxLength: 800 }],
    },
    {
      title: 'How big is your team?',
      name: 'teamSize',
      options: ['1–10', '11–50', '51–200', '201+'],
    },
  ],
  [
    {
      title: 'Which of our products\nare you interested in?',
      name: 'products',
      options: ['Talio', 'MIRA AI', 'Mayalogy', 'Other'],
      multiple: true,
    },
    {
      title: 'Which tools or software\ndo you currently use?',
      fields: [{ name: 'tools', label: 'Current tools or software', placeholder: 'List your tools, or enter “None”', multiline: true, maxLength: 600 }],
    },
    {
      title: 'How many people or\nlocations will use it?',
      fields: [{ name: 'rollout', label: 'Number of people or locations', placeholder: 'e.g. 50 people across 3 locations', maxLength: 200 }],
    },
  ],
  [
    {
      title: 'When do you need it, and is\nthere a reason for that date?',
      fields: [{ name: 'timing', label: 'Target date and reason', placeholder: 'Share your target date and why, or enter “Flexible”', multiline: true, maxLength: 800 }],
    },
    {
      title: 'What would you like\nto do next?',
      name: 'nextAction',
      options: ['Book a demo', 'Start a trial', 'Get pricing', 'Talk to our team'],
    },
  ],
]

const questions = groups.flatMap((group, index) => group.map(question => ({ ...question, group: index + 1 })))

function QuestionFields({ question, values, onChange }) {
  if (question.fields) {
    return (
      <div className="contact-fields">
        {question.fields.map(({ name, label, placeholder = label, multiline, ...attributes }) => {
          const Field = multiline ? 'textarea' : 'input'
          return (
            <label key={name}>
              <span className="contact-sr-only">{label}</span>
              <Field
                {...attributes}
                name={name}
                placeholder={placeholder}
                value={values[name] ?? ''}
                onChange={event => onChange(name, event.target.value)}
                required
                {...(multiline ? { rows: 3 } : {})}
                pattern={attributes.type === 'email' ? /[^\s@]+@[^\s@]+\.[^\s@]+/.source : undefined}
              />
            </label>
          )
        })}
      </div>
    )
  }

  const { name, options, multiple } = question
  const selected = multiple ? values[name] ?? [] : values[name]
  return (
    <div className="contact-choices">
      {options.map(option => {
        const checked = multiple ? selected.includes(option) : selected === option
        return (
          <label className="contact-choice" key={option}>
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={name}
              value={option}
              checked={checked}
              onChange={() => onChange(name, multiple
                ? options.filter(item => item === option ? !checked : selected.includes(item))
                : option)}
            />
            <span>{option}</span>
          </label>
        )
      })}
    </div>
  )
}

export default function LetsTalk() {
  const [index, setIndex] = useState(0)
  const [values, setValues] = useState({})
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(null)
  const heading = useRef(null)
  const requestId = useRef(null)
  const sending = useRef(false)
  const { phone, email, officeAddress } = useSiteSettings()
  const directions = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(officeAddress)
  const question = questions[index]
  const lastQuestion = index === questions.length - 1

  function update(name, value) {
    requestId.current = null
    setError(null)
    setValues(previous => ({ ...previous, [name]: value }))
  }

  function goTo(nextIndex) {
    setError(null)
    setIndex(nextIndex)
    requestAnimationFrame(() => heading.current?.focus())
  }

  async function next(event) {
    event.preventDefault()
    if (sending.current || sent) return

    const blankField = question.fields?.find(field => !values[field.name]?.trim())
    if (blankField) {
      setError({ message: `Please enter your ${blankField.label.toLowerCase()}.` })
      event.currentTarget.elements.namedItem(blankField.name)?.focus()
      return
    }
    if (question.options && !values[question.name]?.length) {
      setError({ message: question.multiple ? 'Select at least one product.' : 'Select an option to continue.' })
      event.currentTarget.querySelector('input')?.focus()
      return
    }
    if (!lastQuestion) {
      goTo(index + 1)
      return
    }

    sending.current = true
    setPending(true)
    setError(null)
    try {
      requestId.current ??= globalThis.crypto.randomUUID()
      const message = [
        ['Role', values.role],
        ['Business and industry', values.business],
        ['Team size', values.teamSize],
        ['Products of interest', values.products.join(', ')],
        ['Current tools', values.tools],
        ['People or locations', values.rollout],
        ['Timing', values.timing],
        ['Preferred next step', values.nextAction],
      ].map(([label, answer]) => `${label}: ${answer.trim()}`).join('\n\n')

      await siteRequest('/api/enquiries', {
        source: 'contact',
        name: values.name.trim(),
        email: values.email.trim(),
        company: values.company.trim(),
        message,
        requestId: requestId.current,
      })
      setSent(true)
      requestAnimationFrame(() => heading.current?.focus())
    } catch (error) {
      const unavailable = !error.status || error.status >= 500
      setError({
        message: unavailable ? 'Your enquiry couldn’t be sent. Please try again.' : error.message,
        offerEmail: unavailable,
      })
    } finally {
      sending.current = false
      setPending(false)
    }
  }

  return (
    <div className="contact-page">
      <section className="contact-stage" aria-labelledby="contact-title">
        <ContactFluidBackground />
        <div className="contact-frame">
          <h1 id="contact-title" className="contact-sr-only">Let’s talk</h1>
          {sent ? (
            <div className="contact-card contact-card--notice">
              <span className="contact-success"><Check size={23} aria-hidden="true" /></span>
              <h2 ref={heading} tabIndex={-1}>Thanks for reaching out.</h2>
              <p>Your enquiry has been received.</p>
            </div>
          ) : (
            <form className="contact-card" onSubmit={next}>
              <div className="contact-progress">
                <div className="contact-progress__labels">
                  <p>One question at a time</p>
                  <p>Step {question.group} of {groups.length}</p>
                </div>
                <progress className="contact-sr-only" value={index + 1} max={questions.length} aria-label={`Question ${index + 1} of ${questions.length}`} />
                <div className="contact-progress__track" aria-hidden="true">
                  <span style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
                </div>
              </div>
              <div className="contact-question" key={index}>
                <h2 id="contact-question" ref={heading} tabIndex={-1}>{question.title}</h2>
                <fieldset aria-labelledby="contact-question" disabled={pending}>
                  {question.multiple && <p className="contact-hint">Select all that apply.</p>}
                  <QuestionFields question={question} values={values} onChange={update} />
                </fieldset>
              </div>
              <p className="contact-error" role="alert">
                {error?.message}
                {error?.offerEmail && email && <> You can also <a href={`mailto:${email}`}>email us</a>.</>}
              </p>
              <div className="contact-actions">
                {index > 0 && (
                  <button type="button" className="contact-back" onClick={() => goTo(index - 1)} disabled={pending}>
                    <ArrowLeft size={16} aria-hidden="true" /> Back
                  </button>
                )}
                <button type="submit" className={`contact-next${lastQuestion ? ' contact-next--submit' : ''}`} disabled={pending}>
                  {pending ? 'Sending…' : lastQuestion ? 'Send enquiry' : 'Next'} <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
              <p className="contact-privacy"><Link to="/privacy">Privacy policy</Link></p>
            </form>
          )}
        </div>
      </section>
      <section className="contact-details" aria-label="Contact details">
        <div>
          <h2>Visit</h2>
          <p><a href={directions} target="_blank" rel="noreferrer">{officeAddress}</a></p>
          <p>Bhopal, Madhya Pradesh, India</p>
        </div>
        {phone && <div><h2>Call</h2><p><a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a></p></div>}
        {email && <div><h2>Email</h2><p><a href={`mailto:${email}`}>{email}</a></p></div>}
      </section>
    </div>
  )
}
