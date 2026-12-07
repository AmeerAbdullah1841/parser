// The keyword dictionary used by the ATS score.
// Each skill has the spellings we look for (lowercase). Matching is done in code,
// not by the AI, so the same CV and job description always give the same result.
//
// Very ambiguous words are left out on purpose: "Go" and "C" would match ordinary
// English text, so we only look for "Golang", and "Spring" only as "Spring Boot".
export const SKILLS = [
  // Languages
  { name: 'JavaScript', aliases: ['javascript', 'es6', 'js'] },
  { name: 'TypeScript', aliases: ['typescript'] },
  { name: 'Python', aliases: ['python'] },
  { name: 'Java', aliases: ['java'] },
  { name: 'C++', aliases: ['c++'] },
  { name: 'C#', aliases: ['c#'] },
  { name: 'PHP', aliases: ['php'] },
  { name: 'Kotlin', aliases: ['kotlin'] },
  { name: 'Swift', aliases: ['swift'] },
  { name: 'Golang', aliases: ['golang'] },
  { name: 'Rust', aliases: ['rust'] },
  { name: 'Dart', aliases: ['dart'] },
  { name: 'SQL', aliases: ['sql'] },

  // Frontend
  { name: 'HTML', aliases: ['html', 'html5'] },
  { name: 'CSS', aliases: ['css', 'css3'] },
  { name: 'React', aliases: ['react', 'react.js', 'reactjs'] },
  { name: 'React Native', aliases: ['react native'] },
  { name: 'Next.js', aliases: ['next.js', 'nextjs'] },
  { name: 'Vue', aliases: ['vue', 'vue.js', 'vuejs'] },
  { name: 'Angular', aliases: ['angular'] },
  { name: 'Svelte', aliases: ['svelte'] },
  { name: 'Redux', aliases: ['redux', 'redux toolkit'] },
  { name: 'Tailwind CSS', aliases: ['tailwind', 'tailwind css', 'tailwindcss'] },
  { name: 'Bootstrap', aliases: ['bootstrap'] },
  { name: 'Sass', aliases: ['sass', 'scss'] },
  { name: 'Vite', aliases: ['vite'] },
  { name: 'Webpack', aliases: ['webpack'] },
  { name: 'Flutter', aliases: ['flutter'] },

  // Backend
  { name: 'Node.js', aliases: ['node.js', 'nodejs', 'node'] },
  { name: 'Express', aliases: ['express', 'express.js', 'expressjs'] },
  { name: 'Django', aliases: ['django'] },
  { name: 'Flask', aliases: ['flask'] },
  { name: 'FastAPI', aliases: ['fastapi'] },
  { name: 'Spring Boot', aliases: ['spring boot'] },
  { name: 'Laravel', aliases: ['laravel'] },
  { name: 'REST APIs', aliases: ['rest api', 'rest apis', 'restful', 'rest-api'] },
  { name: 'GraphQL', aliases: ['graphql'] },
  { name: 'Microservices', aliases: ['microservices', 'microservice'] },

  // Databases
  { name: 'MongoDB', aliases: ['mongodb', 'mongo'] },
  { name: 'Mongoose', aliases: ['mongoose'] },
  { name: 'PostgreSQL', aliases: ['postgresql', 'postgres'] },
  { name: 'MySQL', aliases: ['mysql'] },
  { name: 'Firebase', aliases: ['firebase'] },
  { name: 'Redis', aliases: ['redis'] },
  { name: 'Prisma', aliases: ['prisma'] },

  // Tools & cloud
  { name: 'Git', aliases: ['git'] },
  { name: 'GitHub', aliases: ['github'] },
  { name: 'GitLab', aliases: ['gitlab'] },
  { name: 'GitHub Actions', aliases: ['github actions'] },
  { name: 'CI/CD', aliases: ['ci/cd', 'continuous integration'] },
  { name: 'Docker', aliases: ['docker'] },
  { name: 'Kubernetes', aliases: ['kubernetes', 'k8s'] },
  { name: 'Nginx', aliases: ['nginx'] },
  { name: 'AWS', aliases: ['aws', 'amazon web services'] },
  { name: 'Azure', aliases: ['azure'] },
  { name: 'Google Cloud', aliases: ['google cloud', 'gcp'] },
  { name: 'Vercel', aliases: ['vercel'] },
  { name: 'Linux', aliases: ['linux'] },
  { name: 'Figma', aliases: ['figma'] },
  { name: 'Jira', aliases: ['jira'] },
  { name: 'Postman', aliases: ['postman'] },

  // Testing
  { name: 'Unit Testing', aliases: ['unit test', 'unit tests', 'unit testing'] },
  { name: 'Jest', aliases: ['jest'] },
  { name: 'React Testing Library', aliases: ['react testing library'] },
  { name: 'Cypress', aliases: ['cypress'] },
  { name: 'Playwright', aliases: ['playwright'] },

  // Data & AI
  { name: 'Machine Learning', aliases: ['machine learning'] },
  { name: 'Data Analysis', aliases: ['data analysis'] },
  { name: 'Pandas', aliases: ['pandas'] },
  { name: 'Power BI', aliases: ['power bi'] },
  { name: 'Excel', aliases: ['excel'] },

  // Practices & concepts
  { name: 'Accessibility', aliases: ['accessibility', 'accessible', 'wcag', 'a11y'] },
  { name: 'Responsive Design', aliases: ['responsive', 'responsive design'] },
  { name: 'Code Review', aliases: ['code review', 'code reviews'] },
  { name: 'State Management', aliases: ['state management', 'manage state'] },
  { name: 'Agile', aliases: ['agile', 'scrum'] },
  { name: 'Data Structures', aliases: ['data structures'] },
  { name: 'Algorithms', aliases: ['algorithms'] },
  { name: 'OOP', aliases: ['oop', 'object-oriented', 'object oriented'] },

  // Soft skills (soft: true). The hallucination guard ignores these: they are ordinary
  // words too ("participant communication"), so they'd cause false alarms.
  { name: 'Communication', aliases: ['communication'], soft: true },
  { name: 'Teamwork', aliases: ['teamwork', 'team player'], soft: true },
  { name: 'Problem Solving', aliases: ['problem solving', 'problem-solving'], soft: true },
  { name: 'Leadership', aliases: ['leadership'], soft: true },
];

export const SOFT_SKILLS = new Set(SKILLS.filter((s) => s.soft).map((s) => s.name));
