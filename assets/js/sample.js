// Sample resume. Every name, company, school and contact detail here is invented.
import { uid } from './resume-model.js';
const S = (type, title, items) => ({ id: uid(), type, title, hidden: false, items: items.map(i => ({ id: uid(), ...i })) });
export function sampleResume(settings) {
  return {
    v: 1,
    contact: { name: 'Avery Example', headline: 'Operations Analyst', email: 'avery@example.com', phone: '(555) 010-0142', location: 'Springfield, USA', website: '', linkedin: 'linkedin.com/in/avery-example', github: '' },
    summary: 'Operations analyst with 6 years of experience turning messy data into faster, cheaper processes. Known for simple dashboards people actually use and for leading cross-team projects.',
    sections: [
      S('experience', 'Experience', [
        { role: 'Senior Operations Analyst', org: 'Example Freight Co.', location: 'Springfield, USA', start: 'Apr 2022', end: '', current: true, bullets: [
          'Built a weekly route-cost dashboard used by 40 dispatchers, cutting fuel spend 12% in the first year.',
          'Led a 5-person project to replace paper delivery logs with a mobile form, saving 9 staff hours a week.',
          'Reduced late shipments from 8% to 3% by redesigning the daily scheduling process with the warehouse team.'] },
        { role: 'Operations Analyst', org: 'Sample Outfitters', location: 'Riverton, USA', start: 'Jun 2019', end: 'Mar 2022', current: false, bullets: [
          'Analyzed returns data for 1,200 products and flagged the 30 driving half of all refunds.',
          'Streamlined month-end inventory counts from 3 days to 1 by introducing barcode scanning.',
          'Trained 14 store managers on a new ordering spreadsheet, lowering stock-outs 25%.'] },
      ]),
      S('education', 'Education', [
        { degree: 'B.S. Business Analytics', school: 'Example State University', location: 'Springfield, USA', start: '2015', end: '2019', bullets: ['Graduated with honors; capstone on warehouse slotting.'] },
      ]),
      S('skills', 'Skills', [
        { name: 'Analysis', value: 'Excel (advanced), SQL, Power BI, forecasting, A/B testing' },
        { name: 'Operations', value: 'Process mapping, Lean basics, inventory planning, vendor management' },
        { name: 'Tools', value: 'Google Workspace, Airtable, Jira, Python (pandas)' },
      ]),
      S('projects', 'Projects', [
        { name: 'Open shift-swap board', role: 'Side project, JavaScript', link: 'example.com/shift-board', start: '2024', end: '', bullets: ['Designed a free web tool that 3 local teams use to trade shifts without a group chat.'] },
      ]),
      S('certifications', 'Certifications', [
        { name: 'Lean Fundamentals', issuer: 'Example Learning Institute', date: '2023' },
      ]),
      S('languages', 'Languages', [
        { name: 'English', level: 'Native' }, { name: 'Spanish', level: 'Conversational' },
      ]),
    ],
    settings,
  };
}
