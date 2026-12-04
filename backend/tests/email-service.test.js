const request = require('supertest');
const app = require('../src/app');
const { sendEmail, clearPreviewEmails } = require('../src/services/email.service');

describe('Email service (KE-026)', () => {
  beforeEach(() => {
    clearPreviewEmails();
  });

  test('renders base HTML layout and stores sandbox/dev preview on sendEmail', async () => {
    const result = await sendEmail({
      to: 'doctor@lurnexa.test',
      subject: 'Test Lurnexa Email',
      heading: 'Sandbox Test',
      bodyHtml: '<p>Hello from Lurnexa</p>',
      ctaLabel: 'Open Store',
      ctaUrl: 'https://lurnexa.test/store',
    });

    expect(result.previewHtml).toContain('Lurnexa');
    expect(result.previewHtml).toContain('Hello from Lurnexa');
    expect(result.previewHtml).toContain('Open Store');

    const previewRes = await request(app).get('/emails/preview');
    expect(previewRes.statusCode).toBe(200);
    expect(previewRes.body.success).toBe(true);
    expect(previewRes.body.data.latest.subject).toBe('Test Lurnexa Email');
  });

  test('returns 400 on invalid preview payload and 502 when delivery fails', async () => {
    const invalidRes = await request(app).post('/emails/preview').send({
      to: 'not-valid',
      subject: '',
      message: '',
    });
    expect(invalidRes.statusCode).toBe(400);
    expect(invalidRes.body.success).toBe(false);

    await expect(
      sendEmail({
        to: 'doctor@lurnexa.test',
        subject: 'Fail Test',
        bodyHtml: '<p>Fail</p>',
        forceFailure: true,
      })
    ).rejects.toMatchObject({ statusCode: 502 });
  });
});
