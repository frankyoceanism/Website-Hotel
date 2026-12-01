import { useState } from 'react'
import faqs from '../../data/faq.js'
import './faq.css'

function ChevronDown() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M6 9l6 6 6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Faq() {
  const [openId, setOpenId] = useState(null)

  const toggle = (id) => {
    setOpenId((current) => (current === id ? null : id))
  }

  return (
    <section className="faq">
      <h2 className="faq__heading">Frequently Asked Questions</h2>

      <div className="faq__list">
        {faqs.map((item) => {
          const isOpen = item.id === openId
          return (
            <div key={item.id} className="faq__item">
              <button
                className="faq__question"
                onClick={() => toggle(item.id)}
                aria-expanded={isOpen}
              >
                {item.question}
                <span className={`faq__icon ${isOpen ? 'is-open' : ''}`}>
                  <ChevronDown />
                </span>
              </button>
              {isOpen && <p className="faq__answer">{item.answer}</p>}
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default Faq