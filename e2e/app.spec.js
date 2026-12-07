// End-to-end tests: Playwright drives a real browser through the app.
// AI answers come from server/lib/groqMock.js; everything else is real.
import { test, expect } from '@playwright/test';

let counter = 0;
const uniqueEmail = () => `student-${Date.now()}-${counter++}@example.com`;

async function signUp(page, email = uniqueEmail()) {
  await page.goto('/signup');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page).toHaveURL(/\/app\/profile$/);
  return email;
}

async function uploadSampleCv(page) {
  await page.getByRole('link', { name: 'Upload CV' }).click();
  await page.locator('input[type=file]').setInputFiles('samples/ayesha-khan-weak.pdf');
  await page.getByRole('button', { name: 'Parse my CV' }).click();
  await expect(page.getByRole('heading', { name: 'Review your details' })).toBeVisible();
  await expect(page.getByLabel('Full name')).toHaveValue('Ayesha Khan');
  await page.getByRole('button', { name: 'Save to my profile' }).click();
  await expect(page).toHaveURL(/\/app\/profile$/);
}

test.describe('accounts', () => {
  test('private pages redirect visitors to log in', async ({ page }) => {
    await page.goto('/app/profile');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('sign up, log out and log back in', async ({ page }) => {
    const email = await signUp(page);
    await expect(page.getByText(email)).toBeVisible();

    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('wrong-password');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByText('Email or password is incorrect')).toBeVisible();

    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/\/app\/profile$/);
  });

  test('the same email cannot sign up twice', async ({ page }) => {
    const email = await signUp(page);
    await page.getByRole('button', { name: 'Log out' }).click();
    await page.goto('/signup');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'Sign up' }).click();
    await expect(page.getByText('An account with this email already exists')).toBeVisible();
  });
});

test('edit and save the career profile', async ({ page }) => {
  await signUp(page);
  await page.getByLabel('Full name').fill('Test Student');
  await page.getByLabel('Skills (comma-separated)').fill('React, Git');
  await page.getByRole('button', { name: '+ Add' }).first().click(); // first list section: Education
  await page.getByLabel('Institution').fill('Test University');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Saved ✓')).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Full name')).toHaveValue('Test Student');
  await expect(page.getByLabel('Skills (comma-separated)')).toHaveValue('React, Git');
  await expect(page.getByLabel('Institution')).toHaveValue('Test University');
});

test.describe('CV upload', () => {
  test('rejects files that are not PDF or DOCX', async ({ page }) => {
    await signUp(page);
    await page.getByRole('link', { name: 'Upload CV' }).click();
    await page.locator('input[type=file]').setInputFiles('samples/job-frontend-intern.txt');
    await expect(page.getByText('Please choose a PDF or DOCX file.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Parse my CV' })).toBeDisabled();
  });

  test('upload, review and save to profile', async ({ page }) => {
    await signUp(page);
    await uploadSampleCv(page);
    await expect(page.getByLabel('Full name')).toHaveValue('Ayesha Khan');
    await expect(page.getByLabel('Skills (comma-separated)')).toHaveValue(/JavaScript/);
  });
});

test('ATS analysis: score, guard, accept a rewrite, add a skill, re-score', async ({ page }) => {
  await signUp(page);
  await uploadSampleCv(page);

  await page.getByRole('link', { name: 'ATS analysis' }).click();
  await page.getByRole('button', { name: 'Use sample job' }).click();
  await page.getByRole('button', { name: 'Analyze my CV' }).click();

  await expect(page.locator('.score')).toContainText('/100');
  await expect(page.locator('mark.kw-missing').first()).toBeVisible(); // keyword highlighter

  // Hallucination guard: the rewrite mentioning React and Docker is blocked, not offered.
  const guard = page.locator('.guard');
  await expect(guard).toContainText('Docker');
  await expect(page.locator('.suggestion')).toHaveCount(2);

  // A rewrite with an [X] placeholder can't be accepted until it's filled in.
  const withPlaceholder = page.locator('.suggestion').filter({ hasText: 'Helped with events' });
  await expect(withPlaceholder.getByRole('button', { name: 'Accept' })).toBeDisabled();
  await withPlaceholder.locator('textarea').fill('Organised 3 tech events for the society');
  await expect(withPlaceholder.getByRole('button', { name: 'Accept' })).toBeEnabled();

  // Accept the other rewrite, and claim a skill.
  await page.locator('.suggestion').filter({ hasText: 'Worked on the society website' })
    .getByRole('button', { name: 'Accept' }).click();
  await expect(page.getByText('Profile updated.')).toBeVisible();
  await page.getByRole('button', { name: '+ I have React' }).click();
  await expect(page.getByRole('button', { name: '✓ React' })).toBeVisible();

  // Re-score: the score goes up and the change is shown.
  await page.getByRole('button', { name: 'Re-analyze' }).click();
  await expect(page.locator('.score-main')).toContainText(/\d+ → \d+ \(\+\d+\)/);
});

test('tailored CVs: create, preview, print, edit and delete', async ({ page }) => {
  await signUp(page);
  await uploadSampleCv(page);

  await page.getByRole('link', { name: 'My CVs' }).click();
  await page.getByRole('button', { name: 'Use sample job' }).click();
  await page.getByRole('button', { name: 'Create tailored CV' }).click();
  await expect(page).toHaveURL(/\/app\/versions\/[a-f0-9]{24}$/);

  const paper = page.locator('.cv-paper');
  await expect(paper).toContainText('Ayesha Khan');
  await expect(paper).toContainText('Aspiring Frontend Developer');
  await expect(paper).toContainText('Figma'); // a skill from the job, woven into the CV
  await expect(page.locator('.guard')).toContainText('Figma'); // and listed as added

  // Print view (Download PDF) shows only the CV.
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.app-header')).toBeHidden();
  await expect(page.locator('.score-card')).toBeHidden();
  await expect(paper).toBeVisible();
  await page.emulateMedia({ media: 'screen' });

  // Edit this CV independently.
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Frontend CV v2');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('link', { name: '← All CVs' }).click();
  await expect(page.getByRole('link', { name: /Frontend CV v2/ })).toBeVisible();

  // Delete it.
  await page.getByRole('link', { name: /Frontend CV v2/ }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page).toHaveURL(/\/app\/versions$/);
  await expect(page.getByRole('link', { name: /Frontend CV v2/ })).toHaveCount(0);
});

test("users cannot open each other's CVs", async ({ page }) => {
  await signUp(page);
  await uploadSampleCv(page);
  await page.getByRole('link', { name: 'My CVs' }).click();
  await page.getByRole('button', { name: 'Use sample job' }).click();
  await page.getByRole('button', { name: 'Create tailored CV' }).click();
  await expect(page).toHaveURL(/\/app\/versions\/[a-f0-9]{24}$/);
  const privateUrl = page.url();

  await page.getByRole('button', { name: 'Log out' }).click();
  await signUp(page); // a different user
  await page.goto(privateUrl);
  await expect(page.getByText('CV not found')).toBeVisible();
});
