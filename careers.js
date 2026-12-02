'use strict';

const jobsState = document.querySelector('#jobs-state');
const jobsMessage = document.querySelector('#jobs-message');
const retryJobs = document.querySelector('#retry-jobs');
const allOpenings = document.querySelector('#all-openings');
const jobsBoard = document.querySelector('#jobs-board');
const jobsFilters = document.querySelector('#jobs-filters');
const jobList = document.querySelector('#job-list');
const jobsCount = document.querySelector('#jobs-count');
const searchBox = document.querySelector('#job-search');
const jobType = document.querySelector('#job-type');
const roleView = document.querySelector('#role-view');
const form = document.querySelector('#job-application');
const formFields = form.querySelector('fieldset');
const submitButton = form.querySelector('[type="submit"]');
const applicationStatus = document.querySelector('#application-status');
const requestedId = new URLSearchParams(location.search).get('role');
const employmentLabels = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
};
const careersApi = window.neloaSite.careersApi;
let jobs = [];
let currentRole;

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = value;
  return node;
}

function hiringState(message, { retry = false, returnToList = false } = {}) {
  jobsState.hidden = false;
  jobsMessage.textContent = message;
  retryJobs.hidden = !retry;
  allOpenings.hidden = !returnToList;
  jobsBoard.hidden = true;
  roleView.hidden = true;
}

function roleMeta(job) {
  return [job.location, employmentLabels[job.employmentType]].filter(Boolean).join(' · ');
}

function showJobs() {
  const search = searchBox.value.trim().toLowerCase();
  const type = jobType.value;
  const filtered = jobs.filter((job) =>
    (!type || job.employmentType === type) &&
    (!search || [job.title, job.team, job.location].some((item) => item.toLowerCase().includes(search)))
  );
  jobsCount.textContent = filtered.length === 0
    ? 'No openings match these filters.'
    : filtered.length + (filtered.length === 1 ? ' open position' : ' open positions');

  jobList.replaceChildren(...filtered.map((job) => {
    const row = element('article', 'job-row', '');
    const copy = element('div', 'job-row-copy', '');
    const title = element('h3', '', job.title);
    const button = element('a', 'button button-ghost', 'View role');
    button.href = '?role=' + encodeURIComponent(job.id) + '#openings';
    button.setAttribute('aria-label', 'View ' + job.title);
    copy.append(element('p', 'eyebrow', job.team), title, element('p', 'role-meta', roleMeta(job)));
    row.append(copy, button);
    return row;
  }));
}

function showRole(job) {
  currentRole = job;
  document.querySelector('#role-team').textContent = job.team;
  document.querySelector('#role-title').textContent = job.title;
  document.querySelector('#role-meta').textContent = roleMeta(job);
  document.querySelector('#role-description').textContent = job.description;
  document.title = job.title + ' · NELOA Careers';
  jobsState.hidden = true;
  roleView.hidden = false;
}

function isJob(job) {
  return job && typeof job === 'object' &&
    /^[A-Za-z0-9_.@:-]{1,128}$/.test(job.id || '') &&
    ['title', 'team', 'location', 'description'].every((key) => typeof job[key] === 'string') &&
    Object.hasOwn(employmentLabels, job.employmentType);
}

async function loadJobs() {
  hiringState('Loading open positions…');
  let data;
  try {
    const response = await fetch(careersApi, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Openings unavailable');
    data = await response.json();
    if (!Array.isArray(data.jobs) || !data.jobs.every(isJob)) throw new Error('Invalid openings response');
  } catch {
    hiringState('Open positions could not be loaded. Please try again.', { retry: true });
    return;
  }

  jobs = data.jobs;
  if (requestedId !== null) {
    const match = jobs.find((job) => job.id === requestedId);
    if (match) showRole(match);
    else hiringState('This role is no longer listed.', { returnToList: true });
    return;
  }
  if (!jobs.length) {
    hiringState('There are no open positions right now. Check back for future opportunities.');
    return;
  }
  jobsState.hidden = true;
  jobsFilters.hidden = jobs.length < 2;
  jobsBoard.hidden = false;
  showJobs();
}

function showApplicationStatus(message, status) {
  applicationStatus.textContent = message;
  applicationStatus.dataset.status = status;
  applicationStatus.hidden = false;
  applicationStatus.focus();
}

form.elements.resumeUrl.addEventListener('input', (event) => event.target.setCustomValidity(''));
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!currentRole || formFields.disabled) return;
  const input = Object.fromEntries(new FormData(form));
  const resume = form.elements.resumeUrl;
  if (input.resumeUrl && !input.resumeUrl.trim().toLowerCase().startsWith('https://')) {
    resume.setCustomValidity('Enter a link that starts with https://.');
    resume.reportValidity();
    return;
  }
  input.jobId = currentRole.id;
  input.acknowledged = input.acknowledged === 'on';

  let accepting = true;
  formFields.disabled = true;
  submitButton.textContent = 'Sending…';
  applicationStatus.hidden = true;
  try {
    const response = await fetch(careersApi, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.accepted !== true) {
      if (response.status === 409) accepting = false;
      const message = [400, 409, 429].includes(response.status) && typeof data?.message === 'string'
        ? data.message : 'We could not send your application. Your form is still here. Please try again.';
      showApplicationStatus(message, 'error');
      return;
    }
    accepting = false;
    form.reset();
    formFields.hidden = true;
    showApplicationStatus('Thank you for applying. If you have applied before with this email address, your original application stays on file.', 'success');
  } catch {
    showApplicationStatus('We could not confirm receipt. Your form is still here. Please try again.', 'error');
  } finally {
    submitButton.textContent = 'Send application';
    formFields.disabled = !accepting;
  }
});

searchBox.addEventListener('input', showJobs);
jobType.addEventListener('change', showJobs);
retryJobs.addEventListener('click', loadJobs);
void loadJobs();
