import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export const runtime = 'nodejs';

function buildReceiptHtml(p: any, receiptNo: string, issuedAt: string) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><title>KilowattX Official Receipt ${receiptNo}</title>
<style>body{margin:0;padding:32px 16px;background:#f4f6f1;font-family:Georgia,serif;color:#1b2216}.sheet{max-width:700px;margin:0 auto;background:#fff;border:2px solid #3d4b2e;border-radius:14px;overflow:hidden}.hdr{background:linear-gradient(135deg,#141e11,#2b3b22,#3d4b2e);color:#fff;padding:28px 34px;display:flex;justify-content:space-between;align-items:center}.brand{font-size:26px;font-weight:700}.brand span{color:#d8c17a}.tag{font-family:Arial,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c8e2a8;margin-top:4px}.badge{border:1px solid #d8c17a;color:#f6e7b8;padding:7px 14px;border-radius:999px;font-family:Arial,sans-serif;font-size:11px;font-weight:700;text-transform:uppercase}.body{padding:28px 34px;font-family:Arial,sans-serif;font-size:13px;line-height:1.6}.box{background:#f8faf5;border:1px solid #dde6d3;border-radius:10px;padding:16px;margin:14px 0}.seal{background:#eef4e8;border-left:4px solid #6b8253;padding:12px 16px;border-radius:6px;font-size:12px}</style></head>
<body><div class="sheet"><div class="hdr"><div><div class="brand">Kilowatt<span>X</span></div><div class="tag">Official Solar Dispatch &amp; Care Receipt</div></div><div class="badge">DISPATCHED &amp; CONFIRMED</div></div>
<div class="body"><p><strong>Receipt No:</strong> ${receiptNo} &nbsp;|&nbsp; <strong>Issued:</strong> ${issuedAt}</p>
<div class="box"><strong>Client:</strong> ${p.customerName} (${p.customerEmail || 'Registered'})<br/><strong>Location:</strong> ${p.locationAddress}<br/><strong>Service:</strong> ${p.issueType}</div>
<div class="box"><strong>Assigned Technician:</strong> ${p.technicianName}<br/><strong>Specialty:</strong> ${p.technicianSpecialty || p.issueType}<br/><strong>Phone:</strong> ${p.technicianPhone || 'On file'} &nbsp;|&nbsp; <strong>Email:</strong> ${p.technicianEmail || 'Verified'}<br/><strong>Distance / ETA:</strong> ${p.distanceKm ?? '—'} km (~${p.etaMinutes ?? '—'} min)</div>
<div class="seal"><strong>Official KilowattX Guarantee:</strong> Verified GIS solar dispatch. Keep this receipt for your service warranty and records.</div></div></div></body></html>`;
}

export async function POST(req: Request) {
  try {
    const p = await req.json();
    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');

    if (!smtpUser || !smtpPass) {
      return NextResponse.json(
        { ok: false, error: 'SMTP_USER / SMTP_PASS not configured in Vercel environment variables.' },
        { status: 200 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: smtpUser, pass: smtpPass },
    });

    const receiptNo = `KWX-${String(p.bookingId || Date.now()).replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}`;
    const issuedAt = new Date().toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' });
    const appUrl = p.appUrl || 'https://kilowatx-1-nine.vercel.app';

    let clientEmailWithReceiptSent = false;
    let technicianEmailSent = false;

    // Admin broadcast to a single user
    if (p.eventType === 'admin_broadcast') {
      if (p.toEmail && p.toEmail !== 'placeholder.local') {
        await transporter.sendMail({
          from: `"KilowattX" <${smtpUser}>`,
          to: p.toEmail,
          subject: p.subject || 'Announcement from KilowattX',
          html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #dce4d3;border-radius:14px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#141e11,#3d4b2e);color:#fff;padding:24px 28px;">
              <div style="font-size:11px;letter-spacing:2px;color:#d8c17a;text-transform:uppercase;">KilowattX Broadcast</div>
              <h2 style="margin:6px 0 0;font-family:Georgia,serif;">${p.subject || 'Announcement from KilowattX'}</h2>
            </div>
            <div style="padding:24px 28px;font-size:14px;line-height:1.6;color:#24301d;">
              <p>Dear ${p.customerName || p.toEmail},</p>
              <p>${p.message}</p>
              <p style="margin-top:20px;">— The KilowattX Team</p>
            </div>
          </div>`,
        });
        clientEmailWithReceiptSent = true;
      }
      return NextResponse.json({ ok: true, clientEmailWithReceiptSent, technicianEmailSent });
    }

    // Technician en route notification to client
    if (p.eventType === 'technician_en_route') {
      if (p.customerEmail) {
        await transporter.sendMail({
          from: `"KilowattX Solar Care" <${smtpUser}>`,
          to: p.customerEmail,
          subject: `${p.technicianName} is en route to your location — Live Tracking Active`,
          html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #dce4d3;border-radius:14px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#141e11,#3d4b2e);color:#fff;padding:24px 28px;">
              <div style="font-size:11px;letter-spacing:2px;color:#d8c17a;text-transform:uppercase;">Live Technician Tracking</div>
              <h2 style="margin:6px 0 0;font-family:Georgia,serif;">Your Technician Is On The Way</h2>
            </div>
            <div style="padding:24px 28px;font-size:14px;line-height:1.6;color:#24301d;">
              <p>Dear <strong>${p.customerName}</strong>,</p>
              <p><strong>${p.technicianName}</strong> has started traveling to your location for your <strong>${p.issueType}</strong> request.</p>
              <p>You can now follow their live position in the app and trace them as they approach your site.</p>
              <p style="margin-top:20px;"><a href="${p.appUrl}/care" style="background:#3d4b2e;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;">Track Live Location Now</a></p>
            </div>
          </div>`,
        });
        clientEmailWithReceiptSent = true;
      }
      return NextResponse.json({ ok: true, clientEmailWithReceiptSent, technicianEmailSent });
    }

    // Booking message delivery to recipient email
    if (p.eventType === 'booking_message') {
      if (p.toEmail && p.toEmail !== 'placeholder.local') {
        await transporter.sendMail({
          from: `"KilowattX" <${smtpUser}>`,
          to: p.toEmail,
          subject: `New message from ${p.senderName}`,
          html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #dce4d3;border-radius:14px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#141e11,#3d4b2e);color:#fff;padding:24px 28px;">
              <div style="font-size:11px;letter-spacing:2px;color:#d8c17a;text-transform:uppercase;">KilowattX Message</div>
              <h2 style="margin:6px 0 0;font-family:Georgia,serif;">New message from ${p.senderName}</h2>
            </div>
            <div style="padding:24px 28px;font-size:14px;line-height:1.6;color:#24301d;">
              <p>Dear ${p.customerName || p.toEmail},</p>
              <div style="background:#f8faf5;border-left:4px solid #6b8253;padding:16px;border-radius:8px;margin:16px 0;">
                <p style="margin:0;">${p.message}</p>
              </div>
              <p style="margin-top:20px;"><a href="${p.appUrl || 'https://kilowattx-1-nine.vercel.app'}/care" style="background:#3d4b2e;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;">Open KilowattX to reply</a></p>
            </div>
          </div>`,
        });
        clientEmailWithReceiptSent = true;
      }
      return NextResponse.json({ ok: true, clientEmailWithReceiptSent, technicianEmailSent });
    }

    if (p.customerEmail) {
      const receiptHtml = buildReceiptHtml(p, receiptNo, issuedAt);
      await transporter.sendMail({
        from: `"KilowattX Solar Care" <${smtpUser}>`,
        to: p.customerEmail,
        subject: `Booking Confirmed & Official Receipt Attached (${receiptNo}) — ${p.technicianName}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #dce4d3;border-radius:14px;overflow:hidden;">
          <div style="background:linear-gradient(135deg,#141e11,#3d4b2e);color:#fff;padding:24px 28px;">
            <div style="font-size:11px;letter-spacing:2px;color:#d8c17a;text-transform:uppercase;">Official Receipt · ${receiptNo}</div>
            <h2 style="margin:6px 0 0;font-family:Georgia,serif;">Your Solar Technician Has Been Dispatched</h2>
          </div>
          <div style="padding:24px 28px;font-size:14px;line-height:1.6;color:#24301d;">
            <p>Dear <strong>${p.customerName}</strong>,</p>
            <p>Your <strong>${p.issueType}</strong> request has been dispatched to <strong>${p.technicianName}</strong> (${p.technicianSpecialty || 'Certified Solar Specialist'}).</p>
            <p><strong>Location:</strong> ${p.locationAddress}<br/><strong>Phone:</strong> ${p.technicianPhone || 'Available in app'}<br/><strong>ETA:</strong> ~${p.etaMinutes ?? '—'} min</p>
            <p>Your official printable receipt is attached as <code>KilowattX-Receipt-${receiptNo}.html</code>.</p>
            <p style="margin-top:20px;"><a href="${appUrl}/care" style="background:#3d4b2e;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;">Track Live &amp; Message Technician</a></p>
          </div>
        </div>`,
        attachments: [
          {
            filename: `KilowattX-Receipt-${receiptNo}.html`,
            content: receiptHtml,
            contentType: 'text/html; charset=utf-8',
          },
        ],
      });
      clientEmailWithReceiptSent = true;
    }

    if (p.technicianEmail) {
      await transporter.sendMail({
        from: `"KilowattX Dispatch" <${smtpUser}>`,
        to: p.technicianEmail,
        subject: `New Booking Alert: ${p.issueType} at ${p.locationAddress} (${receiptNo})`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #dce4d3;border-radius:14px;overflow:hidden;">
          <div style="background:linear-gradient(135deg,#141e11,#3d4b2e);color:#fff;padding:24px 28px;">
            <div style="font-size:11px;letter-spacing:2px;color:#d8c17a;text-transform:uppercase;">KilowattX Live Dispatch</div>
            <h2 style="margin:6px 0 0;font-family:Georgia,serif;">New ${p.issueType} Job Assigned</h2>
          </div>
          <div style="padding:24px 28px;font-size:14px;line-height:1.6;color:#24301d;">
            <p>Hello <strong>${p.technicianName}</strong>,</p>
            <p><strong>Client:</strong> ${p.customerName} (${p.customerPhone || p.customerEmail || 'On file'})<br/><strong>Location:</strong> ${p.locationAddress}<br/><strong>Ref:</strong> ${receiptNo}</p>
            <p style="margin-top:20px;"><a href="${appUrl}/care/technician/dashboard" style="background:#3d4b2e;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;">Open Technician Dashboard &amp; Accept</a></p>
          </div>
        </div>`,
      });
      technicianEmailSent = true;
    }

    return NextResponse.json({ ok: true, clientEmailWithReceiptSent, technicianEmailSent });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Node SMTP failed' }, { status: 200 });
  }
}
