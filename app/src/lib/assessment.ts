// Nine questions, one per published sub-score. Answer values are the index's own
// anchor midpoints on its 1 to 10 scale. Copy is rewritten for an operator; the mapping is unchanged.
export const ANCHORS = [1.5, 3.5, 5.5, 7.5, 9.5]

export type Question = {
  code: string
  dim: "D" | "O"
  indexName: string // the analyst label used on ai-transformation.fyi
  short: string // plain label used in the breakdown
  topic: string // neutral label, used when the subject is another company
  q: string
  a: string[]
}

export const QUESTIONS: Question[] = [
  {
    code: "D1", topic: "Whether AI can do the job instead", dim: "D", indexName: "Market Substitutability", short: "AI cannot do the job instead of you",
    q: "Could your customers get most of what they pay you for from an AI tool?",
    a: [
      "Yes. What we sell is information or digital work that AI can produce.",
      "Mostly. AI covers the bulk of it, and some tailoring is left to us.",
      "Partly. Some of it AI can do, some needs our people or process.",
      "Rarely. The core of the job is hands-on work that AI can only assist.",
      "No. Someone has to show up and do it, or it is regulated or safety-critical.",
    ],
  },
  {
    code: "D2", topic: "Who keeps the money", dim: "D", indexName: "Profit Pool Migration", short: "The money stays with you",
    q: "Five years from now, who collects the money for what you do today?",
    a: [
      "A software platform. What we do becomes one of its features.",
      "Increasingly others. Money is moving to neighboring players, though we keep some.",
      "Mostly us. Some of it shifts elsewhere, but our core economics hold.",
      "Us. We keep most of it, and AI makes our position stronger.",
      "Us, clearly. We stay the place customers pay.",
    ],
  },
  {
    code: "D3", topic: "How hard it is to copy", dim: "D", indexName: "Barrier to Entry", short: "You are hard to copy",
    q: "Could a well-funded AI startup build a real competitor to you within two years?",
    a: [
      "Yes. Nothing stops them from starting tomorrow.",
      "Probably. Licenses or customer trust would slow them a little.",
      "It would be slowed, not stopped, by regulation or certification.",
      "Unlikely. It takes serious licensing, safety approval or capital.",
      "No. Regulation, safety and capital requirements stack up in layers.",
    ],
  },
  {
    code: "D4", topic: "Whether customers can route around it", dim: "D", indexName: "Disintermediation Exposure", short: "Customers cannot route around you",
    q: "If your customers' AI assistants did the booking, ordering and coordinating for them, would they still have to go through you?",
    a: [
      "No. We are a middleman that an assistant can skip.",
      "Barely. Most of what we do is coordination it could route around.",
      "Partly. Some of it could bypass us, but we own steps that matter.",
      "Yes. Critical steps or data run through us.",
      "Yes. We are the system of record, or a step nobody can avoid.",
    ],
  },
  {
    code: "D5", topic: "How slow customers are to leave", dim: "D", indexName: "Switching Costs", short: "Customers are slow to leave",
    q: "If a competitor showed up tomorrow with clearly better AI, how long before your customers left?",
    a: [
      "Almost no time. Leaving costs them nothing.",
      "Under six months. They like us, but nothing holds them.",
      "A while. Contracts and integrations slow them down without stopping them.",
      "More than two years. Their data, systems and training are tied to us.",
      "Close to never. We are built into their records and compliance.",
    ],
  },
  {
    code: "O1", topic: "How much of the work is information work", dim: "O", indexName: "AI Applicability", short: "Share of work AI can touch",
    q: "In a typical employee's day, how much of the work is handling information: reading, deciding, writing, scheduling, quoting?",
    a: [
      "Under 10%. The work is almost all physical.",
      "10 to 25%. Mostly physical, with office work in support.",
      "25 to 50%. A real mix of desk work and physical work.",
      "50 to 75%. Mostly desk work, with some physical work.",
      "Over 75%. Almost all information work.",
    ],
  },
  {
    code: "O2", topic: "How big the improvement could be", dim: "O", indexName: "Improvement Magnitude", short: "Size of the improvement available",
    q: "For the work AI can help with, how much faster or cheaper could it get from where you are today?",
    a: [
      "A little. 5 to 10%.",
      "Somewhat. 10 to 25%, useful but not a step change.",
      "A lot. 25 to 50%, enough to change the P&L.",
      "Dramatically. 50 to 75%, or three to five times faster in key workflows.",
      "By an order of magnitude. Hours become minutes.",
    ],
  },
  {
    code: "O3", topic: "Whether AI opens new business", dim: "O", indexName: "Transformation Upside", short: "New business AI makes possible",
    q: "Would AI let you do things you cannot do today, or only do the same things for less?",
    a: [
      "Only for less. Our output is capped by physical capacity.",
      "Mostly for less, with a little room to expand into nearby work.",
      "One new thing: a customer segment, a capability, or two to three times the throughput.",
      "Several new segments or offerings, or three to five times the throughput.",
      "A different business: a new model and a much larger market.",
    ],
  },
  {
    code: "O4", topic: "How much the know-how is worth", dim: "O", indexName: "Domain Intelligence", short: "Know-how AI can amplify",
    q: "How much of your edge is judgment and know-how that a general AI model with public data does not have?",
    a: [
      "None. A general AI model could do most of our analysis.",
      "A little. Our know-how is shallow or easy to find.",
      "A fair amount. It rests on judgment that takes years to build.",
      "A lot. Deep expertise in complex, high-stakes calls such as pricing and estimating.",
      "Nearly all of it. The business runs on decades of accumulated knowledge.",
    ],
  },
]

// answers: index 0 to 4 per question. Same formulas as the published methodology.
export function scoreAnswers(answers: (number | null)[]) {
  const sum = (dim: "D" | "O") =>
    QUESTIONS.reduce((s, q, i) => (q.dim === dim ? s + ANCHORS[answers[i] as number] : s), 0)
  const d = 0.2 * sum("D") * 10 // D = 0.20 x (D1..D5), each on a 100 scale
  const o = 0.25 * sum("O") * 10 // O = 0.25 x (O1..O4)
  return { d, o, score: Math.sqrt(d * o) } // AI Score = sqrt(D x O)
}

export const D_COUNT = QUESTIONS.filter((q) => q.dim === "D").length
export const hasAll = (answers: (number | null)[]) => answers.every((a) => a !== null)
// durability answered, opportunity left entirely blank
export const hasDurabilityOnly = (answers: (number | null)[]) =>
  answers.slice(0, D_COUNT).every((a) => a !== null) && answers.slice(D_COUNT).every((a) => a === null)
