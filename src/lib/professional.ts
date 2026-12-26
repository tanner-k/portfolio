export interface ProfessionalFile {
  id: string;
  tab: string;
  period: string;
  title: string;
  facts: [string, string][];
  notes: [string, string][];
}

export const deskFiles: ProfessionalFile[] = [
  {
    id: 'file-records',
    tab: 'Record matching',
    period: 'Strider / 2022–2026',
    title: 'Matching company records at scale',
    facts: [
      ['71% → 83%', 'Matching recall'],
      ['86% → 90%', 'Precision'],
    ],
    notes: [
      [
        'Problem',
        'Hundreds of millions of company records came from business registries, trade filings and data vendors in many languages, without a shared ID.',
      ],
      [
        'What I built',
        'On a team of two, I built a pipeline that sent uncertain matches to a language model for review. We measured recall and precision against hand-labeled records.',
      ],
    ],
  },
  {
    id: 'file-expertise',
    tab: 'Expertise search',
    period: 'Strider / 2022–2026',
    title: 'Finding technical expertise',
    facts: [['97.5%', 'Recall in the top 20']],
    notes: [
      [
        'Problem',
        'Security teams at banks and chipmakers needed to find people with expertise in sensitive technologies.',
      ],
      [
        'What I built',
        'I designed the retrieval method to search work experience, publications and patents. A second model rated each match before it appeared in the dashboard.',
      ],
      [
        'Customer review',
        'I presented the results to customer security teams. They found useful new information about people already on their radar.',
      ],
    ],
  },
  {
    id: 'file-fairness',
    tab: 'Bias testing',
    period: 'Strider / 2022–2026',
    title: 'Checking for bias in screening',
    facts: [
      ['Release checks', 'Résumé screening'],
      ['Flag rates', 'Compared across groups'],
    ],
    notes: [
      [
        'Problem',
        'An internal model flagged résumés for possible fraud. The résumés it saw had already been marked as suspicious.',
      ],
      [
        'What I tested',
        'I built a framework to compare flag rates across groups and check the model for consistency and accuracy.',
      ],
      ['Release decision', 'The model had to pass these tests before wider use.'],
    ],
  },
];

export const archiveFiles: ProfessionalFile[] = [
  {
    id: 'file-experience',
    tab: 'Experience',
    period: 'Experience / April–July 2022',
    title: 'CREWASIS',
    facts: [
      ['Data science', 'Internship'],
      ['Team lead', 'Client projects'],
    ],
    notes: [
      [
        'Market research',
        'I led a team of interns using natural language processing to analyze news and social media for a recruiting client.',
      ],
      ['Sales forecasting', 'For a bakery, I built models to forecast daily sales and recommend products.'],
      [
        'Analyst training at Strider',
        'At Strider, I taught language and regional experts how to use AI in their analysis. I became the team’s point of contact for AI questions.',
      ],
    ],
  },
  {
    id: 'file-education',
    tab: 'Education',
    period: 'Education / December 2020',
    title: 'Brigham Young University',
    facts: [
      ['Economics', 'Bachelor of Science'],
      ['Business management', 'Minor'],
    ],
    notes: [
      [
        'At BYU',
        'Economics shaped how I start a project. I ask who needs to make a decision and what evidence would change it.',
      ],
      [
        'Springboard coursework',
        'I completed more than 500 hours of coursework in the Data Science Career Track at Springboard.',
      ],
      [
        'Course topics',
        'I studied statistics, machine learning and deep learning, and worked with data in Python and SQL.',
      ],
    ],
  },
];
